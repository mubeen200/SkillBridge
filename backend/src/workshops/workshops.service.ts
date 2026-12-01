import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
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
      isJoined: currentUserId ? w.rsvps.some((r: { userId: string }) => r.userId === currentUserId) : false,
      languages: w.languages,
      accessibilityTags: w.accessibilityTags,
      meetingLink: w.meetingLink ?? undefined,
    };
  }

  async findAll(currentUserId?: string) {
    const workshops = await this.prisma.workshop.findMany({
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
    const created = await this.prisma.workshop.create({
      data: {
        hostId,
        title: dto.title.trim(),
        category: dto.category,
        description: dto.description.trim(),
        scheduledAt: new Date(dto.scheduledAt),
        durationMins: dto.durationMins ?? 45,
        mode: dto.mode ?? 'ONLINE',
        maxSeats: dto.maxSeats ?? 6,
        languages: dto.languages ?? ['English'],
        accessibilityTags: dto.accessibilityTags ?? ['Captioned Video'],
        meetingLink: `https://meet.jit.si/skillbridge-circle-${Date.now().toString(36)}`,
      },
      include: {
        host: { select: { id: true, fullName: true, avatarUrl: true, isVerified: true } },
        rsvps: { select: { userId: true } },
      },
    });
    return this.serialize(created, hostId);
  }

  async update(workshopId: string, hostId: string, dto: UpdateWorkshopDto) {
    const existing = await this.prisma.workshop.findUnique({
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

    const updated = await this.prisma.workshop.update({
      where: { id: workshopId },
      data: {
        ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
        ...(dto.category !== undefined ? { category: dto.category } : {}),
        ...(dto.description !== undefined ? { description: dto.description.trim() } : {}),
        ...(dto.scheduledAt !== undefined ? { scheduledAt: new Date(dto.scheduledAt) } : {}),
        ...(dto.durationMins !== undefined ? { durationMins: dto.durationMins } : {}),
        ...(dto.mode !== undefined ? { mode: dto.mode } : {}),
        ...(dto.maxSeats !== undefined ? { maxSeats: dto.maxSeats } : {}),
        ...(dto.languages !== undefined ? { languages: dto.languages } : {}),
        ...(dto.accessibilityTags !== undefined ? { accessibilityTags: dto.accessibilityTags } : {}),
      },
      include: {
        host: { select: { id: true, fullName: true, avatarUrl: true, isVerified: true } },
        rsvps: { select: { userId: true } },
      },
    });
    return this.serialize(updated, hostId);
  }

  async remove(workshopId: string, hostId: string) {
    const existing = await this.prisma.workshop.findUnique({
      where: { id: workshopId },
    });
    if (!existing) throw new NotFoundException('Community circle not found');
    if (existing.hostId !== hostId) {
      throw new ForbiddenException('Only the circle host can delete this community circle');
    }
    await this.prisma.workshop.delete({ where: { id: workshopId } });
    return { deleted: true, id: workshopId };
  }

  async toggleRsvp(workshopId: string, userId: string) {
    const workshop = await this.prisma.workshop.findUnique({
      where: { id: workshopId },
      include: { rsvps: true },
    });
    if (!workshop) throw new NotFoundException('Community circle not found');

    const existing = workshop.rsvps.find((r) => r.userId === userId);
    if (existing) {
      await this.prisma.workshopRsvp.delete({ where: { id: existing.id } });
      return { joined: false, seatsTaken: workshop.rsvps.length - 1 };
    }

    if (workshop.rsvps.length >= workshop.maxSeats) {
      throw new BadRequestException('This community circle is already full');
    }

    await this.prisma.workshopRsvp.create({
      data: { workshopId, userId },
    });

    return { joined: true, seatsTaken: workshop.rsvps.length + 1 };
  }
}
