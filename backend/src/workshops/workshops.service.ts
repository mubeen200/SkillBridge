import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { NotificationType } from '@prisma/client';
import * as crypto from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { CreateWorkshopDto, UpdateWorkshopDto } from './dto/workshops.dto';

@Injectable()
export class WorkshopsService {
  constructor(private prisma: PrismaService) {}

  private serialize(w: any, currentUserId?: string) {
    return {
      id: w.id,
      hostId: w.hostId,
      hostName: w.host.fullName,
      hostAvatar: w.host.avatarUrl ?? '',
      hostVerified: Boolean(w.host.isVerified),
      title: w.title,
      category: w.category,
      description: w.description,
      scheduledAt: w.scheduledAt,
      durationMins: w.durationMins,
      mode: w.mode,
      maxSeats: w.maxSeats,
      seatsTaken: w.rsvps.length,
      isJoined: currentUserId
        ? w.rsvps.some((r: { userId: string }) => r.userId === currentUserId)
        : false,
      languages: w.languages,
      accessibilityTags: w.accessibilityTags,
      meetingLink: w.meetingLink ?? undefined,
    };
  }

  private createMeetingLink() {
    return `https://meet.jit.si/skillbridge-circle-${crypto.randomBytes(10).toString('hex')}`;
  }

  async findAll(currentUserId?: string) {
    let blockedIds: string[] = [];
    if (currentUserId) {
      const blocks = await this.prisma.block.findMany({
        where: { OR: [{ blockerId: currentUserId }, { blockedId: currentUserId }] },
        select: { blockerId: true, blockedId: true },
      });
      blockedIds = blocks.map((b) => (b.blockerId === currentUserId ? b.blockedId : b.blockerId));
    }

    // Keep upcoming workshops and those that started within the last 2 hours
    const cutoff = new Date(Date.now() - 2 * 60 * 60 * 1000);

    const workshops = await this.prisma.workshop.findMany({
      where: {
        scheduledAt: { gte: cutoff },
        ...(blockedIds.length > 0 ? { hostId: { notIn: blockedIds } } : {}),
      },
      orderBy: { scheduledAt: 'asc' },
      include: {
        host: {
          select: { id: true, fullName: true, avatarUrl: true, isVerified: true },
        },
        rsvps: {
          select: { userId: true },
        },
      },
    });

    return workshops.map((w) => this.serialize(w, currentUserId));
  }

  async create(hostId: string, dto: CreateWorkshopDto) {
    const scheduledAt = new Date(dto.scheduledAt);
    if (Number.isNaN(scheduledAt.getTime()) || scheduledAt <= new Date()) {
      throw new BadRequestException('Scheduled time must be in the future');
    }

    const mode = dto.mode ?? 'ONLINE';
    const created = await this.prisma.workshop.create({
      data: {
        hostId,
        title: dto.title.trim(),
        category: dto.category,
        description: dto.description.trim(),
        scheduledAt,
        durationMins: dto.durationMins ?? 45,
        mode,
        maxSeats: dto.maxSeats ?? 6,
        languages: dto.languages ?? ['English'],
        accessibilityTags: dto.accessibilityTags ?? ['Captioned Video'],
        meetingLink: mode === 'IN_PERSON' ? null : this.createMeetingLink(),
      },
      include: {
        host: { select: { id: true, fullName: true, avatarUrl: true, isVerified: true } },
        rsvps: { select: { userId: true } },
      },
    });
    return this.serialize(created, hostId);
  }

  async update(workshopId: string, hostId: string, dto: UpdateWorkshopDto) {
    let nextScheduledAt: Date | undefined;
    if (dto.scheduledAt !== undefined) {
      nextScheduledAt = new Date(dto.scheduledAt);
      if (Number.isNaN(nextScheduledAt.getTime()) || nextScheduledAt <= new Date()) {
        throw new BadRequestException('Scheduled time must be in the future');
      }
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Workshop" WHERE id = ${workshopId} FOR UPDATE`;

      const existing = await tx.workshop.findUnique({
        where: { id: workshopId },
        include: { rsvps: { select: { userId: true } } },
      });
      if (!existing) throw new NotFoundException('Community circle not found');
      if (existing.hostId !== hostId) {
        throw new ForbiddenException('Only the circle host can edit this community circle');
      }
      if (dto.maxSeats !== undefined && dto.maxSeats < existing.rsvps.length) {
        throw new BadRequestException(
          `Max seats cannot be lower than current RSVPs (${existing.rsvps.length})`,
        );
      }

      const nextMode = dto.mode ?? existing.mode;
      const nextMeetingLink =
        nextMode === 'IN_PERSON'
          ? null
          : existing.meetingLink || this.createMeetingLink();

      const saved = await tx.workshop.update({
        where: { id: workshopId },
        data: {
          ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
          ...(dto.category !== undefined ? { category: dto.category } : {}),
          ...(dto.description !== undefined ? { description: dto.description.trim() } : {}),
          ...(nextScheduledAt !== undefined ? { scheduledAt: nextScheduledAt } : {}),
          ...(dto.durationMins !== undefined ? { durationMins: dto.durationMins } : {}),
          ...(dto.mode !== undefined ? { mode: dto.mode } : {}),
          ...(dto.maxSeats !== undefined ? { maxSeats: dto.maxSeats } : {}),
          ...(dto.languages !== undefined ? { languages: dto.languages } : {}),
          ...(dto.accessibilityTags !== undefined ? { accessibilityTags: dto.accessibilityTags } : {}),
          meetingLink: nextMeetingLink,
        },
        include: {
          host: { select: { id: true, fullName: true, avatarUrl: true, isVerified: true } },
          rsvps: { select: { userId: true } },
        },
      });

      if (nextScheduledAt && existing.rsvps.length > 0) {
        await tx.notification.createMany({
          data: existing.rsvps.map((r) => ({
            userId: r.userId,
            type: NotificationType.SESSION_RESCHEDULED,
            title: `Community circle updated: ${saved.title}`,
            body: 'The host updated the schedule or details for a circle you joined.',
          })),
        });
      }

      return saved;
    });

    return this.serialize(updated, hostId);
  }

  async remove(workshopId: string, hostId: string) {
    await this.prisma.$transaction(async (tx) => {
      const existing = await tx.workshop.findUnique({
        where: { id: workshopId },
        include: { rsvps: { select: { userId: true } } },
      });
      if (!existing) throw new NotFoundException('Community circle not found');
      if (existing.hostId !== hostId) {
        throw new ForbiddenException('Only the circle host can delete this community circle');
      }

      if (existing.rsvps.length > 0) {
        await tx.notification.createMany({
          data: existing.rsvps.map((r) => ({
            userId: r.userId,
            type: NotificationType.SESSION_DECLINED,
            title: `Community circle cancelled: ${existing.title}`,
            body: 'The host cancelled this upcoming circle.',
          })),
        });
      }

      await tx.workshop.delete({ where: { id: workshopId } });
    });

    return { deleted: true, id: workshopId };
  }

  async toggleRsvp(workshopId: string, userId: string) {
    return this.prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM "Workshop" WHERE id = ${workshopId} FOR UPDATE`;

      const workshop = await tx.workshop.findUnique({
        where: { id: workshopId },
        include: { rsvps: { select: { id: true, userId: true } } },
      });
      if (!workshop) throw new NotFoundException('Community circle not found');
      if (workshop.hostId === userId) {
        throw new BadRequestException('You are already hosting this community circle');
      }
      if (workshop.scheduledAt <= new Date()) {
        throw new BadRequestException('You cannot RSVP to a community circle that has already started');
      }

      const blocked = await tx.block.findFirst({
        where: {
          OR: [
            { blockerId: userId, blockedId: workshop.hostId },
            { blockerId: workshop.hostId, blockedId: userId },
          ],
        },
        select: { id: true },
      });
      if (blocked) {
        throw new ForbiddenException('You cannot RSVP to this community circle');
      }

      const existing = workshop.rsvps.find((r) => r.userId === userId);
      if (existing) {
        await tx.workshopRsvp.delete({ where: { id: existing.id } });
        const seatsTaken = await tx.workshopRsvp.count({ where: { workshopId } });
        return { joined: false, seatsTaken };
      }

      if (workshop.rsvps.length >= workshop.maxSeats) {
        throw new BadRequestException('This community circle is already full');
      }

      await tx.workshopRsvp.create({
        data: { workshopId, userId },
      });

      const seatsTaken = await tx.workshopRsvp.count({ where: { workshopId } });
      return { joined: true, seatsTaken };
    });
  }
}
