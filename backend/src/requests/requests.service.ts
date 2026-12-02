import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { NotificationType, RequestStatus } from '@prisma/client';
import { serializeCommunityRequest } from '../common/serializers/api.serializers';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateCommunityRequestDto,
  UpdateCommunityRequestStatusDto,
} from './dto/requests.dto';

@Injectable()
export class RequestsService {
  constructor(private prisma: PrismaService) {}

  async findAllOpen(currentUserId?: string) {
    let blockedIds: string[] = [];
    if (currentUserId) {
      const blocks = await this.prisma.block.findMany({
        where: { OR: [{ blockerId: currentUserId }, { blockedId: currentUserId }] },
        select: { blockerId: true, blockedId: true },
      });
      blockedIds = blocks.map((b) => (b.blockerId === currentUserId ? b.blockedId : b.blockerId));
    }

    const rows = await this.prisma.communityRequest.findMany({
      where: {
        status: RequestStatus.OPEN,
        ...(blockedIds.length > 0 ? { learnerId: { notIn: blockedIds } } : {}),
      },
      orderBy: { createdAt: 'desc' },
      include: {
        learner: {
          select: { id: true, fullName: true, avatarUrl: true, city: true, isVerified: true },
        },
      },
    });
    return rows.map(serializeCommunityRequest);
  }

  async create(learnerId: string, dto: CreateCommunityRequestDto) {
    const created = await this.prisma.communityRequest.create({
      data: { learnerId, ...dto },
      include: {
        learner: { select: { id: true, fullName: true, avatarUrl: true } },
      },
    });
    return serializeCommunityRequest(created);
  }

  async updateStatus(id: string, userId: string, dto: UpdateCommunityRequestStatusDto) {
    const req = await this.prisma.communityRequest.findUnique({ where: { id } });
    if (!req) throw new NotFoundException('Community request not found');

    const isOwner = req.learnerId === userId;
    const isMentorOffer = !isOwner && dto.status === RequestStatus.MATCHED;

    if (!isOwner && !isMentorOffer) {
      throw new ForbiddenException('Only the requester can update this request status');
    }

    if (isMentorOffer) {
      if (req.status !== RequestStatus.OPEN) {
        throw new BadRequestException('This community request is no longer open');
      }
      const blocked = await this.prisma.block.findFirst({
        where: {
          OR: [
            { blockerId: userId, blockedId: req.learnerId },
            { blockerId: req.learnerId, blockedId: userId },
          ],
        },
        select: { id: true },
      });
      if (blocked) {
        throw new ForbiddenException('You cannot match with this user');
      }
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      if (isMentorOffer) {
        const claimed = await tx.communityRequest.updateMany({
          where: { id, status: RequestStatus.OPEN },
          data: { status: RequestStatus.MATCHED },
        });
        if (claimed.count !== 1) {
          throw new BadRequestException('This community request was already matched');
        }
        const mentor = await tx.user.findUnique({
          where: { id: userId },
          select: { fullName: true },
        });
        await tx.notification.create({
          data: {
            userId: req.learnerId,
            type: NotificationType.NEW_MESSAGE,
            title: `${mentor?.fullName ?? 'A mentor'} offered to teach ${req.wantedSkill}`,
            body: 'Tap to start chatting and coordinate your session.',
            referenceId: userId,
          },
        });
        return tx.communityRequest.findUniqueOrThrow({
          where: { id },
          include: {
            learner: { select: { id: true, fullName: true, avatarUrl: true } },
          },
        });
      }

      return tx.communityRequest.update({
        where: { id },
        data: { status: dto.status },
        include: {
          learner: { select: { id: true, fullName: true, avatarUrl: true } },
        },
      });
    });

    return serializeCommunityRequest(updated);
  }
}
