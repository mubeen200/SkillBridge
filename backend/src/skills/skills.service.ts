import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { serializeSkillListing } from '../common/serializers/api.serializers';
import { PrismaService } from '../prisma/prisma.service';
import {
  CreateSkillListingDto,
  FilterSkillsQueryDto,
  UpdateSkillListingDto,
} from './dto/skills.dto';

@Injectable()
export class SkillsService {
  constructor(private prisma: PrismaService) {}

  async findAll(query: FilterSkillsQueryDto, currentUserId?: string) {
    let blockedIds: string[] = [];
    if (currentUserId) {
      const blocks = await this.prisma.block.findMany({
        where: { OR: [{ blockerId: currentUserId }, { blockedId: currentUserId }] },
      });
      blockedIds = blocks.map((b) => (b.blockerId === currentUserId ? b.blockedId : b.blockerId));
    }

    const where: Prisma.SkillListingWhereInput = {
      isActive: true,
      ...(blockedIds.length > 0 ? { mentorId: { notIn: blockedIds } } : {}),
      ...(query.category && query.category !== 'All'
        ? { category: { equals: query.category, mode: 'insensitive' } }
        : {}),
      ...(query.mode ? { mode: query.mode } : {}),
      ...(query.level ? { level: query.level } : {}),
      ...(query.language ? { languages: { has: query.language } } : {}),
      ...(query.accessibilityTag ? { accessibilityTags: { has: query.accessibilityTag } } : {}),
      ...(query.search
        ? {
            OR: [
              { title: { contains: query.search, mode: 'insensitive' } },
              { description: { contains: query.search, mode: 'insensitive' } },
              { category: { contains: query.search, mode: 'insensitive' } },
              { mentor: { fullName: { contains: query.search, mode: 'insensitive' } } },
            ],
          }
        : {}),
    };

    const listings = await this.prisma.skillListing.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        mentor: {
          select: {
            id: true,
            fullName: true,
            avatarUrl: true,
            bio: true,
            city: true,
            isVerified: true,
            teachSkills: true,
            learnSkills: true,
            reviewsReceived: { select: { rating: true } },
            _count: { select: { sessionsAsMentor: { where: { status: 'COMPLETED' } } } },
          },
        },
        bookmarks: currentUserId ? { where: { userId: currentUserId }, select: { id: true } } : false,
      },
    });

    return listings.map((item) =>
      serializeSkillListing(item, {
        isBookmarked: Array.isArray(item.bookmarks) ? item.bookmarks.length > 0 : false,
      }),
    );
  }

  async findOne(id: string, currentUserId?: string) {
    const listing = await this.prisma.skillListing.findUnique({
      where: { id },
      include: {
        mentor: {
          select: {
            id: true,
            fullName: true,
            bio: true,
            avatarUrl: true,
            city: true,
            isVerified: true,
            languages: true,
            teachSkills: true,
            learnSkills: true,
            reviewsReceived: {
              orderBy: { createdAt: 'desc' },
              take: 5,
              include: { reviewer: { select: { id: true, fullName: true, avatarUrl: true } } },
            },
            _count: { select: { sessionsAsMentor: { where: { status: 'COMPLETED' } } } },
          },
        },
        bookmarks: currentUserId ? { where: { userId: currentUserId }, select: { id: true } } : false,
      },
    });

    if (!listing) throw new NotFoundException('Skill listing not found');

    return serializeSkillListing(listing, {
      isBookmarked: Array.isArray(listing.bookmarks) ? listing.bookmarks.length > 0 : false,
    });
  }

  async create(mentorId: string, dto: CreateSkillListingDto) {
    const availabilityTime = Array.isArray(dto.availabilityTime)
      ? dto.availabilityTime.join(', ')
      : dto.availabilityTime;

    const created = await this.prisma.skillListing.create({
      data: {
        mentorId,
        ...dto,
        availabilityTime: availabilityTime ?? 'Evening',
      },
      include: {
        mentor: {
          select: { id: true, fullName: true, avatarUrl: true, bio: true, isVerified: true },
        },
      },
    });
    return serializeSkillListing(created);
  }

  async update(id: string, mentorId: string, dto: UpdateSkillListingDto) {
    const listing = await this.prisma.skillListing.findUnique({ where: { id } });
    if (!listing) throw new NotFoundException('Skill listing not found');
    if (listing.mentorId !== mentorId) {
      throw new ForbiddenException('You can only edit your own skill listings');
    }
    const { availabilityTime: rawTime, ...rest } = dto;
    const availabilityTime = Array.isArray(rawTime) ? rawTime.join(', ') : rawTime;

    const updated = await this.prisma.skillListing.update({
      where: { id },
      data: {
        ...rest,
        ...(availabilityTime !== undefined ? { availabilityTime } : {}),
      },
      include: {
        mentor: {
          select: { id: true, fullName: true, avatarUrl: true, bio: true, isVerified: true },
        },
      },
    });
    return serializeSkillListing(updated);
  }

  async remove(id: string, mentorId: string) {
    const listing = await this.prisma.skillListing.findUnique({ where: { id } });
    if (!listing) throw new NotFoundException('Skill listing not found');
    if (listing.mentorId !== mentorId) {
      throw new ForbiddenException('You can only delete your own skill listings');
    }
    await this.prisma.skillListing.delete({ where: { id } });
    return { deleted: true };
  }

  async toggleBookmark(userId: string, skillListingId: string) {
    const existing = await this.prisma.bookmark.findUnique({
      where: { userId_skillListingId: { userId, skillListingId } },
    });

    if (existing) {
      await this.prisma.bookmark.delete({ where: { id: existing.id } });
      return { bookmarked: false };
    }

    await this.prisma.bookmark.create({ data: { userId, skillListingId } });
    return { bookmarked: true };
  }

  async getMyBookmarks(userId: string) {
    const bookmarks = await this.prisma.bookmark.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        skillListing: {
          include: {
            mentor: {
              select: {
                id: true,
                fullName: true,
                avatarUrl: true,
                bio: true,
                isVerified: true,
                reviewsReceived: { select: { rating: true } },
                _count: { select: { sessionsAsMentor: { where: { status: 'COMPLETED' } } } },
              },
            },
          },
        },
      },
    });
    return bookmarks.map((b) => serializeSkillListing(b.skillListing, { isBookmarked: true }));
  }
}
