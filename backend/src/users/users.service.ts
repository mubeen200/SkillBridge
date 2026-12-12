import { Injectable, NotFoundException } from '@nestjs/common';
import {
  serializeBadge,
  serializeBadgeCatalog,
  serializePublicUser,
  serializeReview,
  serializeSkillListing,
  serializeUser,
} from '../common/serializers/api.serializers';
import { PrismaService } from '../prisma/prisma.service';
import { heldCreditsFor } from '../common/credits/held-credits';
import { UpdateAccessibilityDto, UpdateProfileDto } from './dto/users.dto';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async getMyProfile(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        skillListings: {
          orderBy: { createdAt: 'desc' },
          include: {
            mentor: {
              select: {
                id: true,
                fullName: true,
                avatarUrl: true,
                bio: true,
                isVerified: true,
              },
            },
          },
        },
        badges: { orderBy: { earnedAt: 'desc' } },
        _count: {
          select: {
            sessionsAsMentor: { where: { status: 'COMPLETED' } },
            sessionsAsLearner: { where: { status: 'COMPLETED' } },
            bookmarks: true,
          },
        },
      },
    });
    if (!user) throw new NotFoundException('User not found');

    const avgRating = await this.getAverageRating(userId);
    const stats = {
      taughtCount: user._count.sessionsAsMentor,
      learnedCount: user._count.sessionsAsLearner,
      rating: avgRating.average,
      reviewCount: avgRating.count,
    };

    const serializedUser = serializeUser(user, stats, await heldCreditsFor(this.prisma, userId));
    const skillListings = user.skillListings.map((l) =>
      serializeSkillListing(l, {
        mentorRating: avgRating.average,
        mentorSessionsCount: user._count.sessionsAsMentor,
      }),
    );

    return {
      user: serializedUser,
      skillListings,
      badges: user.badges.map(serializeBadge),
      stats,
    };
  }

  async getPublicProfile(userId: string, viewerId?: string) {
    if (viewerId && viewerId !== userId) {
      const blocked = await this.prisma.block.findFirst({
        where: {
          OR: [
            { blockerId: viewerId, blockedId: userId },
            { blockerId: userId, blockedId: viewerId },
          ],
        },
        select: { id: true },
      });
      if (blocked) throw new NotFoundException('Mentor profile not found');
    }

    const user = await this.prisma.user.findUnique({
      where: { id: userId },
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
        skillListings: {
          where: { isActive: true },
          orderBy: { createdAt: 'desc' },
          include: {
            mentor: {
              select: {
                id: true,
                fullName: true,
                avatarUrl: true,
                bio: true,
                isVerified: true,
                learnSkills: true,
              },
            },
            bookmarks: viewerId ? { where: { userId: viewerId }, select: { id: true } } : false,
          },
        },
        reviewsReceived: {
          orderBy: { createdAt: 'desc' },
          take: 10,
          include: {
            reviewer: { select: { id: true, fullName: true, avatarUrl: true } },
          },
        },
        badges: true,
        _count: {
          select: {
            sessionsAsMentor: { where: { status: 'COMPLETED' } },
            sessionsAsLearner: { where: { status: 'COMPLETED' } },
          },
        },
      },
    });

    if (!user) throw new NotFoundException('Mentor profile not found');
    const avgRating = await this.getAverageRating(userId);
    const stats = {
      taughtCount: user._count.sessionsAsMentor,
      learnedCount: user._count.sessionsAsLearner,
      rating: avgRating.average,
      reviewCount: avgRating.count,
    };

    return {
      user: serializePublicUser(user, stats),
      listings: user.skillListings.map((l) =>
        serializeSkillListing(l, {
          isBookmarked: Array.isArray(l.bookmarks) ? l.bookmarks.length > 0 : false,
          mentorRating: avgRating.average,
          mentorSessionsCount: user._count.sessionsAsMentor,
        }),
      ),
      reviews: user.reviewsReceived.map(serializeReview),
      badges: user.badges.map(serializeBadge),
    };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const { onboardingCompleted: _ignore, ...data } = dto;
    const user = await this.prisma.user.update({
      where: { id: userId },
      data,
    });
    const avgRating = await this.getAverageRating(userId);
    const counts = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        _count: {
          select: {
            sessionsAsMentor: { where: { status: 'COMPLETED' } },
            sessionsAsLearner: { where: { status: 'COMPLETED' } },
          },
        },
      },
    });
    const stats = {
      taughtCount: counts?._count.sessionsAsMentor ?? 0,
      learnedCount: counts?._count.sessionsAsLearner ?? 0,
      rating: avgRating.average,
      reviewCount: avgRating.count,
    };
    return { user: serializeUser(user, stats, await heldCreditsFor(this.prisma, userId)) };
  }

  async updateAccessibility(userId: string, dto: UpdateAccessibilityDto) {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: dto,
      select: {
        highContrast: true,
        textScale: true,
        reduceMotion: true,
        appLanguage: true,
        defaultCommPrefs: true,
      },
    });
    return { accessibility: user };
  }

  async getCreditsAndBadges(userId: string) {
    const [user, transactions, earnedAgg, spentAgg, badges, held] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: userId },
        select: { skillCredits: true },
      }),
      this.prisma.creditTransaction.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 25,
      }),
      this.prisma.creditTransaction.aggregate({
        where: { userId, delta: { gt: 0 } },
        _sum: { delta: true },
      }),
      this.prisma.creditTransaction.aggregate({
        where: { userId, delta: { lt: 0 } },
        _sum: { delta: true },
      }),
      this.prisma.userBadge.findMany({
        where: { userId },
        orderBy: { earnedAt: 'desc' },
      }),
      heldCreditsFor(this.prisma, userId),
    ]);

    const earned = earnedAgg._sum.delta ?? 0;
    const spent = Math.abs(spentAgg._sum.delta ?? 0);

    return {
      availableCredits: user?.skillCredits ?? 0,
      heldCredits: held,
      totalEarned: earned,
      totalSpent: spent,
      badges: serializeBadgeCatalog(badges),
      history: transactions.map((t) => ({
        id: t.id,
        title: t.reason,
        date: t.createdAt,
        delta: t.delta,
      })),
    };
  }

  private async getAverageRating(userId: string) {
    const agg = await this.prisma.review.aggregate({
      where: { mentorId: userId },
      _avg: { rating: true },
      _count: { rating: true },
    });
    return {
      average: agg._avg.rating ? Number(agg._avg.rating.toFixed(1)) : 0,
      count: agg._count.rating,
    };
  }
}
