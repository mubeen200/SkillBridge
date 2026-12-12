export type SkillLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED' | 'ALL_LEVELS';
export type SessionMode = 'ONLINE' | 'IN_PERSON' | 'BOTH';
export type SessionStatus = 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'COMPLETED' | 'CANCELLED';
export type RequestStatus = 'OPEN' | 'MATCHED' | 'CLOSED';
export type TextScale = 1.0 | 1.2 | 1.4;
export type AppearanceMode = 'light' | 'dark' | 'high-contrast';

export interface AccessibilitySettings {
  appearance?: AppearanceMode;
  highContrast: boolean;
  textScale: TextScale;
  reduceMotion: boolean;
  appLanguage: string;
  defaultCommPrefs: string[];
}

export interface UserStats {
  taughtCount: number;
  learnedCount: number;
  rating: number;
  reviewCount: number;
}

export interface CommunityBadge {
  id: string;
  title: string;
  description: string;
  icon: 'swap' | 'captions' | 'star' | 'translate';
  earned: boolean;
  earnedAt?: string;
}

export interface CreditHistoryItem {
  id: string;
  title: string;
  date: string;
  delta: number;
}

export interface CreditSummary {
  availableCredits: number;
  /** Reserved by pending or confirmed bookings; released on decline or cancel. */
  heldCredits?: number;
  totalEarned: number;
  totalSpent: number;
  badges: CommunityBadge[];
  history: CreditHistoryItem[];
}

export interface User {
  id: string;
  fullName: string;
  email: string;
  city: string;
  bio: string;
  avatarUrl: string;
  verified: boolean;
  languages: string[];
  teachSkills: string[];
  learnSkills: string[];
  accessibility: AccessibilitySettings;
  stats: UserStats;
  availableCredits: number;
  /** Reserved by pending or confirmed bookings; free to book = availableCredits - heldCredits. */
  heldCredits?: number;
  onboardingCompleted?: boolean;
}

export interface Review {
  id: string;
  sessionId?: string;
  mentorId: string;
  reviewerId: string;
  reviewerName: string;
  rating: number;
  tags: string[];
  comment: string;
  createdAt: string;
}

export interface SkillListing {
  id: string;
  mentorId: string;
  mentorName: string;
  mentorAvatar: string;
  mentorVerified: boolean;
  mentorRating: number;
  mentorSessionsCount: number;
  mentorBio?: string;
  mentorLearnSkills?: string[];
  title: string;
  category: string;
  coverImage?: string;
  level: SkillLevel;
  description: string;
  highlights: string[];
  mode: SessionMode;
  durationMins: number;
  languages: string[];
  accessibilityTags: string[];
  availabilityDays: string[];
  availabilityTime: string[];
  isActive: boolean;
  isBookmarked?: boolean;
  reviews?: Review[];
  createdAt: string;
}

export interface CommunityRequest {
  id: string;
  requesterId: string;
  requesterName: string;
  requesterAvatar: string;
  wantedSkill: string;
  category: string;
  offeredSwapSkill?: string;
  mode: SessionMode;
  languages: string[];
  accessibilityNeeds: string[];
  notes?: string;
  status: RequestStatus;
  createdAt: string;
  offeredByMe?: boolean;
}

export interface SessionItem {
  id: string;
  skillListingId: string;
  skillTitle: string;
  mentorId: string;
  mentorName: string;
  mentorAvatar: string;
  learnerId: string;
  learnerName: string;
  learnerAvatar: string;
  isSwap: boolean;
  offeredSwapTitle?: string;
  /** Swaps: when the requester teaches back. Undefined = not agreed yet. */
  returnScheduledAt?: string;
  returnCompletedAt?: string;
  scheduledAt: string;
  durationMins: number;
  mode: SessionMode;
  accessibilitySummary: string;
  note?: string;
  rescheduleNote?: string;
  meetingLink?: string;
  status: SessionStatus;
  hasReview?: boolean;
  createdAt: string;
}

export interface MessageItem {
  id: string;
  senderId: string;
  receiverId: string;
  sessionId?: string;
  body: string;
  read: boolean;
  createdAt: string;
}

export interface ConversationSummary {
  otherUser: {
    id: string;
    fullName: string;
    avatarUrl: string;
  };
  session?: {
    id: string;
    skillTitle: string;
    scheduledAt: string;
    isSwap: boolean;
    status: SessionStatus;
  };
  lastMessage: MessageItem;
  unreadCount: number;
}

export interface NotificationItem {
  id: string;
  type: 'ACCEPTED' | 'REQUEST' | 'REVIEW' | 'REMINDER' | 'SYSTEM';
  title: string;
  subtitle: string;
  read: boolean;
  createdAt: string;
  group: 'Today' | 'Earlier';
  targetRoute?: string;
  targetId?: string;
}

export interface BlockedUser {
  id: string;
  fullName: string;
  avatarUrl: string;
  blockedAt: string;
}

export interface PublicUser {
  id: string;
  fullName: string;
  city: string;
  bio: string;
  avatarUrl: string;
  verified: boolean;
  languages: string[];
  teachSkills: string[];
  learnSkills: string[];
  stats: UserStats;
}

export interface MentorPublicProfile {
  user: PublicUser;
  listings: SkillListing[];
  reviews: Review[];
  badges: CommunityBadge[];
}

export interface WorkshopItem {
  id: string;
  hostId: string;
  hostName: string;
  hostAvatar: string;
  hostVerified: boolean;
  title: string;
  category: string;
  description: string;
  scheduledAt: string;
  durationMins: number;
  mode: SessionMode;
  maxSeats: number;
  seatsTaken: number;
  isJoined: boolean;
  languages: string[];
  accessibilityTags: string[];
  meetingLink?: string;
}
