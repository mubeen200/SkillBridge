import { NotificationType } from '@prisma/client';

export function serializeUser(
  user: any,
  stats?: { taughtCount: number; learnedCount: number; rating: number; reviewCount: number },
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
    onboardingCompleted: (user.teachSkills?.length ?? 0) > 0 || (user.learnSkills?.length ?? 0) > 0,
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

export function serializeSkillListing(
  listing: any,
  opts?: { isBookmarked?: boolean; mentorRating?: number; mentorSessionsCount?: number },
) {
  const mentor = listing.mentor;
  const reviews = Array.isArray(mentor?.reviewsReceived)
    ? mentor.reviewsReceived.map(serializeReview)
    : undefined;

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
    title: listing.title,
    category: listing.category,
    level: listing.level,
    description: listing.description,
    highlights: [
      `${listing.durationMins} minute interactive ${listing.mode.toLowerCase().replace('_', '-')} session`,
      `Taught in ${(listing.languages ?? ['English']).join(', ')}`,
      ...(listing.accessibilityTags?.length
        ? [`Inclusive support: ${listing.accessibilityTags.join(', ')}`]
        : ['Beginner-friendly, welcoming pace']),
    ],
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

  return {
    id: n.id,
    type: typeMap[n.type] ?? 'SYSTEM',
    title: n.title,
    subtitle: n.body,
    read: Boolean(n.isRead),
    createdAt: n.createdAt,
    group: isToday ? 'Today' : 'Earlier',
    targetId: n.referenceId ?? undefined,
  };
}
