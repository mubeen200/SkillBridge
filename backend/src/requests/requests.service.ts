import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { RequestStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateCommunityRequestDto,
  UpdateCommunityRequestStatusDto,
} from './dto/requests.dto';

@Injectable()
export class RequestsService {
  constructor(private prisma: PrismaService) {}

  async findAllOpen() {
    return this.prisma.communityRequest.findMany({
      where: { status: RequestStatus.OPEN },
      orderBy: { createdAt: 'desc' },
      include: {
        learner: {
          select: { id: true, fullName: true, avatarUrl: true, city: true, isVerified: true },
        },
      },
    });
  }

  async create(learnerId: string, dto: CreateCommunityRequestDto) {
    return this.prisma.communityRequest.create({
      data: { learnerId, ...dto },
      include: {
        learner: { select: { id: true, fullName: true, avatarUrl: true } },
      },
    });
  }

  async updateStatus(id: string, userId: string, dto: UpdateCommunityRequestStatusDto) {
    const req = await this.prisma.communityRequest.findUnique({ where: { id } });
    if (!req) throw new NotFoundException('Community request not found');
    if (req.learnerId !== userId) {
      throw new ForbiddenException('Only the requester can update status');
    }
    return this.prisma.communityRequest.update({ where: { id }, data: { status: dto.status } });
  }
}
