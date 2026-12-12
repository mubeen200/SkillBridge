import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import { serializeUser } from '../common/serializers/api.serializers';
import { heldCreditsFor } from '../common/credits/held-credits';
import { PrismaService } from '../prisma/prisma.service';
import { ForgotPasswordDto, LoginDto, RegisterDto, ResetPasswordDto } from './dto/auth.dto';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const existing = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });
    if (existing) {
      throw new ConflictException('An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const user = await this.prisma.user.create({
      data: {
        email: dto.email.toLowerCase(),
        passwordHash,
        fullName: dto.fullName.trim(),
        city: dto.city?.trim(),
      },
    });

    const accessToken = this.signToken(user.id, user.email);
    return {
      accessToken,
      user: this.sanitizeUser(user),
    };
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
      include: {
        _count: {
          select: {
            sessionsAsMentor: { where: { status: 'COMPLETED' } },
            sessionsAsLearner: { where: { status: 'COMPLETED' } },
          },
        },
      },
    });
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const reviewAgg = await this.prisma.review.aggregate({
      where: { mentorId: user.id },
      _avg: { rating: true },
      _count: { rating: true },
    });
    const stats = {
      taughtCount: user._count.sessionsAsMentor,
      learnedCount: user._count.sessionsAsLearner,
      rating: reviewAgg._avg.rating ? Number(reviewAgg._avg.rating.toFixed(1)) : 0,
      reviewCount: reviewAgg._count.rating,
    };

    const accessToken = this.signToken(user.id, user.email);
    return {
      accessToken,
      user: serializeUser(user, stats, await heldCreditsFor(this.prisma, user.id)),
    };
  }

  async forgotPassword(dto: ForgotPasswordDto) {
    const genericMessage =
      'If an account exists with this email, a password reset link has been sent.';
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email.toLowerCase() },
    });

    if (!user) {
      return { message: genericMessage };
    }

    const rawToken = crypto.randomBytes(24).toString('hex');
    const tokenHash = this.hashResetToken(rawToken);
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await this.prisma.$transaction([
      this.prisma.passwordResetToken.updateMany({
        where: { userId: user.id, used: false },
        data: { used: true },
      }),
      this.prisma.passwordResetToken.create({
        data: { userId: user.id, token: tokenHash, expiresAt },
      }),
    ]);

    const isProd = process.env.NODE_ENV === 'production';
    return isProd
      ? { message: genericMessage }
      : {
          message: genericMessage,
          // Dev-only convenience token when no email provider is configured
          devResetToken: rawToken,
        };
  }

  async resetPassword(dto: ResetPasswordDto) {
    const tokenHash = this.hashResetToken(dto.token);
    const now = new Date();
    const record = await this.prisma.passwordResetToken.findUnique({
      where: { token: tokenHash },
    });

    if (!record || record.used || record.expiresAt <= now) {
      throw new BadRequestException('Reset token is invalid or has expired');
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.$transaction(async (tx) => {
      const claimed = await tx.passwordResetToken.updateMany({
        where: { id: record.id, used: false, expiresAt: { gt: now } },
        data: { used: true },
      });
      if (claimed.count !== 1) {
        throw new BadRequestException('Reset token is invalid or has expired');
      }
      await tx.user.update({
        where: { id: record.userId },
        data: { passwordHash },
      });
    });

    return { message: 'Password has been reset successfully.' };
  }

  private hashResetToken(token: string) {
    return crypto.createHash('sha256').update(token).digest('hex');
  }

  private signToken(userId: string, email: string) {
    return this.jwt.sign({ sub: userId, email });
  }

  private sanitizeUser(user: any) {
    return serializeUser(user);
  }
}
