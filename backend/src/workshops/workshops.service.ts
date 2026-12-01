import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateWorkshopDto } from './dto/workshops.dto';

@Injectable()
export class WorkshopsService {
  constructor(private prisma: PrismaService) {}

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

    return workshops.map((w) => ({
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
      isJoined: currentUserId ? w.rsvps.some((r) => r.userId === currentUserId) : false,
      languages: w.languages,
      accessibilityTags: w.accessibilityTags,
      meetingLink: w.meetingLink ?? undefined,
    }));
  }

  async create(hostId: string, dto: CreateWorkshopDto) {
    const created = await this.prisma.workshop.create({
      data: {
        hostId,
        title: dto.title,
        category: dto.category,
        description: dto.description,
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
        rsvps: true,
      },
    });
    return {
      id: created.id,
      hostId: created.hostId,
      hostName: created.host.fullName,
      hostAvatar: created.host.avatarUrl ?? '',
      hostVerified: Boolean(created.host.isVerified),
      title: created.title,
      category: created.category,
      description: created.description,
      scheduledAt: created.scheduledAt,
      durationMins: created.durationMins,
      mode: created.mode,
      maxSeats: created.maxSeats,
      seatsTaken: 0,
      isJoined: false,
      languages: created.languages,
      accessibilityTags: created.accessibilityTags,
      meetingLink: created.meetingLink ?? undefined,
    };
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
