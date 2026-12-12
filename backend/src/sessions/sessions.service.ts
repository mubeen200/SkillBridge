import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { NotificationType, SessionMode, SessionStatus } from '@prisma/client';
import * as crypto from 'crypto';
import { serializeSession } from '../common/serializers/api.serializers';
import { heldCreditsFor } from '../common/credits/held-credits';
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
    if (!listing.isActive) {
      throw new BadRequestException('This skill listing is currently paused');
    }
    if (listing.mentorId === learnerId) {
      throw new BadRequestException('You cannot book your own skill listing');
    }

    const blocked = await this.prisma.block.findFirst({
      where: {
        OR: [
          { blockerId: learnerId, blockedId: listing.mentorId },
          { blockerId: listing.mentorId, blockedId: learnerId },
        ],
      },
      select: { id: true },
    });
    if (blocked) {
      throw new ForbiddenException('You cannot book a session with this user');
    }

    const scheduledAt = new Date(dto.scheduledAt);
    if (Number.isNaN(scheduledAt.getTime()) || scheduledAt <= new Date()) {
      throw new BadRequestException('Scheduled session time must be in the future');
    }

    const isSwap = Boolean(dto.isSwap);
    const offeredSwapTitle = dto.offeredSwapTitle?.trim();
    if (isSwap && !offeredSwapTitle) {
      throw new BadRequestException('Please enter the skill you are offering to swap');
    }

    let returnScheduledAt: Date | null = null;
    if (isSwap && dto.returnScheduledAt) {
      returnScheduledAt = new Date(dto.returnScheduledAt);
      if (Number.isNaN(returnScheduledAt.getTime()) || returnScheduledAt <= new Date()) {
        throw new BadRequestException('The time you teach back must be in the future');
      }
    }

    const resolvedMode =
      dto.mode ?? (listing.mode === SessionMode.BOTH ? SessionMode.ONLINE : listing.mode);
    if (
      (listing.mode === SessionMode.ONLINE && resolvedMode === SessionMode.IN_PERSON) ||
      (listing.mode === SessionMode.IN_PERSON && resolvedMode === SessionMode.ONLINE)
    ) {
      throw new BadRequestException(
        `This skill is only offered ${listing.mode.toLowerCase().replace('_', '-')}`,
      );
    }

    const learner = await this.prisma.user.findUnique({
      where: { id: learnerId },
      select: { fullName: true, skillCredits: true },
    });
    if (!learner) throw new NotFoundException('User not found');

    if (!isSwap) {
      const held = await heldCreditsFor(this.prisma, learnerId);
      if (learner.skillCredits - held < 1) {
        throw new BadRequestException(
          held > 0
            ? 'Your Skill Credits are held for sessions you have already booked. Propose a swap instead, or teach a session to earn a credit.'
            : 'You have no Skill Credits yet. Propose a swap instead, or teach a session to earn one.',
        );
      }
    }

    const session = await this.prisma.$transaction(async (tx) => {
      const created = await tx.session.create({
        data: {
          skillListingId: listing.id,
          mentorId: listing.mentorId,
          learnerId,
          isSwap,
          offeredSwapTitle: isSwap ? offeredSwapTitle : null,
          returnScheduledAt,
          scheduledAt,
          mode: resolvedMode,
          note: dto.note?.trim(),
        },
        include: SESSION_INCLUDE,
      });

      await tx.notification.create({
        data: {
          userId: listing.mentorId,
          type: NotificationType.SESSION_REQUEST,
          title: `New ${isSwap ? 'skill swap' : 'session'} request from ${learner.fullName}`,
          body:
            isSwap && offeredSwapTitle
              ? `${listing.title} ↔ ${offeredSwapTitle}`
              : listing.title,
          referenceId: created.id,
        },
      });

      return created;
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

    const meetingLink =
      session.mode !== SessionMode.IN_PERSON
        ? `https://meet.jit.si/skillbridge-${crypto.randomBytes(10).toString('hex')}`
        : null;

    const updated = await this.prisma.$transaction(async (tx) => {
      const claimed = await tx.session.updateMany({
        where: { id, mentorId, status: SessionStatus.PENDING },
        data: { status: SessionStatus.ACCEPTED, meetingLink },
      });
      if (claimed.count !== 1) {
        throw new BadRequestException('Only pending sessions can be accepted');
      }

      await tx.notification.create({
        data: {
          userId: session.learnerId,
          type: NotificationType.SESSION_ACCEPTED,
          title: `${session.mentor.fullName} accepted your session request`,
          body: session.skillListing.title,
          referenceId: session.id,
        },
      });

      return tx.session.findUniqueOrThrow({
        where: { id },
        include: SESSION_INCLUDE,
      });
    });

    return serializeSession(updated);
  }

  async decline(id: string, mentorId: string) {
    const session = await this.getOwnedSession(id, mentorId, 'mentor');
    if (session.status !== SessionStatus.PENDING) {
      throw new BadRequestException('Only pending sessions can be declined');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const claimed = await tx.session.updateMany({
        where: { id, mentorId, status: SessionStatus.PENDING },
        data: { status: SessionStatus.DECLINED },
      });
      if (claimed.count !== 1) {
        throw new BadRequestException('Only pending sessions can be declined');
      }

      await tx.notification.create({
        data: {
          userId: session.learnerId,
          type: NotificationType.SESSION_DECLINED,
          title: `${session.mentor.fullName} declined your request`,
          body: `${session.skillListing.title} — try another mentor or time slot.`,
          referenceId: session.id,
        },
      });

      return tx.session.findUniqueOrThrow({
        where: { id },
        include: SESSION_INCLUDE,
      });
    });

    return serializeSession(updated);
  }

  async reschedule(id: string, userId: string, dto: RescheduleSessionDto) {
    const session = await this.getOwnedSession(id, userId, 'either');
    if (
      session.status !== SessionStatus.PENDING &&
      session.status !== SessionStatus.ACCEPTED
    ) {
      throw new BadRequestException('Only pending or upcoming sessions can be rescheduled');
    }

    const scheduledAt = new Date(dto.scheduledAt);
    if (Number.isNaN(scheduledAt.getTime()) || scheduledAt <= new Date()) {
      throw new BadRequestException('Rescheduled time must be in the future');
    }

    const otherUserId = session.mentorId === userId ? session.learnerId : session.mentorId;

    const updated = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.session.update({
        where: { id },
        data: {
          scheduledAt,
          rescheduleNote: dto.rescheduleNote?.trim(),
        },
        include: SESSION_INCLUDE,
      });

      await tx.notification.create({
        data: {
          userId: otherUserId,
          type: NotificationType.SESSION_RESCHEDULED,
          title: 'Session time updated',
          body:
            dto.rescheduleNote?.trim() ||
            `New time proposed for ${session.skillListing.title}`,
          referenceId: session.id,
        },
      });

      return saved;
    });

    return serializeSession(updated);
  }

  async complete(id: string, userId: string) {
    const session = await this.getOwnedSession(id, userId, 'either');
    if (session.status === SessionStatus.COMPLETED) {
      return serializeSession(session);
    }
    if (session.status !== SessionStatus.ACCEPTED) {
      throw new BadRequestException('Only accepted sessions can be marked complete');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const claimed = await tx.session.updateMany({
        where: { id, status: SessionStatus.ACCEPTED },
        data: { status: SessionStatus.COMPLETED },
      });

      if (claimed.count !== 1) {
        const current = await tx.session.findUnique({
          where: { id },
          include: SESSION_INCLUDE,
        });
        if (current?.status === SessionStatus.COMPLETED) {
          return current;
        }
        throw new BadRequestException('Only accepted sessions can be marked complete');
      }

      if (!session.isSwap) {
        const learnerCharged = await tx.user.updateMany({
          where: { id: session.learnerId, skillCredits: { gte: 1 } },
          data: { skillCredits: { decrement: 1 } },
        });
        if (learnerCharged.count !== 1) {
          throw new BadRequestException(
            'The learner has no Skill Credit left for this session. Ask them to check their credits.',
          );
        }

        await tx.user.update({
          where: { id: session.mentorId },
          data: { skillCredits: { increment: 1 } },
        });

        await tx.creditTransaction.createMany({
          data: [
            {
              userId: session.mentorId,
              sessionId: session.id,
              delta: 1,
              reason: `Taught ${session.skillListing.title}`,
            },
            {
              userId: session.learnerId,
              sessionId: session.id,
              delta: -1,
              reason: `Learned ${session.skillListing.title}`,
            },
          ],
        });
      }

      // Award FIRST_SWAP badge to both participants on a completed swap
      if (session.isSwap) {
        for (const participantId of [session.mentorId, session.learnerId]) {
          const existing = await tx.userBadge.findUnique({
            where: { userId_badgeKey: { userId: participantId, badgeKey: 'FIRST_SWAP' } },
          });
          if (!existing) {
            await tx.userBadge.create({
              data: {
                userId: participantId,
                badgeKey: 'FIRST_SWAP',
                title: 'First Swap',
                description: 'Completed your first 1-on-1 skill exchange',
              },
            });
            await tx.notification.create({
              data: {
                userId: participantId,
                type: NotificationType.BADGE_EARNED,
                title: 'New badge earned: First Swap!',
                body: 'You completed your first 1-on-1 skill swap on SkillBridge.',
                referenceId: session.id,
              },
            });
          }
        }
      }

      // Award ACCESSIBLE_MENTOR badge if listing includes inclusive communication tags
      if ((session.skillListing.accessibilityTags?.length ?? 0) > 0) {
        const existing = await tx.userBadge.findUnique({
          where: {
            userId_badgeKey: { userId: session.mentorId, badgeKey: 'ACCESSIBLE_MENTOR' },
          },
        });
        if (!existing) {
          await tx.userBadge.create({
            data: {
              userId: session.mentorId,
              badgeKey: 'ACCESSIBLE_MENTOR',
              title: 'Accessible Mentor',
              description: 'Completed an inclusive, accessibility-supported session',
            },
          });
          await tx.notification.create({
            data: {
              userId: session.mentorId,
              type: NotificationType.BADGE_EARNED,
              title: 'New badge earned: Accessible Mentor!',
              body: 'Thank you for supporting inclusive learning.',
              referenceId: session.id,
            },
          });
        }
      }

      await tx.notification.create({
        data: {
          userId: session.learnerId,
          type: NotificationType.SESSION_COMPLETED,
          title: 'Session marked complete',
          body: `Leave a review for ${session.mentor.fullName} on ${session.skillListing.title}`,
          referenceId: session.id,
        },
      });

      return tx.session.findUniqueOrThrow({
        where: { id },
        include: SESSION_INCLUDE,
      });
    });

    return serializeSession(updated);
  }

  async cancel(id: string, userId: string) {
    const session = await this.getOwnedSession(id, userId, 'either');
    if (
      session.status !== SessionStatus.PENDING &&
      session.status !== SessionStatus.ACCEPTED
    ) {
      throw new BadRequestException('Only pending or upcoming sessions can be cancelled');
    }

    const otherUserId = session.mentorId === userId ? session.learnerId : session.mentorId;
    const actorName =
      session.mentorId === userId ? session.mentor.fullName : session.learner.fullName;

    const updated = await this.prisma.$transaction(async (tx) => {
      const claimed = await tx.session.updateMany({
        where: {
          id,
          status: { in: [SessionStatus.PENDING, SessionStatus.ACCEPTED] },
        },
        data: { status: SessionStatus.CANCELLED },
      });
      if (claimed.count !== 1) {
        throw new BadRequestException('Only pending or upcoming sessions can be cancelled');
      }

      await tx.notification.create({
        data: {
          userId: otherUserId,
          type: NotificationType.SESSION_DECLINED,
          title: `${actorName} cancelled the session`,
          body: session.skillListing.title,
          referenceId: session.id,
        },
      });

      return tx.session.findUniqueOrThrow({
        where: { id },
        include: SESSION_INCLUDE,
      });
    });

    return serializeSession(updated);
  }

  /** Set or change when the requester of a swap teaches back (either participant). */
  async scheduleReturn(id: string, userId: string, scheduledAtIso: string) {
    const session = await this.getOwnedSession(id, userId, 'either');
    if (!session.isSwap) {
      throw new BadRequestException('Only swaps have a second half to schedule');
    }
    if (session.status !== SessionStatus.PENDING && session.status !== SessionStatus.ACCEPTED && session.status !== SessionStatus.COMPLETED) {
      throw new BadRequestException('This swap is no longer active');
    }
    if (session.returnCompletedAt) {
      throw new BadRequestException('This half of the swap is already done');
    }
    const scheduledAt = new Date(scheduledAtIso);
    if (Number.isNaN(scheduledAt.getTime()) || scheduledAt <= new Date()) {
      throw new BadRequestException('Pick a time in the future');
    }

    const otherUserId = session.mentorId === userId ? session.learnerId : session.mentorId;
    const actorName = session.mentorId === userId ? session.mentor.fullName : session.learner.fullName;
    const updated = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.session.update({
        where: { id },
        data: { returnScheduledAt: scheduledAt },
        include: SESSION_INCLUDE,
      });
      await tx.notification.create({
        data: {
          userId: otherUserId,
          type: NotificationType.SESSION_RESCHEDULED,
          title: `${actorName} set a time for ${session.offeredSwapTitle ?? 'the other half of your swap'}`,
          body: `The second half of your swap for ${session.skillListing.title}`,
          referenceId: session.id,
        },
      });
      return saved;
    });
    return serializeSession(updated);
  }

  /** Mark the teach-back half of a swap as done (either participant, once its time has started). */
  async completeReturn(id: string, userId: string) {
    const session = await this.getOwnedSession(id, userId, 'either');
    if (!session.isSwap || !session.returnScheduledAt) {
      throw new BadRequestException('There is no scheduled second half to complete');
    }
    if (session.status !== SessionStatus.ACCEPTED && session.status !== SessionStatus.COMPLETED) {
      throw new BadRequestException('Only accepted swaps can be wrapped up');
    }
    if (session.returnScheduledAt > new Date()) {
      throw new BadRequestException('This half has not started yet');
    }
    if (session.returnCompletedAt) return serializeSession(session);

    const otherUserId = session.mentorId === userId ? session.learnerId : session.mentorId;
    const actorName = session.mentorId === userId ? session.mentor.fullName : session.learner.fullName;
    const updated = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.session.update({
        where: { id },
        data: { returnCompletedAt: new Date() },
        include: SESSION_INCLUDE,
      });
      await tx.notification.create({
        data: {
          userId: otherUserId,
          type: NotificationType.SESSION_COMPLETED,
          title: `${actorName} marked the other half of your swap as done`,
          body: session.offeredSwapTitle ?? session.skillListing.title,
          referenceId: session.id,
        },
      });
      return saved;
    });
    return serializeSession(updated);
  }

  /**
   * The teach-back half didn't take place: clear its time so it returns to "Pick a time".
   * Nothing is marked done and no credits move.
   */
  async missReturn(id: string, userId: string) {
    const session = await this.getOwnedSession(id, userId, 'either');
    if (!session.isSwap || !session.returnScheduledAt) {
      throw new BadRequestException('There is no scheduled second half to update');
    }
    if (session.returnCompletedAt) {
      throw new BadRequestException('This half of the swap is already done');
    }
    if (session.returnScheduledAt > new Date()) {
      throw new BadRequestException('This half has not started yet');
    }

    const otherUserId = session.mentorId === userId ? session.learnerId : session.mentorId;
    const actorName = session.mentorId === userId ? session.mentor.fullName : session.learner.fullName;
    const updated = await this.prisma.$transaction(async (tx) => {
      const saved = await tx.session.update({
        where: { id },
        data: { returnScheduledAt: null },
        include: SESSION_INCLUDE,
      });
      await tx.notification.create({
        data: {
          userId: otherUserId,
          type: NotificationType.SESSION_RESCHEDULED,
          title: `${actorName} says the other half of your swap didn't happen`,
          body: `Pick a new time for ${session.offeredSwapTitle ?? session.skillListing.title}`,
          referenceId: session.id,
        },
      });
      return saved;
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
