import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  Award,
  Calendar,
  CalendarPlus,
  Check,
  Clock,
  ExternalLink,
  MessageSquare,
  RefreshCw,
  Share2,
  Sparkles,
  Star,
  Video,
} from 'lucide-react';
import { reviewsApi, sessionsApi } from '../../api/endpoints';
import { ApiError, isSimulatedOffline, setSimulatedOffline } from '../../api/client';
import { SessionsCardsSkeleton } from '../../components/PageSkeletons';
import {
  AppButton,
  AppText,
  Avatar,
  EmptyState,
  OfflineBanner,
  SkillBridgeLogo,
  StatusBadge,
  TopBar,
} from '../../components/Primitives';
import { useAccessibility } from '../../context/AccessibilityContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import type { SessionItem, SessionMode, SkillListing } from '../../types/api';
import { downloadSessionIcs } from '../../utils/calendar';
import { formatModeLabel, formatSessionDate, isSafeUrl } from '../../utils/logic';
import { shareNative } from '../../utils/share';

const TIME_SLOTS = [
  { label: '10:00 AM', hour: 10, minute: 0 },
  { label: '2:00 PM', hour: 14, minute: 0 },
  { label: '5:30 PM', hour: 17, minute: 30 },
  { label: '7:30 PM', hour: 19, minute: 30 },
];

function getUpcomingDays(count = 5) {
  const days: { key: string; weekday: string; dayNum: string; monthShort: string; date: Date }[] = [];
  const base = new Date();
  for (let i = 1; i <= count; i++) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    days.push({
      key: d.toISOString().slice(0, 10),
      weekday: d.toLocaleDateString('en-US', { weekday: 'short' }),
      dayNum: String(d.getDate()).padStart(2, '0'),
      monthShort: d.toLocaleDateString('en-US', { month: 'short' }).toUpperCase(),
      date: d,
    });
  }
  return days;
}

function getDateBadgeParts(iso: string) {
  const d = new Date(iso);
  return {
    month: d.toLocaleDateString('en-US', { month: 'short' }).toUpperCase(),
    day: String(d.getDate()).padStart(2, '0'),
    time: d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }),
  };
}

/* -------------------------------------------------------------------------- */
/* Screen 10: Request Session / Propose Skill Swap                            */
/* -------------------------------------------------------------------------- */
export function RequestSessionScreen({
  skill,
  initialIsSwap,
  onBack,
  onSubmitted,
}: {
  skill: SkillListing;
  initialIsSwap: boolean;
  onBack: () => void;
  onSubmitted: (session: SessionItem) => void;
}) {
  const { user } = useAuth();
  const { theme, scaled } = useAccessibility();

  const upcomingDays = React.useMemo(() => getUpcomingDays(5), []);
  const [isSwap, setIsSwap] = useState(initialIsSwap);
  const [offeredSwapTitle, setOfferedSwapTitle] = useState(
    user?.teachSkills[0] ?? 'Figma UI Design Basics',
  );
  const [selectedDayKey, setSelectedDayKey] = useState(upcomingDays[0].key);
  const [selectedTimeIdx, setSelectedTimeIdx] = useState(2); // 5:30 PM default
  const [mode, setMode] = useState<SessionMode>(
    skill.mode === 'IN_PERSON' ? 'IN_PERSON' : 'ONLINE',
  );
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (isSwap && !offeredSwapTitle.trim()) {
      setError('Please tell the mentor which skill you can share in return.');
      return;
    }
    const dayObj = upcomingDays.find((d) => d.key === selectedDayKey) ?? upcomingDays[0];
    const slotObj = TIME_SLOTS[selectedTimeIdx] ?? TIME_SLOTS[0];
    const scheduled = new Date(dayObj.date);
    scheduled.setHours(slotObj.hour, slotObj.minute, 0, 0);

    setSubmitting(true);
    try {
      const created = await sessionsApi.create({
        skillListingId: skill.id,
        isSwap,
        offeredSwapTitle: isSwap ? offeredSwapTitle.trim() : undefined,
        scheduledAt: scheduled.toISOString(),
        mode,
        note: note.trim() || undefined,
      });
      onSubmitted(created);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to send session request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: theme.bgCanvas }}>
      <TopBar title={isSwap ? 'Propose Skill Swap' : 'Request Session'} onBack={onBack} />
      <main className="flex-1 w-full max-w-xl mx-auto px-4 sm:px-6 py-5 flex flex-col gap-5">
        <div className="sb-card p-4 flex items-center gap-3">
          <Avatar src={skill.mentorAvatar} name={skill.mentorName} size={48} />
          <div className="min-w-0">
            <AppText variant="cardTitle" as="h2" className="truncate">
              {skill.title}
            </AppText>
            <AppText variant="caption" muted>
              with {skill.mentorName} · {skill.durationMins} mins
            </AppText>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="sb-card p-5 flex flex-col gap-5">
          {error && (
            <div
              role="alert"
              className="px-4 py-3 rounded-lg"
              style={{
                backgroundColor: theme.statusDangerBg,
                color: theme.statusDanger,
                border: `${theme.borderWidth}px solid ${theme.statusDanger}`,
                fontSize: `${scaled(13)}px`,
              }}
            >
              {error}
            </div>
          )}

          <div className="flex flex-col gap-2">
            <AppText variant="cardTitle" as="h3">
              Exchange Type
            </AppText>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                aria-pressed={isSwap}
                onClick={() => setIsSwap(true)}
                className="min-h-[48px] px-3 rounded-xl font-semibold cursor-pointer"
                style={{
                  backgroundColor: isSwap ? theme.brandPrimary : theme.bgSurface,
                  color: isSwap ? theme.brandPrimaryInk : theme.inkPrimary,
                  border: `${theme.borderWidth}px solid ${isSwap ? theme.brandPrimary : theme.borderHairline}`,
                  fontSize: `${scaled(14)}px`,
                }}
              >
                Skill Swap
              </button>
              <button
                type="button"
                aria-pressed={!isSwap}
                onClick={() => setIsSwap(false)}
                className="min-h-[48px] px-3 rounded-xl font-semibold cursor-pointer"
                style={{
                  backgroundColor: !isSwap ? theme.brandPrimary : theme.bgSurface,
                  color: !isSwap ? theme.brandPrimaryInk : theme.inkPrimary,
                  border: `${theme.borderWidth}px solid ${!isSwap ? theme.brandPrimary : theme.borderHairline}`,
                  fontSize: `${scaled(14)}px`,
                }}
              >
                Free Learning
              </button>
            </div>
          </div>

          {isSwap && (
            <div className="flex flex-col gap-1.5">
              <label htmlFor="swap-skill-input" className="font-semibold" style={{ fontSize: `${scaled(14)}px` }}>
                Skill You Offer in Return
              </label>
              <input
                id="swap-skill-input"
                value={offeredSwapTitle}
                onChange={(e) => setOfferedSwapTitle(e.target.value)}
                placeholder="e.g. Figma UI Review or Python Basics"
                className="sb-input w-full px-4"
                style={{ fontSize: `${scaled(15)}px` }}
              />
            </div>
          )}

          <div className="flex flex-col gap-3">
            <AppText variant="cardTitle" as="h3">
              Pick a Date
            </AppText>
            <div className="grid grid-cols-5 gap-2">
              {upcomingDays.map((day) => {
                const selected = selectedDayKey === day.key;
                return (
                  <button
                    key={day.key}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setSelectedDayKey(day.key)}
                    className="sb-pressable flex flex-col items-center justify-center py-2.5 px-1 rounded-2xl cursor-pointer"
                    style={{
                      backgroundColor: selected ? theme.brandPrimary : theme.bgSurface,
                      color: selected ? theme.brandPrimaryInk : theme.inkPrimary,
                      border: `${theme.borderWidth}px solid ${selected ? theme.brandPrimary : theme.borderHairline}`,
                    }}
                  >
                    <span className="text-[11px] font-semibold uppercase opacity-80">
                      {day.weekday}
                    </span>
                    <span className="font-editorial font-bold text-lg leading-tight tabular-nums">
                      {day.dayNum}
                    </span>
                    <span className="text-[10px] font-medium opacity-75">
                      {day.monthShort}
                    </span>
                  </button>
                );
              })}
            </div>

            <AppText variant="cardTitle" as="h3" className="mt-1">
              Pick a Time Slot
            </AppText>
            <div className="grid grid-cols-2 gap-2">
              {TIME_SLOTS.map((slot, idx) => {
                const selected = selectedTimeIdx === idx;
                return (
                  <button
                    key={slot.label}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setSelectedTimeIdx(idx)}
                    className="sb-pressable min-h-[48px] px-3.5 rounded-xl font-semibold flex items-center justify-center gap-2 cursor-pointer"
                    style={{
                      backgroundColor: selected ? theme.brandPrimarySoft : theme.bgSurface,
                      color: selected ? theme.brandPrimary : theme.inkPrimary,
                      border: `${theme.borderWidth}px solid ${selected ? theme.brandPrimary : theme.borderHairline}`,
                      fontSize: `${scaled(13.5)}px`,
                    }}
                  >
                    <Clock size={15} aria-hidden="true" className="shrink-0" />
                    <span>{slot.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <AppText variant="cardTitle" as="h3">
              Session Mode
            </AppText>
            <div className="flex gap-2">
              {(['ONLINE', 'IN_PERSON'] as SessionMode[]).map((m) => {
                const selected = mode === m;
                return (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setMode(m)}
                    className="flex-1 min-h-[48px] px-4 rounded-xl font-semibold cursor-pointer"
                    style={{
                      backgroundColor: selected ? theme.brandPrimary : theme.bgSurface,
                      color: selected ? theme.brandPrimaryInk : theme.inkPrimary,
                      border: `${theme.borderWidth}px solid ${selected ? theme.brandPrimary : theme.borderHairline}`,
                      fontSize: `${scaled(14)}px`,
                    }}
                  >
                    {formatModeLabel(m)}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="session-note" className="font-semibold" style={{ fontSize: `${scaled(14)}px` }}>
              Intro Note &amp; Accessibility Preferences (Optional)
            </label>
            <textarea
              id="session-note"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Share what you'd love to focus on or any captioning / pacing notes…"
              className="sb-input w-full px-4 py-3"
              style={{ fontSize: `${scaled(14)}px` }}
            />
          </div>

          <AppButton type="submit" fullWidth size="lg" disabled={submitting}>
            {submitting ? 'Sending Request…' : 'Send Session Request'}
          </AppButton>
        </form>
      </main>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Screen 11: Request Sent Confirmation                                       */
/* -------------------------------------------------------------------------- */
export function RequestSentConfirmationScreen({
  session,
  onViewSessions,
  onBackToExplore,
}: {
  session: SessionItem;
  onViewSessions: () => void;
  onBackToExplore: () => void;
}) {
  const { theme } = useAccessibility();

  return (
    <main
      className="min-h-screen flex flex-col items-center justify-center px-4 sm:px-6 py-10"
      style={{ backgroundColor: theme.bgCanvas }}
    >
      <div className="w-full max-w-md sb-card p-6 flex flex-col items-center text-center gap-4">
        <div
          className="w-16 h-16 rounded-full flex items-center justify-center"
          style={{ backgroundColor: theme.statusSuccessBg }}
        >
          <Check size={32} style={{ color: theme.statusSuccess }} aria-hidden="true" />
        </div>
        <AppText variant="screenTitle" as="h1">
          Request Sent
        </AppText>
        <AppText variant="body" muted>
          Your {session.isSwap ? 'skill swap' : 'session'} request for{' '}
          <strong style={{ color: theme.inkPrimary }}>{session.skillTitle}</strong> has been sent to{' '}
          <strong style={{ color: theme.inkPrimary }}>{session.mentorName}</strong>.
        </AppText>

        <div
          className="w-full pt-4 text-left flex flex-col gap-2.5"
          style={{
            borderTop: `${theme.borderWidth}px solid ${theme.borderHairline}`,
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <AppText variant="caption" muted>
              Status
            </AppText>
            <StatusBadge status={session.status} />
          </div>
          <div className="flex items-center justify-between gap-2">
            <AppText variant="caption" muted>
              Proposed Time
            </AppText>
            <AppText variant="caption">{formatSessionDate(session.scheduledAt)}</AppText>
          </div>
          <div className="flex items-center justify-between gap-2">
            <AppText variant="caption" muted>
              Mode
            </AppText>
            <AppText variant="caption">{formatModeLabel(session.mode)}</AppText>
          </div>
        </div>

        <div className="w-full flex flex-col gap-2.5 mt-2">
          <AppButton fullWidth size="lg" onClick={onViewSessions}>
            View My Sessions
          </AppButton>
          <AppButton variant="secondary" fullWidth onClick={onBackToExplore}>
            Back to Explore
          </AppButton>
        </div>
      </div>
    </main>
  );
}

/* -------------------------------------------------------------------------- */
/* Screens 14, 15, 30: My Sessions (Pending / Upcoming / Completed / Offline) */
/* -------------------------------------------------------------------------- */
type SessionTab = 'PENDING' | 'UPCOMING' | 'COMPLETED';

export function MySessionsScreen({
  initialTab = 'UPCOMING',
  onOpenSession,
  onOpenExplore,
  onLeaveReview,
  onSessionMutated,
}: {
  initialTab?: SessionTab;
  onOpenSession: (sessionId: string) => void;
  onOpenExplore: () => void;
  onLeaveReview: (session: SessionItem) => void;
  onSessionMutated: () => void;
}) {
  const { user } = useAuth();
  const { theme, scaled, settings } = useAccessibility();
  const { showToast } = useToast();
  const [tab, setTab] = useState<SessionTab>(initialTab);
  const [sessions, setSessions] = useState<SessionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [offlineMsg, setOfflineMsg] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadSessions = useCallback(async () => {
    setLoading(true);
    setOfflineMsg(null);
    try {
      const data = await sessionsApi.list();
      setSessions(data);
    } catch (err) {
      setOfflineMsg(
        err instanceof ApiError ? err.message : "You're offline — showing saved data.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  const handleAction = async (
    sessionId: string,
    action: 'accept' | 'decline' | 'cancel',
  ) => {
    setBusyId(sessionId);
    try {
      if (action === 'accept') await sessionsApi.accept(sessionId);
      if (action === 'decline') await sessionsApi.decline(sessionId);
      if (action === 'cancel') await sessionsApi.cancel(sessionId);
      await loadSessions();
      onSessionMutated();
      showToast(
        action === 'accept'
          ? 'Session accepted!'
          : action === 'decline'
            ? 'Request declined.'
            : 'Session cancelled.',
        action === 'accept' ? 'success' : 'info',
      );
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to update session.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  const pendingList = sessions.filter((s) => s.status === 'PENDING');
  const upcomingList = sessions.filter((s) => s.status === 'ACCEPTED');
  const completedList = sessions.filter(
    (s) => s.status === 'COMPLETED' || s.status === 'DECLINED' || s.status === 'CANCELLED',
  );

  const visibleList =
    tab === 'PENDING' ? pendingList : tab === 'UPCOMING' ? upcomingList : completedList;

  return (
    <div className="flex flex-col flex-1" style={{ backgroundColor: theme.bgCanvas }}>
      <header
        className="sb-header-glass sticky top-0 z-20 px-4 sm:px-6 pt-3 pb-3"
        style={{
          borderBottom: `${theme.borderWidth}px solid ${theme.borderHairline}`,
        }}
      >
        <div className="max-w-4xl mx-auto flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <AppText variant="screenTitle" as="h1">
                My Sessions
              </AppText>
              <AppText variant="caption" muted>
                Manage your swaps, requests &amp; upcoming calls
              </AppText>
            </div>
          </div>

          <div
            className="sb-glass-segment-track relative p-1 rounded-2xl"
            role="tablist"
            aria-label="Session status filter"
          >
            <div className="relative grid grid-cols-3 items-center">
              <motion.span
                aria-hidden="true"
                className="sb-glass-segment-thumb pointer-events-none absolute top-0 bottom-0 left-0 rounded-xl"
                style={{ width: `${100 / 3}%` }}
                animate={{
                  x: `${(['PENDING', 'UPCOMING', 'COMPLETED'].indexOf(tab)) * 100}%`,
                }}
                transition={
                  settings.reduceMotion
                    ? { duration: 0 }
                    : { type: 'spring', stiffness: 460, damping: 32, mass: 0.7 }
                }
              />
              {(
                [
                  { id: 'PENDING', label: `Pending (${pendingList.length})` },
                  { id: 'UPCOMING', label: `Upcoming (${upcomingList.length})` },
                  { id: 'COMPLETED', label: `Past (${completedList.length})` },
                ] as { id: SessionTab; label: string }[]
              ).map((item) => {
                const selected = tab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    onClick={() => setTab(item.id)}
                    className="relative z-10 min-h-[44px] px-2 rounded-xl font-semibold cursor-pointer transition-colors"
                    style={{
                      color: selected
                        ? settings.highContrast
                          ? '#FFFFFF'
                          : theme.inkPrimary
                        : theme.inkSecondary,
                      fontSize: `${scaled(13)}px`,
                    }}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </header>

      {offlineMsg && (
        <OfflineBanner
          message={offlineMsg}
          onRetry={() => {
            if (isSimulatedOffline()) {
              setSimulatedOffline(false);
            }
            void loadSessions();
          }}
          retrying={loading}
        />
      )}

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-5">
        {loading ? (
          <SessionsCardsSkeleton count={3} />
        ) : visibleList.length === 0 ? (
          <EmptyState
            title={
              tab === 'PENDING'
                ? 'No pending requests'
                : tab === 'UPCOMING'
                  ? 'No upcoming sessions yet'
                  : 'No completed sessions yet'
            }
            description="Explore skills from welcoming mentors in your community and propose a swap or free learning session."
            actionLabel="Explore Skills"
            onAction={onOpenExplore}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {visibleList.map((session) => {
              const isMentor = user?.id === session.mentorId;
              const partnerName = isMentor ? session.learnerName : session.mentorName;
              const partnerAvatar = isMentor ? session.learnerAvatar : session.mentorAvatar;
              const dateBadge = getDateBadgeParts(session.scheduledAt);

              return (
                <article key={session.id} className="sb-card sb-card-interactive p-4 flex flex-col justify-between gap-3.5">
                  <div className="flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-3 min-w-0">
                        {/* Scannable Calendar Date Tile */}
                        <div
                          className="w-13 py-1.5 px-2 rounded-xl flex flex-col items-center justify-center shrink-0 text-center"
                          style={{
                            backgroundColor: theme.brandPrimarySoft,
                            border: `${theme.borderWidth}px solid rgba(10, 108, 103, 0.22)`,
                          }}
                        >
                          <span
                            className="font-bold tracking-wider uppercase"
                            style={{ color: theme.brandPrimary, fontSize: `${scaled(11)}px` }}
                          >
                            {dateBadge.month}
                          </span>
                          <span
                            className="font-editorial font-bold leading-tight tabular-nums"
                            style={{ color: theme.inkPrimary, fontSize: `${scaled(18)}px` }}
                          >
                            {dateBadge.day}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => onOpenSession(session.id)}
                            className="text-left cursor-pointer"
                          >
                            <AppText variant="cardTitle" as="h2" className="leading-snug">
                              {session.skillTitle}
                            </AppText>
                          </button>
                          <div className="flex items-center gap-2 mt-1">
                            <Avatar src={partnerAvatar} name={partnerName} size={22} />
                            <span className="font-medium truncate" style={{ fontSize: `${scaled(13)}px`, color: theme.inkSecondary }}>
                              {partnerName} · {dateBadge.time}
                            </span>
                          </div>
                        </div>
                      </div>
                      <StatusBadge status={session.status} />
                    </div>

                    <div className="flex flex-wrap items-center gap-2" style={{ fontSize: `${scaled(12.5)}px`, color: theme.inkSecondary }}>
                      <span
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-medium"
                        style={{ backgroundColor: theme.bgSubtle, color: theme.inkPrimary }}
                      >
                        <Video size={13} style={{ color: theme.brandPrimary }} aria-hidden="true" />
                        {formatModeLabel(session.mode)}
                      </span>
                      <span
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-medium"
                        style={{ backgroundColor: theme.bgSubtle, color: theme.inkPrimary }}
                      >
                        {session.isSwap ? '1-on-1 Skill Swap' : 'Free Learning'}
                      </span>
                    </div>

                    {session.offeredSwapTitle && (
                      <div
                        className="px-3 py-2 rounded-xl"
                        style={{ backgroundColor: theme.bgSubtle, fontSize: `${scaled(12.5)}px`, color: theme.inkSecondary }}
                      >
                        Swap offered: <strong style={{ color: theme.inkPrimary }}>{session.offeredSwapTitle}</strong>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2 pt-3" style={{ borderTop: `${theme.borderWidth}px solid ${theme.borderHairline}` }}>
                    {session.status === 'PENDING' && isMentor && (
                      <>
                        <AppButton
                          fullWidth
                          disabled={busyId === session.id}
                          onClick={() => handleAction(session.id, 'accept')}
                        >
                          Accept
                        </AppButton>
                        <AppButton
                          variant="secondary"
                          fullWidth
                          disabled={busyId === session.id}
                          onClick={() => handleAction(session.id, 'decline')}
                        >
                          Decline
                        </AppButton>
                      </>
                    )}

                    {session.status === 'PENDING' && !isMentor && (
                      <AppButton
                        variant="secondary"
                        fullWidth
                        onClick={() => onOpenSession(session.id)}
                      >
                        View Request Details
                      </AppButton>
                    )}

                    {session.status === 'ACCEPTED' && (
                      <AppButton fullWidth onClick={() => onOpenSession(session.id)}>
                        Open Session Details
                      </AppButton>
                    )}

                    {session.status === 'COMPLETED' && !session.hasReview && !isMentor && (
                      <AppButton variant="terracotta" fullWidth onClick={() => onLeaveReview(session)}>
                        <Star size={16} aria-hidden="true" />
                        <span>Leave a Review</span>
                      </AppButton>
                    )}

                    {(session.status === 'COMPLETED' && (session.hasReview || isMentor)) ||
                    session.status === 'DECLINED' ||
                    session.status === 'CANCELLED' ? (
                      <AppButton variant="secondary" fullWidth onClick={() => onOpenSession(session.id)}>
                        View Summary
                      </AppButton>
                    ) : null}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Screen 16: Session Details                                                 */
/* -------------------------------------------------------------------------- */
export function SessionDetailScreen({
  sessionId,
  onBack,
  onOpenChat,
  onOpenReschedule,
  onLeaveReview,
  onSessionMutated,
}: {
  sessionId: string;
  onBack: () => void;
  onOpenChat: (otherUserId: string) => void;
  onOpenReschedule: (session: SessionItem) => void;
  onLeaveReview: (session: SessionItem) => void;
  onSessionMutated: () => void;
}) {
  const { user } = useAuth();
  const { theme, scaled, settings } = useAccessibility();
  const { showToast } = useToast();
  const [session, setSession] = useState<SessionItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [showMilestone, setShowMilestone] = useState(false);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await sessionsApi.getById(sessionId);
      setSession(data);
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : 'Unable to load session details.');
    } finally {
      setLoading(false);
    }
  }, [sessionId]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const mutate = async (fn: () => Promise<SessionItem>): Promise<boolean> => {
    setBusy(true);
    try {
      const updated = await fn();
      setSession(updated);
      onSessionMutated();
      return true;
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Action failed. Please try again.', 'error');
      return false;
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col" style={{ backgroundColor: theme.bgCanvas }}>
        <TopBar title="Session Details" onBack={onBack} />
        <main className="max-w-2xl w-full mx-auto p-6">
          <div className="sb-card p-6 h-64 animate-pulse" />
        </main>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen flex flex-col" style={{ backgroundColor: theme.bgCanvas }}>
        <TopBar title="Session Details" onBack={onBack} />
        <main className="max-w-2xl w-full mx-auto p-6">
          <OfflineBanner
            message={loadError ?? 'Session not found.'}
            onRetry={() => void loadDetail()}
          />
        </main>
      </div>
    );
  }

  const isMentor = user?.id === session.mentorId;
  const otherUserId = isMentor ? session.learnerId : session.mentorId;
  const otherUserName = isMentor ? session.learnerName : session.mentorName;
  const otherUserAvatar = isMentor ? session.learnerAvatar : session.mentorAvatar;

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: theme.bgCanvas }}>
      <TopBar title="Session Details" onBack={onBack} />
      <main className="flex-1 w-full max-w-2xl mx-auto px-4 sm:px-6 py-5 flex flex-col gap-5">
        <section className="sb-card p-5 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-2">
            <AppText variant="screenTitle" as="h2">
              {session.skillTitle}
            </AppText>
            <StatusBadge status={session.status} />
          </div>

          <div className="flex items-center gap-3">
            <Avatar src={otherUserAvatar} name={otherUserName} size={48} />
            <div>
              <span className="font-semibold block" style={{ fontSize: `${scaled(15)}px` }}>
                {otherUserName}
              </span>
              <AppText variant="caption" muted>
                {isMentor ? 'Learning from you' : 'Your mentor'}
              </AppText>
            </div>
          </div>

          <div
            className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3"
            style={{ borderTop: `${theme.borderWidth}px solid ${theme.borderHairline}` }}
          >
            <div>
              <AppText variant="caption" muted>
                Scheduled Time
              </AppText>
              <AppText variant="cardTitle">{formatSessionDate(session.scheduledAt)}</AppText>
            </div>
            <div>
              <AppText variant="caption" muted>
                Format &amp; Duration
              </AppText>
              <AppText variant="cardTitle">
                {formatModeLabel(session.mode)} · {session.durationMins} mins
              </AppText>
            </div>
          </div>

          <div>
            <AppText variant="caption" muted>
              Accessibility &amp; Communication
            </AppText>
            <AppText variant="body">{session.accessibilitySummary}</AppText>
          </div>

          {session.note && (
            <div>
              <AppText variant="caption" muted>
                Session Note
              </AppText>
              <AppText variant="body">{session.note}</AppText>
            </div>
          )}

          {session.rescheduleNote && (
            <div>
              <AppText variant="caption" muted>
                Reschedule Note
              </AppText>
              <AppText variant="body">{session.rescheduleNote}</AppText>
            </div>
          )}
        </section>

        {session.status === 'ACCEPTED' && session.meetingLink && isSafeUrl(session.meetingLink) && (
          <section
            className="sb-card p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            style={{
              backgroundColor: theme.brandPrimarySoft,
              border: `${theme.borderWidth}px solid ${theme.brandPrimary}`,
            }}
          >
            <div>
              <AppText variant="cardTitle">Ready to join your video room?</AppText>
              <AppText variant="caption" muted>
                Live captions supported inside the meeting link.
              </AppText>
            </div>
            <a
              href={session.meetingLink}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 min-h-[48px] px-4 rounded-full font-semibold"
              style={{ backgroundColor: theme.brandPrimary, color: theme.brandPrimaryInk, fontSize: `${scaled(14)}px` }}
            >
              <span>Join Video Room</span>
              <ExternalLink size={16} aria-hidden="true" />
            </a>
          </section>
        )}

        <section className="flex flex-col gap-2.5">
          <AppButton fullWidth onClick={() => onOpenChat(otherUserId)}>
            <MessageSquare size={18} aria-hidden="true" />
            <span>Open Chat with {otherUserName.split(' ')[0]}</span>
          </AppButton>

          {session.status === 'PENDING' && isMentor && (
            <div className="grid grid-cols-2 gap-2.5">
              <AppButton disabled={busy} onClick={() => mutate(() => sessionsApi.accept(session.id))}>
                Accept Request
              </AppButton>
              <AppButton variant="danger" disabled={busy} onClick={() => mutate(() => sessionsApi.decline(session.id))}>
                Decline
              </AppButton>
            </div>
          )}

          {session.status === 'ACCEPTED' && (
            <AppButton
              variant="secondary"
              fullWidth
              onClick={() => {
                downloadSessionIcs(session);
                showToast('Calendar invite (.ics) downloaded!', 'success');
              }}
            >
              <CalendarPlus size={18} aria-hidden="true" />
              <span>Add to Apple / Google Calendar</span>
            </AppButton>
          )}

          {(session.status === 'PENDING' || session.status === 'ACCEPTED') && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <AppButton variant="secondary" fullWidth onClick={() => onOpenReschedule(session)}>
                <RefreshCw size={16} aria-hidden="true" />
                <span>Reschedule</span>
              </AppButton>
              {session.status === 'ACCEPTED' ? (
                <AppButton
                  variant="terracotta"
                  fullWidth
                  disabled={busy}
                  onClick={async () => {
                    const ok = await mutate(() => sessionsApi.complete(session.id));
                    if (ok) setShowMilestone(true);
                  }}
                >
                  <Check size={16} aria-hidden="true" />
                  <span>Mark Completed</span>
                </AppButton>
              ) : (
                <AppButton
                  variant="danger"
                  fullWidth
                  disabled={busy}
                  onClick={() => void mutate(() => sessionsApi.cancel(session.id))}
                >
                  Cancel Request
                </AppButton>
              )}
            </div>
          )}

          {session.status === 'ACCEPTED' && (
            <AppButton
              variant="danger"
              fullWidth
              disabled={busy}
              onClick={() => void mutate(() => sessionsApi.cancel(session.id))}
            >
              Cancel Session
            </AppButton>
          )}

          {session.status === 'COMPLETED' && !session.hasReview && !isMentor && (
            <AppButton variant="terracotta" fullWidth onClick={() => onLeaveReview(session)}>
              <Star size={18} aria-hidden="true" />
              <span>Leave a Review for {session.mentorName.split(' ')[0]}</span>
            </AppButton>
          )}
        </section>
      </main>

      {/* Swap Milestone Celebration Modal (Viral Shareable Moment) */}
      {showMilestone && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Session completed milestone"
          tabIndex={-1}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setShowMilestone(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
          onClick={() => setShowMilestone(false)}
        >
          <motion.div
            initial={settings.reduceMotion ? false : { scale: 0.88, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={
              settings.reduceMotion ? { duration: 0 } : { type: 'spring', damping: 22, stiffness: 320 }
            }
            onClick={(e) => e.stopPropagation()}
            className="sb-card w-full max-w-sm p-6 flex flex-col items-center text-center gap-4"
            style={{
              backgroundColor: theme.bgSurface,
              boxShadow: 'var(--sb-shadow-float)',
            }}
          >
            <div
              className="w-20 h-20 rounded-3xl flex items-center justify-center"
              style={{
                backgroundColor: theme.brandPrimarySoft,
                border: `${theme.borderWidth}px solid ${theme.brandPrimary}`,
              }}
            >
              <SkillBridgeLogo size={52} animated />
            </div>

            <span
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider"
              style={{ backgroundColor: theme.brandAccentSoft, color: theme.brandAccentInk }}
            >
              <Sparkles size={13} aria-hidden="true" />
              SkillBridge Milestone
            </span>

            <div className="flex flex-col gap-1">
              <AppText variant="screenTitle" as="h2">
                Session Completed!
              </AppText>
              <AppText variant="body" muted>
                You completed <strong>{session.skillTitle}</strong> with {otherUserName}.
              </AppText>
            </div>

            <div
              className="w-full p-3.5 rounded-2xl flex items-center justify-center gap-2 font-semibold"
              style={{
                backgroundColor: theme.brandPrimarySoft,
                color: theme.brandPrimary,
                fontSize: `${scaled(13.5)}px`,
              }}
            >
              <Award size={18} aria-hidden="true" />
              <span>
                {isMentor ? '+1 Skill Credit earned for teaching!' : 'Community impact & badges updated!'}
              </span>
            </div>

            <div className="w-full flex flex-col gap-2 pt-1">
              {!isMentor && !session.hasReview && (
                <AppButton
                  fullWidth
                  onClick={() => {
                    setShowMilestone(false);
                    onLeaveReview(session);
                  }}
                >
                  <Star size={17} aria-hidden="true" />
                  <span>Leave a 5-Star Review</span>
                </AppButton>
              )}

              <AppButton
                variant="secondary"
                fullWidth
                onClick={async () => {
                  const res = await shareNative({
                    title: 'SkillBridge Milestone!',
                    text: `I just completed "${session.skillTitle}" on SkillBridge — trading practical skills with zero fees!`,
                  });
                  if (res === 'copied') showToast('Milestone copied to share!', 'success');
                }}
              >
                <Share2 size={16} aria-hidden="true" />
                <span>Share Milestone</span>
              </AppButton>

              <AppButton variant="ghost" fullWidth onClick={() => setShowMilestone(false)}>
                Done
              </AppButton>
            </div>
          </motion.div>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Screen 29: Reschedule Session                                              */
/* -------------------------------------------------------------------------- */
export function RescheduleSessionScreen({
  session,
  onBack,
  onUpdated,
}: {
  session: SessionItem;
  onBack: () => void;
  onUpdated: (updated: SessionItem) => void;
}) {
  const { theme, scaled } = useAccessibility();
  const { showToast } = useToast();
  const upcomingDays = React.useMemo(() => getUpcomingDays(5), []);
  const [selectedDayKey, setSelectedDayKey] = useState(upcomingDays[1].key);
  const [selectedTimeIdx, setSelectedTimeIdx] = useState(2);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const dayObj = upcomingDays.find((d) => d.key === selectedDayKey) ?? upcomingDays[0];
    const slotObj = TIME_SLOTS[selectedTimeIdx] ?? TIME_SLOTS[0];
    const scheduled = new Date(dayObj.date);
    scheduled.setHours(slotObj.hour, slotObj.minute, 0, 0);

    setSaving(true);
    try {
      const updated = await sessionsApi.reschedule(session.id, {
        scheduledAt: scheduled.toISOString(),
        rescheduleNote: note.trim() || undefined,
      });
      showToast('Session time updated!', 'success');
      onUpdated(updated);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to reschedule session.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: theme.bgCanvas }}>
      <TopBar title="Reschedule Session" onBack={onBack} />
      <main className="flex-1 w-full max-w-xl mx-auto px-4 sm:px-6 py-5">
        <form onSubmit={handleSave} className="sb-card p-5 flex flex-col gap-5">
          <div>
            <AppText variant="caption" muted>
              Current time
            </AppText>
            <AppText variant="cardTitle">{formatSessionDate(session.scheduledAt)}</AppText>
          </div>

          <div className="flex flex-col gap-3">
            <AppText variant="cardTitle" as="h2">
              Pick a New Date
            </AppText>
            <div className="grid grid-cols-5 gap-2">
              {upcomingDays.map((day) => {
                const selected = selectedDayKey === day.key;
                return (
                  <button
                    key={day.key}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setSelectedDayKey(day.key)}
                    className="sb-pressable flex flex-col items-center justify-center py-2.5 px-1 rounded-2xl cursor-pointer"
                    style={{
                      backgroundColor: selected ? theme.brandPrimary : theme.bgSurface,
                      color: selected ? theme.brandPrimaryInk : theme.inkPrimary,
                      border: `${theme.borderWidth}px solid ${selected ? theme.brandPrimary : theme.borderHairline}`,
                    }}
                  >
                    <span className="text-[11px] font-semibold uppercase opacity-80">{day.weekday}</span>
                    <span className="font-editorial font-bold text-lg leading-tight tabular-nums">{day.dayNum}</span>
                    <span className="text-[10px] font-medium opacity-75">{day.monthShort}</span>
                  </button>
                );
              })}
            </div>

            <AppText variant="cardTitle" as="h2" className="mt-1">
              Pick a New Time
            </AppText>
            <div className="grid grid-cols-2 gap-2">
              {TIME_SLOTS.map((slot, idx) => {
                const selected = selectedTimeIdx === idx;
                return (
                  <button
                    key={slot.label}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setSelectedTimeIdx(idx)}
                    className="sb-pressable min-h-[48px] px-3.5 rounded-xl font-semibold flex items-center justify-center gap-2 cursor-pointer"
                    style={{
                      backgroundColor: selected ? theme.brandPrimarySoft : theme.bgSurface,
                      color: selected ? theme.brandPrimary : theme.inkPrimary,
                      border: `${theme.borderWidth}px solid ${selected ? theme.brandPrimary : theme.borderHairline}`,
                      fontSize: `${scaled(13.5)}px`,
                    }}
                  >
                    <Clock size={15} aria-hidden="true" />
                    <span>{slot.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="reschedule-note" className="font-semibold" style={{ fontSize: `${scaled(14)}px` }}>
              Message to your partner (Optional)
            </label>
            <textarea
              id="reschedule-note"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Let them know why this new slot works better…"
              className="sb-input w-full px-4 py-3"
              style={{ fontSize: `${scaled(14)}px` }}
            />
          </div>

          <AppButton type="submit" fullWidth size="lg" disabled={saving}>
            {saving ? 'Updating Time…' : 'Send New Time Proposal'}
          </AppButton>
        </form>
      </main>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Screen 17: Leave a Review                                                  */
/* -------------------------------------------------------------------------- */
const REVIEW_TAGS = [
  'Patient Mentor',
  'Clear Explanations',
  'Accessible & Inclusive',
  'Well Prepared',
  'Great Pacing',
];

export function LeaveReviewScreen({
  session,
  onBack,
  onSubmitted,
}: {
  session: SessionItem;
  onBack: () => void;
  onSubmitted: () => void;
}) {
  const { theme, scaled } = useAccessibility();
  const { showToast } = useToast();
  const [rating, setRating] = useState(5);
  const [tags, setTags] = useState<string[]>(['Patient Mentor', 'Accessible & Inclusive']);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const toggleTag = (tag: string) => {
    setTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = comment.trim();
    if (!trimmed) {
      showToast('Please write a brief note about your session before submitting.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await reviewsApi.create({
        sessionId: session.id,
        rating,
        tags,
        comment: trimmed,
      });
      showToast('Thank you for your review!', 'success');
      onSubmitted();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to submit review.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: theme.bgCanvas }}>
      <TopBar title="Leave a Review" onBack={onBack} />
      <main className="flex-1 w-full max-w-xl mx-auto px-4 sm:px-6 py-5">
        <form onSubmit={handleSubmit} className="sb-card p-5 flex flex-col gap-5">
          <div className="flex items-center gap-3">
            <Avatar src={session.mentorAvatar} name={session.mentorName} size={52} />
            <div>
              <AppText variant="sectionHeader" as="h2">
                {session.mentorName}
              </AppText>
              <AppText variant="caption" muted>
                {session.skillTitle}
              </AppText>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <AppText variant="cardTitle" as="h3">
              How was your session?
            </AppText>
            <div className="flex items-center gap-2" role="radiogroup" aria-label="Star rating">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  role="radio"
                  aria-checked={rating === star}
                  aria-label={`${star} star${star > 1 ? 's' : ''}`}
                  onClick={() => setRating(star)}
                  className="min-w-[48px] min-h-[48px] flex items-center justify-center rounded-xl cursor-pointer"
                  style={{
                    backgroundColor: star <= rating ? theme.brandAccentSoft : theme.bgCanvas,
                    border: `${theme.borderWidth}px solid ${star <= rating ? theme.brandAccent : theme.borderHairline}`,
                  }}
                >
                  <Star
                    size={24}
                    fill={star <= rating ? theme.brandAccent : 'none'}
                    color={star <= rating ? theme.brandAccent : theme.inkSecondary}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <AppText variant="cardTitle" as="h3">
              What stood out?
            </AppText>
            <div className="flex flex-wrap gap-2">
              {REVIEW_TAGS.map((tag) => {
                const selected = tags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleTag(tag)}
                    className="min-h-[42px] px-3.5 rounded-full font-medium cursor-pointer"
                    style={{
                      backgroundColor: selected ? theme.brandPrimary : theme.bgSurface,
                      color: selected ? theme.brandPrimaryInk : theme.inkPrimary,
                      border: `${theme.borderWidth}px solid ${selected ? theme.brandPrimary : theme.borderHairline}`,
                      fontSize: `${scaled(13)}px`,
                    }}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="review-comment" className="font-semibold" style={{ fontSize: `${scaled(14)}px` }}>
              Share a few kind words
            </label>
            <textarea
              id="review-comment"
              rows={4}
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="What helped you most during this session?"
              className="sb-input w-full px-4 py-3"
              style={{ fontSize: `${scaled(14)}px` }}
            />
          </div>

          <AppButton type="submit" fullWidth size="lg" disabled={submitting}>
            {submitting ? 'Submitting Review…' : 'Submit Review'}
          </AppButton>
        </form>
      </main>
    </div>
  );
}
