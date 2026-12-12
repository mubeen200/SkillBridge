import { apiRequest } from './client';
import type {
  AccessibilitySettings,
  BlockedUser,
  CommunityRequest,
  ConversationSummary,
  CreditSummary,
  MentorPublicProfile,
  MessageItem,
  NotificationItem,
  RequestStatus,
  Review,
  SessionItem,
  SessionMode,
  SessionStatus,
  SkillLevel,
  SkillListing,
  User,
  WorkshopItem,
} from '../types/api';

export interface AuthResponse {
  accessToken: string;
  user: User;
}

export const authApi = {
  login: (payload: { email: string; password: string }) =>
    apiRequest<AuthResponse>('/auth/login', { method: 'POST', body: payload }),

  register: (payload: {
    fullName: string;
    email: string;
    password: string;
    city?: string;
  }) => apiRequest<AuthResponse>('/auth/register', { method: 'POST', body: payload }),

  forgotPassword: (payload: { email: string }) =>
    apiRequest<{ message: string; devResetToken?: string }>('/auth/forgot-password', {
      method: 'POST',
      body: payload,
    }),

  resetPassword: (payload: { token: string; newPassword: string }) =>
    apiRequest<{ message: string }>('/auth/reset-password', {
      method: 'POST',
      body: payload,
    }),
};

export const usersApi = {
  getMe: () =>
    apiRequest<{
      user: User;
      skillListings: SkillListing[];
      badges: CreditSummary['badges'];
      stats: User['stats'];
    }>('/users/me'),

  updateMe: (payload: {
    fullName?: string;
    bio?: string;
    avatarUrl?: string;
    city?: string;
    languages?: string[];
    teachSkills?: string[];
    learnSkills?: string[];
    onboardingCompleted?: boolean;
  }) => apiRequest<{ user: User }>('/users/me', { method: 'PATCH', body: payload }),

  updateAccessibility: (payload: Partial<AccessibilitySettings>) =>
    apiRequest<{ accessibility: AccessibilitySettings }>('/users/me/accessibility', {
      method: 'PATCH',
      body: payload,
    }),

  getMyCredits: () => apiRequest<CreditSummary>('/users/me/credits'),

  getPublicProfile: (id: string) => apiRequest<MentorPublicProfile>(`/users/${encodeURIComponent(id)}`),
};

export const skillsApi = {
  list: (params?: {
    search?: string;
    category?: string;
    mode?: SessionMode | '';
    level?: SkillLevel | '';
    language?: string;
    accessibilityTag?: string;
  }) =>
    apiRequest<SkillListing[]>('/skills', {
      query: params
        ? {
            search: params.search,
            category: params.category === 'All' ? undefined : params.category,
            mode: params.mode || undefined,
            level: params.level || undefined,
            language: params.language,
            accessibilityTag: params.accessibilityTag,
          }
        : undefined,
    }),

  getById: (id: string) => apiRequest<SkillListing>(`/skills/${encodeURIComponent(id)}`),

  create: (payload: {
    title: string;
    category: string;
    level?: SkillLevel;
    description: string;
    mode?: SessionMode;
    durationMins?: number;
    languages?: string[];
    accessibilityTags?: string[];
    outcomes?: string[];
    availabilityDays?: string[];
    availabilityTime?: string[];
  }) => apiRequest<SkillListing>('/skills', { method: 'POST', body: payload }),

  update: (
    id: string,
    payload: Partial<{
      title: string;
      category: string;
      level: SkillLevel;
      description: string;
      mode: SessionMode;
      durationMins: number;
      languages: string[];
      accessibilityTags: string[];
      outcomes: string[];
      availabilityDays: string[];
      availabilityTime: string[];
      isActive: boolean;
    }>,
  ) => apiRequest<SkillListing>(`/skills/${encodeURIComponent(id)}`, { method: 'PATCH', body: payload }),

  remove: (id: string) =>
    apiRequest<{ deleted: boolean }>(`/skills/${encodeURIComponent(id)}`, { method: 'DELETE' }),

  toggleBookmark: (id: string) =>
    apiRequest<{ bookmarked: boolean }>(`/skills/${encodeURIComponent(id)}/bookmark`, {
      method: 'POST',
    }),

  getMyBookmarks: () => apiRequest<SkillListing[]>('/skills/bookmarks/me'),
};

export const requestsApi = {
  list: () => apiRequest<CommunityRequest[]>('/requests'),

  create: (payload: {
    wantedSkill: string;
    category?: string;
    offeredSwapSkill?: string;
    mode?: SessionMode;
    languages?: string[];
    accessibilityNeeds?: string[];
    notes?: string;
  }) => apiRequest<CommunityRequest>('/requests', { method: 'POST', body: payload }),

  updateStatus: (id: string, status: RequestStatus) =>
    apiRequest<CommunityRequest>(`/requests/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      body: { status },
    }),
};

export const sessionsApi = {
  create: (payload: {
    skillListingId: string;
    isSwap?: boolean;
    offeredSwapTitle?: string;
    returnScheduledAt?: string;
    scheduledAt: string;
    mode?: SessionMode;
    note?: string;
  }) => apiRequest<SessionItem>('/sessions', { method: 'POST', body: payload }),

  list: (status?: SessionStatus) =>
    apiRequest<SessionItem[]>('/sessions', {
      query: status ? { status } : undefined,
    }),

  getById: (id: string) => apiRequest<SessionItem>(`/sessions/${encodeURIComponent(id)}`),

  accept: (id: string) =>
    apiRequest<SessionItem>(`/sessions/${encodeURIComponent(id)}/accept`, { method: 'PATCH' }),

  decline: (id: string) =>
    apiRequest<SessionItem>(`/sessions/${encodeURIComponent(id)}/decline`, { method: 'PATCH' }),

  reschedule: (id: string, payload: { scheduledAt: string; rescheduleNote?: string }) =>
    apiRequest<SessionItem>(`/sessions/${encodeURIComponent(id)}/reschedule`, {
      method: 'PATCH',
      body: payload,
    }),

  complete: (id: string) =>
    apiRequest<SessionItem>(`/sessions/${encodeURIComponent(id)}/complete`, { method: 'PATCH' }),

  cancel: (id: string) =>
    apiRequest<SessionItem>(`/sessions/${encodeURIComponent(id)}/cancel`, { method: 'PATCH' }),

  /** Swaps: set when the requester teaches back. */
  scheduleReturn: (id: string, scheduledAt: string) =>
    apiRequest<SessionItem>(`/sessions/${encodeURIComponent(id)}/return`, { method: 'PATCH', body: { scheduledAt } }),

  completeReturn: (id: string) =>
    apiRequest<SessionItem>(`/sessions/${encodeURIComponent(id)}/return/complete`, { method: 'PATCH' }),

  /** Swaps: the teach-back didn't happen; clears its time so it can be set again. */
  missReturn: (id: string) =>
    apiRequest<SessionItem>(`/sessions/${encodeURIComponent(id)}/return/missed`, { method: 'PATCH' }),
};

export const messagesApi = {
  getInbox: () => apiRequest<ConversationSummary[]>('/messages/inbox'),

  getThread: (otherUserId: string) =>
    apiRequest<{
      otherUser: { id: string; fullName: string; avatarUrl: string };
      session?: SessionItem;
      messages: MessageItem[];
    }>(`/messages/thread/${encodeURIComponent(otherUserId)}`),

  /** Swipe action: read clears the thread; unread flags its latest received message. */
  setThreadRead: (otherUserId: string, read: boolean) =>
    apiRequest<{ unreadCount: number }>(`/messages/thread/${encodeURIComponent(otherUserId)}/read`, {
      method: 'PATCH',
      body: { read },
    }),

  send: (payload: { receiverId: string; sessionId?: string; body: string }) =>
    apiRequest<MessageItem>('/messages', { method: 'POST', body: payload }),
};

export const reviewsApi = {
  create: (payload: { sessionId: string; rating: number; tags?: string[]; comment: string }) =>
    apiRequest<Review>('/reviews', { method: 'POST', body: payload }),

  getByMentor: (mentorId: string) =>
    apiRequest<Review[]>(`/reviews/mentor/${encodeURIComponent(mentorId)}`),
};

export const notificationsApi = {
  list: () => apiRequest<{ unreadCount: number; items: NotificationItem[] }>('/notifications'),

  markAllRead: () => apiRequest<{ unreadCount: number }>('/notifications/read-all', { method: 'PATCH' }),

  markRead: (id: string) =>
    apiRequest<{ unreadCount: number }>(`/notifications/${encodeURIComponent(id)}/read`, {
      method: 'PATCH',
    }),
};

export const safetyApi = {
  report: (payload: {
    reportedUserId: string;
    reason: string;
    details?: string;
    alsoBlock?: boolean;
  }) => apiRequest<{ submitted: boolean; blocked: boolean }>('/safety/report', {
    method: 'POST',
    body: payload,
  }),

  getBlocks: () => apiRequest<BlockedUser[]>('/safety/blocks'),

  blockUser: (targetUserId: string) =>
    apiRequest<{ blocked: boolean }>(`/safety/blocks/${encodeURIComponent(targetUserId)}`, {
      method: 'POST',
    }),

  unblockUser: (targetUserId: string) =>
    apiRequest<{ blocked: boolean }>(`/safety/blocks/${encodeURIComponent(targetUserId)}`, {
      method: 'DELETE',
    }),
};

export interface WorkshopPayload {
  title: string;
  category: string;
  description: string;
  scheduledAt: string;
  durationMins?: number;
  mode?: SessionMode;
  maxSeats?: number;
  languages?: string[];
  accessibilityTags?: string[];
}

export const workshopsApi = {
  list: () => apiRequest<WorkshopItem[]>('/workshops'),

  create: (payload: WorkshopPayload) =>
    apiRequest<WorkshopItem>('/workshops', {
      method: 'POST',
      body: payload,
    }),

  update: (id: string, payload: Partial<WorkshopPayload>) =>
    apiRequest<WorkshopItem>(`/workshops/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: payload,
    }),

  remove: (id: string) =>
    apiRequest<{ deleted: boolean; id: string }>(`/workshops/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    }),

  toggleRsvp: (id: string) =>
    apiRequest<{ joined: boolean; seatsTaken: number }>(`/workshops/${encodeURIComponent(id)}/rsvp`, {
      method: 'POST',
    }),
};
