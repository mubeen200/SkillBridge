import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, SessionMode, SkillLevel } from '@prisma/client';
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

  private async getBlockedIds(currentUserId?: string): Promise<string[]> {
    if (!currentUserId) return [];
    const blocks = await this.prisma.block.findMany({
      where: { OR: [{ blockerId: currentUserId }, { blockedId: currentUserId }] },
      select: { blockerId: true, blockedId: true },
    });
    return blocks.map((b) => (b.blockerId === currentUserId ? b.blockedId : b.blockerId));
  }

  private async getMentorRatingsMap(mentorIds: string[]): Promise<Map<string, number>> {
    if (mentorIds.length === 0) return new Map();
    const groups = await this.prisma.review.groupBy({
      by: ['mentorId'],
      where: { mentorId: { in: mentorIds } },
      _avg: { rating: true },
    });
    const map = new Map<string, number>();
    for (const g of groups) {
      map.set(g.mentorId, g._avg.rating ? Number(g._avg.rating.toFixed(1)) : 0);
    }
    return map;
  }

  async findAll(query: FilterSkillsQueryDto, currentUserId?: string) {
    const blockedIds = await this.getBlockedIds(currentUserId);

    const modeFilter: Prisma.SkillListingWhereInput =
      query.mode === SessionMode.ONLINE || query.mode === SessionMode.IN_PERSON
        ? { mode: { in: [query.mode, SessionMode.BOTH] } }
        : query.mode
          ? { mode: query.mode }
          : {};

    const levelFilter: Prisma.SkillListingWhereInput =
      query.level && query.level !== SkillLevel.ALL_LEVELS
        ? { level: { in: [query.level, SkillLevel.ALL_LEVELS] } }
        : query.level
          ? { level: query.level }
          : {};

    const where: Prisma.SkillListingWhereInput = {
      isActive: true,
      ...(blockedIds.length > 0 ? { mentorId: { notIn: blockedIds } } : {}),
      ...(query.category && query.category !== 'All'
        ? { category: { equals: query.category, mode: 'insensitive' } }
        : {}),
      ...modeFilter,
      ...levelFilter,
      ...(query.language ? { languages: { has: query.language } } : {}),
      ...(query.accessibilityTag ? { accessibilityTags: { has: query.accessibilityTag } } : {}),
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
            _count: { select: { sessionsAsMentor: { where: { status: 'COMPLETED' } } } },
          },
        },
        bookmarks: currentUserId ? { where: { userId: currentUserId }, select: { id: true } } : false,
      },
    });

    const searchNeedle = query.search?.trim().toLowerCase();
    const filtered = searchNeedle
      ? listings.filter((item) => {
          const haystack = [
            item.title,
            item.description,
            item.category,
            item.mentor?.fullName ?? '',
            ...(item.languages ?? []),
            ...(item.accessibilityTags ?? []),
          ]
            .join(' ')
            .toLowerCase();
          return haystack.includes(searchNeedle);
        })
      : listings;

    const mentorIds = Array.from(new Set(filtered.map((item) => item.mentorId)));
    const ratingsMap = await this.getMentorRatingsMap(mentorIds);

    return filtered.map((item) =>
      serializeSkillListing(item, {
        isBookmarked: Array.isArray(item.bookmarks) ? item.bookmarks.length > 0 : false,
        mentorRating: ratingsMap.get(item.mentorId) ?? 0,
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

    if (currentUserId && listing.mentorId !== currentUserId) {
      const blockedIds = await this.getBlockedIds(currentUserId);
      if (blockedIds.includes(listing.mentorId)) {
        throw new NotFoundException('Skill listing not found');
      }
    }

    const ratingAgg = await this.prisma.review.aggregate({
      where: { mentorId: listing.mentorId },
      _avg: { rating: true },
    });

    return serializeSkillListing(listing, {
      isBookmarked: Array.isArray(listing.bookmarks) ? listing.bookmarks.length > 0 : false,
      mentorRating: ratingAgg._avg.rating ? Number(ratingAgg._avg.rating.toFixed(1)) : 0,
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
          select: {
            id: true,
            fullName: true,
            avatarUrl: true,
            bio: true,
            isVerified: true,
            learnSkills: true,
            _count: { select: { sessionsAsMentor: { where: { status: 'COMPLETED' } } } },
          },
        },
      },
    });

    const ratingAgg = await this.prisma.review.aggregate({
      where: { mentorId },
      _avg: { rating: true },
    });

    return serializeSkillListing(created, {
      mentorRating: ratingAgg._avg.rating ? Number(ratingAgg._avg.rating.toFixed(1)) : 0,
    });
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
          select: {
            id: true,
            fullName: true,
            avatarUrl: true,
            bio: true,
            isVerified: true,
            learnSkills: true,
            _count: { select: { sessionsAsMentor: { where: { status: 'COMPLETED' } } } },
          },
        },
      },
    });

    const ratingAgg = await this.prisma.review.aggregate({
      where: { mentorId },
      _avg: { rating: true },
    });

    return serializeSkillListing(updated, {
      mentorRating: ratingAgg._avg.rating ? Number(ratingAgg._avg.rating.toFixed(1)) : 0,
    });
  }

  async remove(id: string, mentorId: string) {
    const listing = await this.prisma.skillListing.findUnique({ where: { id } });
    if (!listing) throw new NotFoundException('Skill listing not found');
    if (listing.mentorId !== mentorId) {
      throw new ForbiddenException('You can only delete your own skill listings');
    }
    const linkedSessions = await this.prisma.session.count({
      where: { skillListingId: id },
    });
    if (linkedSessions > 0) {
      // Preserve session history & reviews by pausing instead of cascading deletion
      await this.prisma.skillListing.update({
        where: { id },
        data: { isActive: false },
      });
      return { deleted: false, archived: true, message: 'Listing paused to preserve session history and reviews.' };
    }
    await this.prisma.skillListing.delete({ where: { id } });
    return { deleted: true };
  }

  async toggleBookmark(userId: string, skillListingId: string) {
    const listing = await this.prisma.skillListing.findUnique({
      where: { id: skillListingId },
      select: { id: true, mentorId: true },
    });
    if (!listing) throw new NotFoundException('Skill listing not found');

    if (listing.mentorId !== userId) {
      const blockedIds = await this.getBlockedIds(userId);
      if (blockedIds.includes(listing.mentorId)) {
        throw new ForbiddenException('You cannot bookmark listings from this user');
      }
    }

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
    const blockedIds = await this.getBlockedIds(userId);

    const bookmarks = await this.prisma.bookmark.findMany({
      where: {
        userId,
        skillListing: {
          isActive: true,
          ...(blockedIds.length > 0 ? { mentorId: { notIn: blockedIds } } : {}),
        },
      },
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
                learnSkills: true,
                _count: { select: { sessionsAsMentor: { where: { status: 'COMPLETED' } } } },
              },
            },
          },
        },
      },
    });

    const mentorIds = Array.from(new Set(bookmarks.map((b) => b.skillListing.mentorId)));
    const ratingsMap = await this.getMentorRatingsMap(mentorIds);

    return bookmarks.map((b) =>
      serializeSkillListing(b.skillListing, {
        isBookmarked: true,
        mentorRating: ratingsMap.get(b.skillListing.mentorId) ?? 0,
      }),
    );
  }
}
