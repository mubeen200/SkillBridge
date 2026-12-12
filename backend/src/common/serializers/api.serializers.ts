import { NotificationType } from '@prisma/client';

export function serializeUser(
  user: any,
  stats?: { taughtCount: number; learnedCount: number; rating: number; reviewCount: number },
  heldCredits = 0,
) {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    city: user.city ?? '',
    bio: user.bio ?? '',
    avatarUrl: user.avatarUrl ?? '',
    verified: Boolean(user.isVerified),
    languages: user.languages ?? ['English'],
    teachSkills: user.teachSkills ?? [],
    learnSkills: user.learnSkills ?? [],
    accessibility: {
      highContrast: Boolean(user.highContrast),
      textScale: user.textScale === 1.2 || user.textScale === 1.4 ? user.textScale : 1.0,
      reduceMotion: Boolean(user.reduceMotion),
      appLanguage: user.appLanguage ?? 'English',
      defaultCommPrefs: user.defaultCommPrefs ?? [],
    },
    stats: stats ?? {
      taughtCount: 0,
      learnedCount: 0,
      rating: 0,
      reviewCount: 0,
    },
    availableCredits: user.skillCredits ?? 0,
    /** Credits reserved by pending or confirmed bookings; free to book = available - held. */
    heldCredits,
    onboardingCompleted: (user.teachSkills?.length ?? 0) > 0 || (user.learnSkills?.length ?? 0) > 0,
  };
}

export function serializePublicUser(
  user: any,
  stats?: { taughtCount: number; learnedCount: number; rating: number; reviewCount: number },
) {
  return {
    id: user.id,
    fullName: user.fullName,
    city: user.city ?? '',
    bio: user.bio ?? '',
    avatarUrl: user.avatarUrl ?? '',
    verified: Boolean(user.isVerified),
    languages: user.languages ?? ['English'],
    teachSkills: user.teachSkills ?? [],
    learnSkills: user.learnSkills ?? [],
    stats: stats ?? {
      taughtCount: 0,
      learnedCount: 0,
      rating: 0,
      reviewCount: 0,
    },
  };
}

export function serializeReview(review: any) {
  return {
    id: review.id,
    sessionId: review.sessionId,
    mentorId: review.mentorId,
    reviewerId: review.reviewerId,
    reviewerName: review.reviewer?.fullName ?? 'Community Member',
    rating: review.rating,
    tags: review.tags ?? [],
    comment: review.comment,
    createdAt: review.createdAt,
  };
}

const CATEGORY_COVERS: Record<string, string> = {
  Design:
    'https://images.unsplash.com/photo-1586717791821-3f44a563fa4c?auto=format&fit=crop&w=900&q=80',
  Coding:
    'https://images.unsplash.com/photo-1515879218367-8466d910aaa4?auto=format&fit=crop&w=900&q=80',
  Music:
    'https://images.unsplash.com/photo-1510915361894-db8b60106cb1?auto=format&fit=crop&w=900&q=80',
  Languages:
    'https://images.unsplash.com/photo-1455390582262-044cdead277a?auto=format&fit=crop&w=900&q=80',
  Cooking:
    'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=900&q=80',
  Crafts:
    'https://images.unsplash.com/photo-1452860606245-08befc0ff44b?auto=format&fit=crop&w=900&q=80',
  Photography:
    'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=900&q=80',
};

function resolveCoverImage(title: string, category: string): string {
  const lower = title.toLowerCase();
  if (lower.includes('watercolor') || lower.includes('botanical')) {
    return 'https://images.unsplash.com/photo-1460661419201-fd4cecdf8a8b?auto=format&fit=crop&w=900&q=80';
  }
  if (lower.includes('photo')) {
    return CATEGORY_COVERS.Photography;
  }
  if (lower.includes('wcag') || lower.includes('accessible')) {
    return 'https://images.unsplash.com/photo-1561070791-2526d30994b5?auto=format&fit=crop&w=900&q=80';
  }
  return (
    CATEGORY_COVERS[category] ??
    'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=900&q=80'
  );
}

export function serializeSkillListing(
  listing: any,
  opts?: { isBookmarked?: boolean; mentorRating?: number; mentorSessionsCount?: number },
) {
  const mentor = listing.mentor;
  const fullReviews = Array.isArray(mentor?.reviewsReceived)
    ? mentor.reviewsReceived.filter((r: any) => r && r.id && r.comment !== undefined)
    : [];
  const reviews = fullReviews.length > 0 ? fullReviews.map(serializeReview) : undefined;

  const avgRating =
    opts?.mentorRating ??
    (Array.isArray(mentor?.reviewsReceived) && mentor.reviewsReceived.length > 0
      ? Number(
          (
            mentor.reviewsReceived.reduce((s: number, r: any) => s + r.rating, 0) /
            mentor.reviewsReceived.length
          ).toFixed(1),
        )
      : 0);

  const sessionsCount =
    opts?.mentorSessionsCount ?? mentor?._count?.sessionsAsMentor ?? 0;

  const availabilityTime = Array.isArray(listing.availabilityTime)
    ? listing.availabilityTime
    : typeof listing.availabilityTime === 'string' && listing.availabilityTime.trim()
      ? listing.availabilityTime.split(',').map((s: string) => s.trim()).filter(Boolean)
      : ['Evening'];

  return {
    id: listing.id,
    mentorId: listing.mentorId,
    mentorName: mentor?.fullName ?? 'Mentor',
    mentorAvatar: mentor?.avatarUrl ?? '',
    mentorVerified: Boolean(mentor?.isVerified),
    mentorRating: avgRating,
    mentorSessionsCount: sessionsCount,
    mentorBio: mentor?.bio ?? '',
    mentorLearnSkills: mentor?.learnSkills ?? [],
    title: listing.title,
    category: listing.category,
    coverImage: resolveCoverImage(listing.title, listing.category),
    level: listing.level,
    description: listing.description,
    // Concrete learner outcomes written by the mentor; empty when none were given
    highlights: Array.isArray(listing.outcomes) ? listing.outcomes : [],
    mode: listing.mode,
    durationMins: listing.durationMins,
    languages: listing.languages ?? ['English'],
    accessibilityTags: listing.accessibilityTags ?? [],
    availabilityDays: listing.availabilityDays ?? [],
    availabilityTime,
    isActive: Boolean(listing.isActive),
    isBookmarked: opts?.isBookmarked ?? false,
    reviews,
    createdAt: listing.createdAt,
  };
}

export function serializeCommunityRequest(req: any) {
  return {
    id: req.id,
    requesterId: req.learnerId,
    requesterName: req.learner?.fullName ?? 'Community Member',
    requesterAvatar: req.learner?.avatarUrl ?? '',
    wantedSkill: req.wantedSkill,
    category: req.category ?? 'General',
    offeredSwapSkill: req.offeredSwapSkill ?? undefined,
    mode: req.mode,
    languages: req.languages ?? ['English'],
    accessibilityNeeds: req.accessibilityNeeds ?? [],
    notes: req.notes ?? undefined,
    status: req.status,
    createdAt: req.createdAt,
  };
}

export function serializeSession(session: any) {
  const tags = session.skillListing?.accessibilityTags ?? [];
  return {
    id: session.id,
    skillListingId: session.skillListingId,
    skillTitle: session.skillListing?.title ?? 'Skill Session',
    mentorId: session.mentorId,
    mentorName: session.mentor?.fullName ?? 'Mentor',
    mentorAvatar: session.mentor?.avatarUrl ?? '',
    learnerId: session.learnerId,
    learnerName: session.learner?.fullName ?? 'Learner',
    learnerAvatar: session.learner?.avatarUrl ?? '',
    isSwap: Boolean(session.isSwap),
    offeredSwapTitle: session.offeredSwapTitle ?? undefined,
    returnScheduledAt: session.returnScheduledAt ?? undefined,
    returnCompletedAt: session.returnCompletedAt ?? undefined,
    scheduledAt: session.scheduledAt,
    durationMins: session.skillListing?.durationMins ?? 45,
    mode: session.mode,
    accessibilitySummary: tags.length ? tags.join(' • ') : 'Standard session',
    note: session.note ?? undefined,
    rescheduleNote: session.rescheduleNote ?? undefined,
    meetingLink: session.meetingLink ?? undefined,
    status: session.status,
    hasReview: Boolean(session.review),
    createdAt: session.createdAt,
  };
}

export function serializeMessage(msg: any) {
  return {
    id: msg.id,
    senderId: msg.senderId,
    receiverId: msg.receiverId,
    sessionId: msg.sessionId ?? undefined,
    body: msg.body,
    read: Boolean(msg.isRead),
    createdAt: msg.createdAt,
  };
}

export function serializeBadge(badge: any) {
  const iconMap: Record<string, 'swap' | 'captions' | 'star' | 'translate'> = {
    FIRST_SWAP: 'swap',
    ACCESSIBLE_MENTOR: 'captions',
    FIVE_STAR_HELPER: 'star',
    MULTILINGUAL_BRIDGE: 'translate',
  };
  return {
    id: badge.id,
    title: badge.title,
    description: badge.description,
    icon: iconMap[badge.badgeKey] ?? 'star',
    earned: true,
  };
}

/** Every badge a member can earn, in display order. Locked ones describe how to earn them. */
export const BADGE_CATALOG = [
  { key: 'FIRST_SWAP', title: 'First Swap', description: 'Complete your first 1-on-1 skill swap' },
  { key: 'FIVE_STAR_HELPER', title: '5-Star Helper', description: 'Get a 5-star review from a learner' },
  { key: 'ACCESSIBLE_MENTOR', title: 'Accessible Mentor', description: 'Teach a session with accessibility support' },
  { key: 'MULTILINGUAL_BRIDGE', title: 'Multilingual Bridge', description: 'Share skills in 2+ languages' },
] as const;

/** The full catalog with earned flags: earned badges keep their own record and date. */
export function serializeBadgeCatalog(earned: any[]) {
  const byKey = new Map(earned.map((b) => [b.badgeKey, b]));
  const known = BADGE_CATALOG.map((c) => {
    const got = byKey.get(c.key);
    return got
      ? { ...serializeBadge(got), earnedAt: got.earnedAt }
      : { ...serializeBadge({ id: `locked-${c.key}`, badgeKey: c.key, title: c.title, description: c.description }), earned: false };
  });
  const extra = earned
    .filter((b) => !BADGE_CATALOG.some((c) => c.key === b.badgeKey))
    .map((b) => ({ ...serializeBadge(b), earnedAt: b.earnedAt }));
  return [...known, ...extra];
}

export function serializeNotification(n: any) {
  const typeMap: Record<string, 'ACCEPTED' | 'REQUEST' | 'REVIEW' | 'REMINDER' | 'SYSTEM'> = {
    [NotificationType.SESSION_ACCEPTED]: 'ACCEPTED',
    [NotificationType.SESSION_REQUEST]: 'REQUEST',
    [NotificationType.NEW_REVIEW]: 'REVIEW',
    [NotificationType.SESSION_RESCHEDULED]: 'REMINDER',
    [NotificationType.SESSION_COMPLETED]: 'SYSTEM',
    [NotificationType.SESSION_DECLINED]: 'SYSTEM',
    [NotificationType.NEW_MESSAGE]: 'SYSTEM',
    [NotificationType.BADGE_EARNED]: 'SYSTEM',
  };

  const created = new Date(n.createdAt);
  const now = new Date();
  const isToday =
    created.getFullYear() === now.getFullYear() &&
    created.getMonth() === now.getMonth() &&
    created.getDate() === now.getDate();

  const targetRouteMap: Record<string, 'session' | 'messages' | 'credits'> = {
    [NotificationType.SESSION_ACCEPTED]: 'session',
    [NotificationType.SESSION_REQUEST]: 'session',
    [NotificationType.SESSION_DECLINED]: 'session',
    [NotificationType.SESSION_RESCHEDULED]: 'session',
    [NotificationType.SESSION_COMPLETED]: 'session',
    [NotificationType.NEW_REVIEW]: 'session',
    [NotificationType.NEW_MESSAGE]: 'messages',
    [NotificationType.BADGE_EARNED]: 'credits',
  };

  return {
    id: n.id,
    type: typeMap[n.type] ?? 'SYSTEM',
    title: n.title,
    subtitle: n.body,
    read: Boolean(n.isRead),
    createdAt: n.createdAt,
    group: isToday ? 'Today' : 'Earlier',
    targetRoute: targetRouteMap[n.type],
    targetId: n.referenceId ?? undefined,
  };
}
