import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReportDto } from './dto/safety.dto';

@Injectable()
export class SafetyService {
  constructor(private prisma: PrismaService) {}

  async reportUser(reporterId: string, dto: CreateReportDto) {
    if (reporterId === dto.reportedUserId) {
      throw new BadRequestException('You cannot report yourself');
    }

    await this.prisma.report.create({
      data: {
        reporterId,
        reportedUserId: dto.reportedUserId,
        reason: dto.reason,
        details: dto.details,
      },
    });

    if (dto.alsoBlock) {
      await this.blockUser(reporterId, dto.reportedUserId);
    }

    return { submitted: true, blocked: Boolean(dto.alsoBlock) };
  }

  async blockUser(blockerId: string, blockedId: string) {
    if (blockerId === blockedId) {
      throw new BadRequestException('You cannot block yourself');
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
