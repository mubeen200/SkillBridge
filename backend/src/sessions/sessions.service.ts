import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { NotificationType, SessionStatus } from '@prisma/client';
import { serializeSession } from '../common/serializers/api.serializers';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateSessionDto,
  FilterSessionsQueryDto,
  RescheduleSessionDto,
} from './dto/sessions.dto';

const SESSION_INCLUDE = {
  skillListing: {
    select: {
      id: true,
      title: true,
      category: true,
      durationMins: true,
      accessibilityTags: true,
    },
  },
  mentor: { select: { id: true, fullName: true, avatarUrl: true } },
  learner: { select: { id: true, fullName: true, avatarUrl: true } },
  review: { select: { id: true, rating: true } },
};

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
      include: SESSION_INCLUDE,
    });

    await this.prisma.notification.create({
      data: {
        userId: listing.mentorId,
        type: NotificationType.SESSION_REQUEST,
        title: `New ${dto.isSwap ? 'skill swap' : 'session'} request from ${learner?.fullName ?? 'a learner'}`,
        body:
          dto.isSwap && dto.offeredSwapTitle
            ? `${listing.title} ↔ ${dto.offeredSwapTitle}`
            : listing.title,
        referenceId: session.id,
      },
    });

    return serializeSession(session);
  }

  async findMine(userId: string, query: FilterSessionsQueryDto) {
    const rows = await this.prisma.session.findMany({
      where: {
        OR: [{ mentorId: userId }, { learnerId: userId }],
        ...(query.status ? { status: query.status } : {}),
      },
      orderBy: { scheduledAt: 'asc' },
      include: SESSION_INCLUDE,
    });
    return rows.map(serializeSession);
  }

  async findOne(id: string, userId: string) {
    const session = await this.prisma.session.findUnique({
      where: { id },
      include: SESSION_INCLUDE,
    });
    if (!session) throw new NotFoundException('Session not found');
    if (session.mentorId !== userId && session.learnerId !== userId) {
      throw new ForbiddenException('You do not have access to this session');
    }
    return serializeSession(session);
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
        meetingLink:
          session.mode !== 'IN_PERSON'
            ? `https://meet.jit.si/skillbridge-${session.id.slice(-8)}`
            : null,
      },
      include: SESSION_INCLUDE,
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

    return serializeSession(updated);
  }

  async decline(id: string, mentorId: string) {
    const session = await this.getOwnedSession(id, mentorId, 'mentor');
    if (session.status !== SessionStatus.PENDING) {
      throw new BadRequestException('Only pending sessions can be declined');
    }

    const updated = await this.prisma.session.update({
      where: { id },
      data: { status: SessionStatus.DECLINED },
      include: SESSION_INCLUDE,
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

    return serializeSession(updated);
  }

  async reschedule(id: string, userId: string, dto: RescheduleSessionDto) {
    const session = await this.getOwnedSession(id, userId, 'either');
    const updated = await this.prisma.session.update({
      where: { id },
      data: {
        scheduledAt: new Date(dto.scheduledAt),
        rescheduleNote: dto.rescheduleNote,
      },
      include: SESSION_INCLUDE,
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

    return serializeSession(updated);
  }

  async complete(id: string, userId: string) {
    const session = await this.getOwnedSession(id, userId, 'either');
    if (session.status === SessionStatus.COMPLETED) {
      return serializeSession(session);
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const done = await tx.session.update({
        where: { id },
        data: { status: SessionStatus.COMPLETED },
        include: SESSION_INCLUDE,
      });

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

    return serializeSession(updated);
  }

  async cancel(id: string, userId: string) {
    await this.getOwnedSession(id, userId, 'either');
    const updated = await this.prisma.session.update({
      where: { id },
      data: { status: SessionStatus.CANCELLED },
      include: SESSION_INCLUDE,
    });
    return serializeSession(updated);
  }

  private async getOwnedSession(id: string, userId: string, role: 'mentor' | 'learner' | 'either') {
    const session = await this.prisma.session.findUnique({
      where: { id },
      include: SESSION_INCLUDE,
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
