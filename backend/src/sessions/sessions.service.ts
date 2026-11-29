import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { NotificationType, SessionStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateSessionDto,
  FilterSessionsQueryDto,
  RescheduleSessionDto,
} from './dto/sessions.dto';

@Injectable()
export class SessionsService {
  constructor(private prisma: PrismaService) {}

  async create(learnerId: string, dto: CreateSessionDto) {
    const listing = await this.prisma.skillListing.findUnique({
      where: { id: dto.skillListingId },
      include: { mentor: { select: { id: true, fullName: true } } },
    });
    if (!listing) throw new NotFoundException('Skill listing not found');
    if (listing.mentorId === learnerId) {
      throw new BadRequestException('You cannot book your own skill listing');
    }

    const learner = await this.prisma.user.findUnique({
      where: { id: learnerId },
      select: { fullName: true },
    });

    const session = await this.prisma.session.create({
      data: {
        skillListingId: listing.id,
        mentorId: listing.mentorId,
        learnerId,
        isSwap: dto.isSwap ?? false,
        offeredSwapTitle: dto.offeredSwapTitle,
        scheduledAt: new Date(dto.scheduledAt),
        mode: dto.mode ?? listing.mode,
        note: dto.note,
      },
      include: {
        skillListing: { select: { id: true, title: true, durationMins: true } },
        mentor: { select: { id: true, fullName: true, avatarUrl: true } },
        learner: { select: { id: true, fullName: true, avatarUrl: true } },
      },
    });

    await this.prisma.notification.create({
      data: {
        userId: listing.mentorId,
        type: NotificationType.SESSION_REQUEST,
        title: `New ${dto.isSwap ? 'skill swap' : 'session'} request from ${learner?.fullName ?? 'a learner'}`,
        body: dto.isSwap && dto.offeredSwapTitle
          ? `${listing.title} ↔ ${dto.offeredSwapTitle}`
          : listing.title,
        referenceId: session.id,
      },
    });

    return session;
  }

  async findMine(userId: string, query: FilterSessionsQueryDto) {
    return this.prisma.session.findMany({
      where: {
        OR: [{ mentorId: userId }, { learnerId: userId }],
        ...(query.status ? { status: query.status } : {}),
      },
      orderBy: { scheduledAt: 'asc' },
      include: {
        skillListing: { select: { id: true, title: true, category: true, durationMins: true, accessibilityTags: true } },
        mentor: { select: { id: true, fullName: true, avatarUrl: true } },
        learner: { select: { id: true, fullName: true, avatarUrl: true } },
        review: { select: { id: true, rating: true } },
      },
    });
  }

  async findOne(id: string, userId: string) {
    const session = await this.prisma.session.findUnique({
      where: { id },
      include: {
        skillListing: true,
        mentor: { select: { id: true, fullName: true, avatarUrl: true, city: true } },
        learner: { select: { id: true, fullName: true, avatarUrl: true, city: true } },
        review: true,
      },
    });
    if (!session) throw new NotFoundException('Session not found');
    if (session.mentorId !== userId && session.learnerId !== userId) {
      throw new ForbiddenException('You do not have access to this session');
    }
    return session;
  }

  async accept(id: string, mentorId: string) {
    const session = await this.getOwnedSession(id, mentorId, 'mentor');
    if (session.status !== SessionStatus.PENDING) {
      throw new BadRequestException('Only pending sessions can be accepted');
    }

    const updated = await this.prisma.session.update({
      where: { id },
      data: {
        status: SessionStatus.ACCEPTED,
        meetingLink: session.mode !== 'IN_PERSON'
          ? `https://meet.jit.si/skillbridge-${session.id.slice(-8)}`
          : null,
      },
    });

    await this.prisma.notification.create({
      data: {
        userId: session.learnerId,
        type: NotificationType.SESSION_ACCEPTED,
        title: `${session.mentor.fullName} accepted your session request`,
        body: `${session.skillListing.title} • Tap to open chat`,
        referenceId: session.id,
      },
    });

    return updated;
  }

  async decline(id: string, mentorId: string) {
    const session = await this.getOwnedSession(id, mentorId, 'mentor');
    if (session.status !== SessionStatus.PENDING) {
      throw new BadRequestException('Only pending sessions can be declined');
    }

    const updated = await this.prisma.session.update({
      where: { id },
      data: { status: SessionStatus.DECLINED },
    });

    await this.prisma.notification.create({
      data: {
        userId: session.learnerId,
        type: NotificationType.SESSION_DECLINED,
        title: `${session.mentor.fullName} declined your request`,
        body: `${session.skillListing.title} — try another mentor or time slot.`,
        referenceId: session.id,
      },
    });

    return updated;
  }

  async reschedule(id: string, userId: string, dto: RescheduleSessionDto) {
    const session = await this.getOwnedSession(id, userId, 'either');
    const updated = await this.prisma.session.update({
      where: { id },
      data: {
        scheduledAt: new Date(dto.scheduledAt),
        rescheduleNote: dto.rescheduleNote,
      },
    });

    const otherUserId = session.mentorId === userId ? session.learnerId : session.mentorId;
    await this.prisma.notification.create({
      data: {
        userId: otherUserId,
        type: NotificationType.SESSION_RESCHEDULED,
        title: 'Session time updated',
        body: dto.rescheduleNote || `New time proposed for ${session.skillListing.title}`,
        referenceId: session.id,
      },
    });

    return updated;
  }

  async complete(id: string, userId: string) {
    const session = await this.getOwnedSession(id, userId, 'either');
    if (session.status === SessionStatus.COMPLETED) {
      return session;
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const done = await tx.session.update({
        where: { id },
        data: { status: SessionStatus.COMPLETED },
      });

      // Award +1 Skill Credit to Mentor
      await tx.user.update({
        where: { id: session.mentorId },
        data: { skillCredits: { increment: 1 } },
      });
      await tx.creditTransaction.create({
        data: {
          userId: session.mentorId,
          sessionId: session.id,
          delta: 1,
          reason: `Taught ${session.skillListing.title}`,
        },
      });

      // Deduct 1 Skill Credit from Learner if not a direct 1-on-1 swap
      if (!session.isSwap) {
        await tx.user.update({
          where: { id: session.learnerId },
          data: { skillCredits: { decrement: 1 } },
        });
        await tx.creditTransaction.create({
          data: {
            userId: session.learnerId,
            sessionId: session.id,
            delta: -1,
            reason: `Learned ${session.skillListing.title}`,
          },
        });
      }

      // Award "First Swap" badge if applicable
      if (session.isSwap) {
        await tx.userBadge.upsert({
          where: { userId_badgeKey: { userId: session.mentorId, badgeKey: 'FIRST_SWAP' } },
          update: {},
          create: {
            userId: session.mentorId,
            badgeKey: 'FIRST_SWAP',
            title: 'First Swap',
            description: 'Completed your first 1-on-1 skill exchange',
          },
        });
      }

      return done;
    });

    await this.prisma.notification.create({
      data: {
        userId: session.learnerId,
        type: NotificationType.SESSION_COMPLETED,
        title: 'Session marked complete!',
        body: `Leave a review for ${session.mentor.fullName} on ${session.skillListing.title}`,
        referenceId: session.id,
      },
    });

    return updated;
  }

  async cancel(id: string, userId: string) {
    await this.getOwnedSession(id, userId, 'either');
    return this.prisma.session.update({
      where: { id },
      data: { status: SessionStatus.CANCELLED },
    });
  }

  private async getOwnedSession(id: string, userId: string, role: 'mentor' | 'learner' | 'either') {
    const session = await this.prisma.session.findUnique({
      where: { id },
      include: {
        mentor: { select: { id: true, fullName: true } },
        learner: { select: { id: true, fullName: true } },
        skillListing: { select: { id: true, title: true } },
      },
    });
    if (!session) throw new NotFoundException('Session not found');
    if (role === 'mentor' && session.mentorId !== userId) {
      throw new ForbiddenException('Only the mentor can perform this action');
    }
    if (role === 'learner' && session.learnerId !== userId) {
      throw new ForbiddenException('Only the learner can perform this action');
    }
    if (role === 'either' && session.mentorId !== userId && session.learnerId !== userId) {
      throw new ForbiddenException('You are not a participant in this session');
    }
    return session;
  }
}
