import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateAccessibilityDto, UpdateProfileDto } from './dto/users.dto';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async getMyProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        skillListings: { orderBy: { createdAt: 'desc' } },
        badges: { orderBy: { earnedAt: 'desc' } },
        _count: {
          select: {
            sessionsAsMentor: { where: { status: 'COMPLETED' } },
            sessionsAsLearner: { where: { status: 'COMPLETED' } },
            bookmarks: true,
          },
        },
      },
    });
    if (!user) throw new NotFoundException('User not found');

    const avgRating = await this.getAverageRating(userId);
    const { passwordHash, ...safe } = user;

    return {
      ...safe,
      stats: {
        sessionsTaught: user._count.sessionsAsMentor,
        sessionsLearned: user._count.sessionsAsLearner,
        savedSkillsCount: user._count.bookmarks,
        averageRating: avgRating.average,
        reviewsCount: avgRating.count,
      },
    };
  }

  async getPublicProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        fullName: true,
        bio: true,
        avatarUrl: true,
        city: true,
        isVerified: true,
        languages: true,
        teachSkills: true,
        learnSkills: true,
        defaultCommPrefs: true,
        createdAt: true,
        skillListings: {
          where: { isActive: true },
          orderBy: { createdAt: 'desc' },
        },
        reviewsReceived: {
          orderBy: { createdAt: 'desc' },
          take: 10,
          include: {
            reviewer: { select: { id: true, fullName: true, avatarUrl: true } },
          },
        },
        badges: true,
        _count: {
          select: {
            sessionsAsMentor: { where: { status: 'COMPLETED' } },
            sessionsAsLearner: { where: { status: 'COMPLETED' } },
          },
        },
      },
    });

    if (!user) throw new NotFoundException('Mentor profile not found');
    const avgRating = await this.getAverageRating(userId);

    return {
      ...user,
      stats: {
        sessionsTaught: user._count.sessionsAsMentor,
        sessionsLearned: user._count.sessionsAsLearner,
        averageRating: avgRating.average,
        reviewsCount: avgRating.count,
      },
    };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: dto,
    });
    const { passwordHash, ...safe } = user;
    return safe;
  }

  async updateAccessibility(userId: string, dto: UpdateAccessibilityDto) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: dto,
      select: {
        id: true,
        highContrast: true,
        textScale: true,
        reduceMotion: true,
        appLanguage: true,
        defaultCommPrefs: true,
      },
    });
    return user;
  }

  async getCreditsAndBadges(userId: string) {
    const [user, transactions, badges] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: userId },
        select: { skillCredits: true },
      }),
      this.prisma.creditTransaction.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 25,
      }),
      this.prisma.userBadge.findMany({
        where: { userId },
        orderBy: { earnedAt: 'desc' },
      }),
    ]);

    const earned = transactions
      .filter((t) => t.delta > 0)
      .reduce((sum, t) => sum + t.delta, 0);
    const spent = transactions
      .filter((t) => t.delta < 0)
      .reduce((sum, t) => sum + Math.abs(t.delta), 0);

    return {
      availableCredits: user?.skillCredits ?? 0,
      totalEarned: earned,
      totalSpent: spent,
      badges,
      history: transactions,
    };
  }

  private async getAverageRating(userId: string) {
    const agg = await this.prisma.review.aggregate({
      where: { mentorId: userId },
      _avg: { rating: true },
      _count: { rating: true },
    });
    return {
      average: agg._avg.rating ? Number(agg._avg.rating.toFixed(1)) : 0,
      count: agg._count.rating,
    };
  }
}
