import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReportDto } from './dto/safety.dto';

@Injectable()
export class SafetyService {
  constructor(private prisma: PrismaService) {}

  async reportUser(reporterId: string, dto: CreateReportDto) {
    if (reporterId === dto.reportedUserId) {
      throw new BadRequestException('You cannot report yourself');
    }

    const target = await this.prisma.user.findUnique({
      where: { id: dto.reportedUserId },
      select: { id: true },
    });
    if (!target) {
      throw new NotFoundException('User not found');
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.report.create({
        data: {
          reporterId,
          reportedUserId: dto.reportedUserId,
          reason: dto.reason.trim(),
          details: dto.details?.trim(),
        },
      });

      if (dto.alsoBlock) {
        await tx.block.upsert({
          where: {
            blockerId_blockedId: { blockerId: reporterId, blockedId: dto.reportedUserId },
          },
          update: {},
          create: { blockerId: reporterId, blockedId: dto.reportedUserId },
        });
      }
    });

    return { submitted: true, blocked: Boolean(dto.alsoBlock) };
  }

  async blockUser(blockerId: string, blockedId: string) {
    if (blockerId === blockedId) {
      throw new BadRequestException('You cannot block yourself');
    }

    const target = await this.prisma.user.findUnique({
      where: { id: blockedId },
      select: { id: true },
    });
    if (!target) {
      throw new NotFoundException('User not found');
    }

    await this.prisma.block.upsert({
      where: { blockerId_blockedId: { blockerId, blockedId } },
      update: {},
      create: { blockerId, blockedId },
    });

    return { blocked: true };
  }

  async unblockUser(blockerId: string, blockedId: string) {
    await this.prisma.block.deleteMany({ where: { blockerId, blockedId } });
    return { blocked: false };
  }

  async getBlockedUsers(blockerId: string) {
    const blocks = await this.prisma.block.findMany({
      where: { blockerId },
      include: {
        blocked: { select: { id: true, fullName: true, avatarUrl: true } },
      },
    });
    return blocks.map((b) => ({
      id: b.blocked.id,
      fullName: b.blocked.fullName,
      avatarUrl: b.blocked.avatarUrl ?? '',
      blockedAt: b.createdAt,
    }));
  }
}
