import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { NotificationType, SessionStatus } from '@prisma/client';
import { serializeReview } from '../common/serializers/api.serializers';
import { PrismaService } from '../prisma/prisma.service';
import { CreateReviewDto } from './dto/reviews.dto';

@Injectable()
export class ReviewsService {
  constructor(private prisma: PrismaService) {}

  async create(reviewerId: string, dto: CreateReviewDto) {
    const session = await this.prisma.session.findUnique({
      where: { id: dto.sessionId },
      include: {
        review: true,
        learner: { select: { id: true, fullName: true } },
      },
    });
    if (!session) throw new NotFoundException('Session not found');
    if (session.learnerId !== reviewerId) {
      throw new ForbiddenException('Only the learner can review this session');
    }
    if (session.status !== SessionStatus.COMPLETED) {
      throw new BadRequestException('You can only review a completed session');
    }
    if (session.review) {
      throw new ConflictException('This session has already been reviewed');
    }

    const review = await this.prisma.$transaction(async (tx) => {
      const created = await tx.review.create({
        data: {
          sessionId: dto.sessionId,
          reviewerId,
          mentorId: session.mentorId,
          rating: dto.rating,
          tags: dto.tags ?? [],
          comment: dto.comment.trim(),
        },
        include: {
          reviewer: { select: { id: true, fullName: true, avatarUrl: true } },
        },
      });

      await tx.notification.create({
        data: {
          userId: session.mentorId,
          type: NotificationType.NEW_REVIEW,
          title: `${created.reviewer.fullName} left you a ${dto.rating}-star review`,
          body: dto.comment.trim().slice(0, 80),
          referenceId: session.id,
        },
      });

      if (dto.rating === 5) {
        const existingBadge = await tx.userBadge.findUnique({
          where: {
            userId_badgeKey: { userId: session.mentorId, badgeKey: 'FIVE_STAR_HELPER' },
          },
        });
        if (!existingBadge) {
          await tx.userBadge.create({
            data: {
              userId: session.mentorId,
              badgeKey: 'FIVE_STAR_HELPER',
              title: '5-Star Helper',
              description: 'Earned a 5-star review from a community learner',
            },
          });
          await tx.notification.create({
            data: {
              userId: session.mentorId,
              type: NotificationType.BADGE_EARNED,
              title: 'New badge earned: 5-Star Helper!',
              body: 'Thank you for delivering a 5-star learning session.',
              referenceId: session.id,
            },
          });
        }
      }

      return created;
    });

    return serializeReview(review);
  }

  async findForMentor(mentorId: string) {
    const rows = await this.prisma.review.findMany({
      where: { mentorId },
      orderBy: { createdAt: 'desc' },
      include: {
        reviewer: { select: { id: true, fullName: true, avatarUrl: true } },
      },
    });
    return rows.map(serializeReview);
  }
}
