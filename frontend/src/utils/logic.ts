import type {
  CreditHistoryItem,
  SessionItem,
  SessionMode,
  SessionStatus,
  SkillLevel,
  SkillListing,
} from '../types/api';

export interface PasswordValidation {
  hasMinLength: boolean;
  hasNumber: boolean;
  isValid: boolean;
}

export function validatePassword(password: string): PasswordValidation {
  const hasMinLength = password.length >= 8;
  const hasNumber = /\d/.test(password);
  return {
    hasMinLength,
    hasNumber,
    isValid: hasMinLength && hasNumber,
  };
}

export interface SkillFilterParams {
  search?: string;
  category?: string;
  mode?: SessionMode | '';
  level?: SkillLevel | '';
  language?: string;
  accessibilityTag?: string;
  includeInactive?: boolean;
}

export function filterSkills(
  skills: SkillListing[],
  filters: SkillFilterParams,
  blockedUserIds: Set<string> = new Set(),
): SkillListing[] {
  const query = (filters.search ?? '').trim().toLowerCase();
  const category = (filters.category ?? '').trim().toLowerCase();
  const language = (filters.language ?? '').trim().toLowerCase();
  const a11yTag = (filters.accessibilityTag ?? '').trim().toLowerCase();

  return skills.filter((skill) => {
    if (!filters.includeInactive && !skill.isActive) return false;
    if (blockedUserIds.has(skill.mentorId)) return false;

    if (category && category !== 'all' && skill.category.toLowerCase() !== category) {
      return false;
    }

    if (filters.mode && filters.mode !== 'BOTH') {
      if (skill.mode !== filters.mode && skill.mode !== 'BOTH') {
        return false;
      }
    }

    if (filters.level && skill.level !== filters.level && skill.level !== 'ALL_LEVELS') {
      return false;
    }

    if (language) {
      const langs = skill.languages.map((l) => l.toLowerCase());
      if (!langs.some((l) => l.includes(language))) return false;
    }

    if (a11yTag) {
      const tags = skill.accessibilityTags.map((t) => t.toLowerCase());
      if (!tags.some((t) => t.includes(a11yTag))) return false;
    }

    if (query) {
      const haystack = [
        skill.title,
        skill.mentorName,
        skill.category,
        skill.description,
        ...skill.languages,
        ...skill.accessibilityTags,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    return true;
  });
}

export function formatLevelLabel(level: SkillLevel): string {
  switch (level) {
    case 'BEGINNER':
      return 'Beginner';
    case 'INTERMEDIATE':
      return 'Intermediate';
    case 'ADVANCED':
      return 'Advanced';
    case 'ALL_LEVELS':
      return 'All Levels';
  }
}

export function formatModeLabel(mode: SessionMode): string {
  switch (mode) {
    case 'ONLINE':
      return 'Online';
    case 'IN_PERSON':
      return 'In person';
    case 'BOTH':
      return 'Online or in person';
  }
}

export interface StatusDisplay {
  label: string;
  symbol: string;
  tone: 'warning' | 'success' | 'danger';
}

export function getStatusDisplay(status: SessionStatus, customLabel?: string): StatusDisplay {
  switch (status) {
    case 'PENDING':
      return { label: customLabel ?? 'Pending', symbol: '⏱', tone: 'warning' };
    case 'ACCEPTED':
      return { label: customLabel ?? 'Confirmed', symbol: '✓', tone: 'success' };
    case 'COMPLETED':
      return { label: customLabel ?? 'Completed', symbol: '✓', tone: 'success' };
    case 'DECLINED':
      return { label: customLabel ?? 'Declined', symbol: '✕', tone: 'danger' };
    case 'CANCELLED':
      return { label: customLabel ?? 'Cancelled', symbol: '✕', tone: 'danger' };
  }
}

/**
 * The one status vocabulary for a session, used by Sessions, Session Detail and chat.
 * Accepted sessions whose time has started read "Needs wrap-up" everywhere.
 */
export function sessionStatusText(
  session: { status: SessionStatus; scheduledAt: string; mentorId: string },
  userId: string | undefined,
  now = Date.now(),
): { label: string; tone: 'success' | 'warning' | 'danger' } {
  switch (session.status) {
    case 'PENDING':
      return { label: session.mentorId === userId ? 'Needs your reply' : 'Awaiting reply', tone: 'warning' };
    case 'ACCEPTED':
      return new Date(session.scheduledAt).getTime() <= now
        ? { label: 'Needs wrap-up', tone: 'warning' }
        : { label: 'Confirmed', tone: 'success' };
    case 'COMPLETED':
      return { label: 'Completed', tone: 'success' };
    case 'DECLINED':
      return { label: 'Declined', tone: 'danger' };
    case 'CANCELLED':
      return { label: 'Cancelled', tone: 'danger' };
  }
}

export function calculateCreditBalance(history: CreditHistoryItem[]): {
  totalEarned: number;
  totalSpent: number;
  availableCredits: number;
} {
  let totalEarned = 0;
  let totalSpent = 0;
  for (const item of history) {
    if (item.delta > 0) totalEarned += item.delta;
    else if (item.delta < 0) totalSpent += Math.abs(item.delta);
  }
  return {
    totalEarned,
    totalSpent,
    availableCredits: Math.max(0, totalEarned - totalSpent),
  };
}

export function formatSessionDate(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatRelativeTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  const diffMs = Date.now() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  const diffHours = Math.floor(diffMins / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function isSafeUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * What needs the viewer in Sessions: requests waiting for their reply, sessions or swap
 * halves that have started and need a wrap-up, and swap halves with no time yet.
 * The tab badge and the Sessions screen both use this, so they always agree.
 */
export function sessionTodoCounts(
  sessions: SessionItem[],
  viewerId: string | undefined,
  now: number = Date.now(),
): { replies: number; scheduled: number; total: number } {
  let replies = 0;
  let scheduled = 0;
  for (const s of sessions) {
    if (s.status === 'PENDING' && s.mentorId === viewerId) replies++;
    if (s.status === 'ACCEPTED' && new Date(s.scheduledAt).getTime() <= now) scheduled++;
    const swapAgreed = s.isSwap && (s.status === 'ACCEPTED' || s.status === 'COMPLETED');
    if (swapAgreed && s.offeredSwapTitle && !s.returnCompletedAt) {
      if (!s.returnScheduledAt || new Date(s.returnScheduledAt).getTime() <= now) scheduled++;
    }
  }
  return { replies, scheduled, total: replies + scheduled };
}
