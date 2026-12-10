import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeftRight,
  Award,
  Calendar,
  CalendarDays,
  CalendarPlus,
  Check,
  ChevronRight,
  Clock,
  ExternalLink,
  MessageSquare,
  RefreshCw,
  Share2,
  Sparkles,
  Star,
  Video,
  WifiOff,
} from 'lucide-react';
import { reviewsApi, sessionsApi } from '../../api/endpoints';
import { ApiError, isSimulatedOffline, setSimulatedOffline } from '../../api/client';
import { SessionsCardsSkeleton } from '../../components/PageSkeletons';
import {
  AppButton,
  AppText,
  Avatar,
  DraggableSegmentedControl,
  LargeTitleHeader,
  NavTextButton,
  EmptyState,
  OfflineBanner,
  Portal,
  SkillBridgeLogo,
  StatusBadge,
  TopBar,
} from '../../components/Primitives';
import { useConfirm } from '../../components/confirm';
import { useAccessibility } from '../../context/AccessibilityContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import type { SessionItem, SessionMode, SkillListing } from '../../types/api';
import { downloadSessionIcs } from '../../utils/calendar';
import { formatModeLabel, formatSessionDate, isSafeUrl } from '../../utils/logic';
import { shareNative } from '../../utils/share';
import { computeSkillMatch } from '../../utils/matching';

/** Concrete start times offered for each part of the day a mentor says they are free. */
const SLOTS_BY_PART: Record<string, { label: string; hour: number; minute: number }[]> = {
  Morning: [
    { label: '9:00 AM', hour: 9, minute: 0 },
    { label: '10:30 AM', hour: 10, minute: 30 },
  ],
  Afternoon: [
    { label: '1:00 PM', hour: 13, minute: 0 },
    { label: '3:00 PM', hour: 15, minute: 0 },
  ],
  Evening: [
    { label: '5:30 PM', hour: 17, minute: 30 },
    { label: '7:30 PM', hour: 19, minute: 30 },
  ],
};

function slotsForAvailability(parts: string[]) {
  const known = parts.filter((p) => SLOTS_BY_PART[p]);
  const use = known.length > 0 ? known : Object.keys(SLOTS_BY_PART);
  return use.flatMap((p) => SLOTS_BY_PART[p] ?? []);
}

/** Every slot (used when rescheduling, where both people already agreed to meet). */
const TIME_SLOTS = slotsForAvailability([]);

function getUpcomingDays(count = 5, allowedWeekdays: string[] = []) {
  const days: { key: string; weekday: string; dayNum: string; monthShort: string; date: Date }[] = [];
  const allowed = allowedWeekdays.map((d) => d.slice(0, 3).toLowerCase());
  const base = new Date();
  // Look up to 4 weeks ahead for days the mentor is actually available
  for (let i = 1; i <= 28 && days.length < count; i++) {
    const d = new Date(base);
    d.setDate(base.getDate() + i);
    const weekday = d.toLocaleDateString('en-US', { weekday: 'short' });
    if (allowed.length > 0 && !allowed.includes(weekday.toLowerCase())) continue;
    days.push({
      key: d.toISOString().slice(0, 10),
      weekday,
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

/** One consistent "selected" treatment for every choice control on a form. */
function choiceStyle(
  selected: boolean,
  theme: ReturnType<typeof useAccessibility>['theme'],
  fontSize: string,
): React.CSSProperties {
  return {
    backgroundColor: selected ? theme.brandPrimary : theme.bgSurface,
    color: selected ? theme.brandPrimaryInk : theme.inkPrimary,
    border: `${theme.borderWidth}px solid ${selected ? theme.brandPrimary : theme.borderHairline}`,
    fontSize,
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
  const { theme, scaled, settings } = useAccessibility();
  const mentorFirst = skill.mentorName.split(' ')[0];

  const upcomingDays = React.useMemo(
    () => getUpcomingDays(6, skill.availabilityDays ?? []),
    [skill.availabilityDays],
  );
  const timeSlots = React.useMemo(() => slotsForAvailability(skill.availabilityTime ?? []), [skill.availabilityTime]);
  const match = React.useMemo(
    () => computeSkillMatch(skill, user, settings.defaultCommPrefs),
    [skill, user, settings.defaultCommPrefs],
  );

  // Swap offer: pick from your own teach skills, pre-selecting one the mentor wants
  const mySkills = user?.teachSkills ?? [];
  const [isSwap, setIsSwap] = useState(initialIsSwap);
  const [offeredSwapTitle, setOfferedSwapTitle] = useState(match?.wantedByMentor ?? mySkills[0] ?? '');
  const [customOffer, setCustomOffer] = useState(mySkills.length === 0);
  const [selectedDayKey, setSelectedDayKey] = useState(upcomingDays[0]?.key ?? '');
  const [selectedTimeIdx, setSelectedTimeIdx] = useState(0);
  const supportedModes: SessionMode[] =
    skill.mode === 'BOTH' ? ['ONLINE', 'IN_PERSON'] : [skill.mode === 'IN_PERSON' ? 'IN_PERSON' : 'ONLINE'];
  const [mode, setMode] = useState<SessionMode>(supportedModes[0]);
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const wantedSet = new Set((skill.mentorLearnSkills ?? []).map((w) => w.toLowerCase()));
  const isWanted = (s: string) =>
    [...wantedSet].some((w) => w.includes(s.toLowerCase()) || s.toLowerCase().includes(w));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (isSwap && !offeredSwapTitle.trim()) {
      setError(`Choose the skill you'll teach ${mentorFirst} in return.`);
      return;
    }
    const dayObj = upcomingDays.find((d) => d.key === selectedDayKey) ?? upcomingDays[0];
    const slotObj = timeSlots[selectedTimeIdx] ?? timeSlots[0];
    if (!dayObj || !slotObj) {
      setError('Pick a day and a time.');
      return;
    }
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

  const sectionTitle = (text: string, id?: string) => (
    <h3 id={id} className="font-semibold" style={{ fontSize: `${scaled(16)}px`, color: theme.inkPrimary }}>
      {text}
    </h3>
  );

  const availabilityLine =
    (skill.availabilityDays?.length ?? 0) > 0
      ? `${mentorFirst} is usually free ${skill.availabilityDays.join(', ')}${
          skill.availabilityTime?.length ? ` · ${skill.availabilityTime.join(' / ').toLowerCase()}` : ''
        }`
      : null;

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: theme.bgCanvas }}>
      <TopBar title={isSwap ? 'Propose Swap' : 'Book Session'} onBack={onBack} />
      <main className="flex-1 w-full max-w-xl mx-auto px-4 sm:px-6 py-4 flex flex-col gap-4">
        <div className="sb-card p-4 flex items-center gap-3">
          <Avatar src={skill.mentorAvatar} name={skill.mentorName} size={48} />
          <div className="min-w-0">
            <AppText variant="cardTitle" as="h2" className="line-clamp-2">
              {skill.title}
            </AppText>
            <AppText variant="caption" muted>
              with {skill.mentorName} · {skill.durationMins} min
            </AppText>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          {error && (
            <div
              role="alert"
              className="px-4 py-3 rounded-xl"
              style={{
                backgroundColor: theme.statusDangerBg,
                color: theme.statusDanger,
                border: `${theme.borderWidth}px solid ${theme.statusDanger}`,
                fontSize: `${scaled(14)}px`,
              }}
            >
              {error}
            </div>
          )}

          <section className="sb-card p-4 flex flex-col gap-3" aria-labelledby="exchange-title">
            {sectionTitle('How do you want to learn?', 'exchange-title')}
            <DraggableSegmentedControl
              ariaLabel="Exchange type"
              value={isSwap ? 'swap' : 'book'}
              onChange={(v) => setIsSwap(v === 'swap')}
              options={[
                { id: 'swap', label: 'Swap · free' },
                { id: 'book', label: 'Book · 1 credit' },
              ]}
            />
            <p style={{ fontSize: `${scaled(14)}px`, color: theme.inkSecondary }}>
              {isSwap
                ? `You'll teach ${mentorFirst} one session in return.`
                : `Uses 1 Skill Credit once the session is completed. You have ${user?.availableCredits ?? 0}.`}
            </p>

            {isSwap && (
              <div className="flex flex-col gap-2 pt-1">
                <span className="font-medium" style={{ fontSize: `${scaled(15)}px` }}>
                  You'll teach
                </span>
                <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Skill you'll teach in return">
                  {mySkills.map((s) => {
                    const selected = !customOffer && offeredSwapTitle === s;
                    return (
                      <button
                        key={s}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => {
                          setCustomOffer(false);
                          setOfferedSwapTitle(s);
                        }}
                        className="sb-pressable min-h-[44px] px-3.5 rounded-full font-medium inline-flex items-center gap-1.5 cursor-pointer"
                        style={choiceStyle(selected, theme, `${scaled(14)}px`)}
                      >
                        {selected && <Check size={15} aria-hidden="true" />}
                        <span>{s}</span>
                        {isWanted(s) && (
                          <span className="opacity-80" style={{ fontSize: `${scaled(12)}px` }}>
                            · wanted
                          </span>
                        )}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    role="radio"
                    aria-checked={customOffer}
                    onClick={() => {
                      setCustomOffer(true);
                      setOfferedSwapTitle('');
                    }}
                    className="sb-pressable min-h-[44px] px-3.5 rounded-full font-medium cursor-pointer"
                    style={choiceStyle(customOffer, theme, `${scaled(14)}px`)}
                  >
                    Something else
                  </button>
                </div>
                {customOffer && (
                  <input
                    aria-label="Skill you'll teach in return"
                    value={offeredSwapTitle}
                    onChange={(e) => setOfferedSwapTitle(e.target.value)}
                    placeholder="e.g. Figma basics"
                    className="sb-input w-full px-4"
                    style={{ fontSize: `${scaled(16)}px` }}
                    autoFocus
                  />
                )}
              </div>
            )}
          </section>

          <section className="sb-card p-4 flex flex-col gap-3" aria-labelledby="when-title">
            <div className="flex flex-col gap-0.5">
              {sectionTitle('When?', 'when-title')}
              {availabilityLine && (
                <p style={{ fontSize: `${scaled(14)}px`, color: theme.inkSecondary }}>{availabilityLine}</p>
              )}
            </div>
            <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-1 px-1 pb-0.5" role="radiogroup" aria-label="Day">
              {upcomingDays.map((day) => {
                const selected = selectedDayKey === day.key;
                return (
                  <button
                    key={day.key}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={day.date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
                    onClick={() => setSelectedDayKey(day.key)}
                    className="sb-pressable shrink-0 w-[60px] flex flex-col items-center justify-center py-2 rounded-2xl cursor-pointer"
                    style={choiceStyle(selected, theme, `${scaled(13)}px`)}
                  >
                    <span className="font-semibold uppercase opacity-80" style={{ fontSize: `${Math.min(scaled(11), 14)}px` }}>
                      {day.weekday}
                    </span>
                    <span className="font-editorial font-bold leading-tight tabular-nums" style={{ fontSize: `${Math.min(scaled(20), 26)}px` }}>
                      {day.dayNum}
                    </span>
                    <span className="font-medium opacity-75" style={{ fontSize: `${Math.min(scaled(10), 13)}px` }}>
                      {day.monthShort}
                    </span>
                  </button>
                );
              })}
            </div>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Time">
              {timeSlots.map((slot, idx) => {
                const selected = selectedTimeIdx === idx;
                return (
                  <button
                    key={slot.label}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setSelectedTimeIdx(idx)}
                    className="sb-pressable min-h-[48px] px-3.5 rounded-xl font-semibold flex items-center justify-center gap-2 cursor-pointer tabular-nums"
                    style={choiceStyle(selected, theme, `${scaled(15)}px`)}
                  >
                    <Clock size={15} aria-hidden="true" className="shrink-0" />
                    <span>{slot.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="sb-card p-4 flex flex-col gap-3" aria-labelledby="format-title">
            {sectionTitle('Format', 'format-title')}
            {supportedModes.length > 1 ? (
              <DraggableSegmentedControl
                ariaLabel="Session format"
                value={mode}
                onChange={setMode}
                options={supportedModes.map((m) => ({ id: m, label: formatModeLabel(m) }))}
              />
            ) : (
              <p className="inline-flex items-center gap-2" style={{ fontSize: `${scaled(15)}px` }}>
                <Video size={17} aria-hidden="true" style={{ color: theme.brandPrimary }} />
                {formatModeLabel(supportedModes[0])} only
              </p>
            )}
            <label htmlFor="session-note" className="font-medium pt-1" style={{ fontSize: `${scaled(15)}px` }}>
              Note to {mentorFirst} <span style={{ color: theme.inkSecondary, fontWeight: 400 }}>(optional)</span>
            </label>
            <textarea
              id="session-note"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="What you'd like to focus on, or captioning and pacing needs"
              className="sb-input w-full px-4 py-3"
              style={{ fontSize: `${scaled(16)}px` }}
            />
          </section>

          <AppButton type="submit" fullWidth size="lg" disabled={submitting}>
            {submitting ? 'Sending…' : isSwap ? `Send Swap Proposal` : 'Send Booking Request'}
          </AppButton>
          <p className="text-center pb-4" style={{ fontSize: `${scaled(13)}px`, color: theme.inkSecondary }}>
            {mentorFirst} confirms before anything is scheduled.
          </p>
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
  onMessageMentor,
  onViewSessions,
  onDone,
}: {
  session: SessionItem;
  onMessageMentor: () => void;
  onViewSessions: () => void;
  onDone: () => void;
}) {
  const { theme, scaled, settings } = useAccessibility();
  const mentorFirst = session.mentorName.split(' ')[0];
  const hc = settings.highContrast;
  const still = settings.reduceMotion;
  // Coral is reserved for swaps; a plain booking bridges in teal.
  const arcColor = hc ? '#000000' : session.isSwap ? theme.brandAccent : theme.brandPrimary;

  const rows: Array<{ label: string; value: string }> = [
    ...(session.isSwap && session.offeredSwapTitle
      ? [
          { label: 'You learn', value: session.skillTitle },
          { label: 'You teach', value: session.offeredSwapTitle },
        ]
      : [{ label: 'Skill', value: session.skillTitle }]),
    { label: 'Proposed time', value: formatSessionDate(session.scheduledAt) },
    { label: 'Where', value: `${formatModeLabel(session.mode)} · ${session.durationMins} min` },
  ];

  return (
    <main
      className="min-h-[100dvh] flex flex-col pt-safe pb-safe"
      style={{ backgroundColor: theme.bgCanvas }}
    >
      <div className="h-11 px-4 flex items-center justify-end">
        <NavTextButton onClick={onDone} emphasized>
          Done
        </NavTextButton>
      </div>

      <div className="flex-1 w-full max-w-md mx-auto px-4 flex flex-col justify-center gap-7 py-6">
        {/* The bridge: you ⟶ mentor */}
        <div className="flex flex-col items-center gap-5 text-center">
          <div className="relative w-[248px] h-[96px]" aria-hidden="true">
            <svg viewBox="0 0 248 96" className="absolute inset-0 w-full h-full overflow-visible">
              <motion.path
                d="M 52 62 Q 124 -6 196 62"
                fill="none"
                stroke={arcColor}
                strokeWidth={hc ? 3 : 2.5}
                strokeLinecap="round"
                initial={still ? false : { pathLength: 0, opacity: 0 }}
                animate={{ pathLength: 1, opacity: 1 }}
                transition={{ duration: 0.7, delay: 0.25, ease: [0.22, 1, 0.36, 1] }}
              />
            </svg>
            <motion.div
              className="absolute left-0 bottom-0"
              initial={still ? false : { opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            >
              <Avatar src={session.learnerAvatar} name={session.learnerName} size={68} />
            </motion.div>
            <motion.div
              className="absolute right-0 bottom-0"
              initial={still ? false : { opacity: 0, x: -16 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
            >
              <Avatar src={session.mentorAvatar} name={session.mentorName} size={68} />
            </motion.div>
            <motion.div
              className="absolute left-1/2 top-[14px] -translate-x-1/2 w-9 h-9 rounded-full flex items-center justify-center"
              style={{
                backgroundColor: hc ? '#000000' : arcColor,
                color: '#FFFFFF',
                boxShadow: hc ? 'none' : `0 0 0 4px ${theme.bgCanvas}`,
              }}
              initial={still ? false : { scale: 0.4, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.35, delay: 0.8, ease: [0.22, 1, 0.36, 1] }}
            >
              {session.isSwap ? <ArrowLeftRight size={18} /> : <Check size={18} strokeWidth={2.75} />}
            </motion.div>
          </div>

          <div className="flex flex-col gap-2">
            <AppText variant="screenTitle" as="h1">
              Request sent to {mentorFirst}
            </AppText>
            <p style={{ fontSize: `${scaled(15)}px`, color: theme.inkSecondary, lineHeight: 1.45 }}>
              {mentorFirst} can accept or suggest another time.
              <br />
              We&rsquo;ll notify you as soon as they reply.
            </p>
          </div>
        </div>

        {/* Summary, inset-grouped */}
        <dl
          className="rounded-2xl overflow-hidden"
          style={{
            backgroundColor: theme.bgSurface,
            border: hc ? '2px solid #000000' : 'none',
          }}
        >
          {rows.map((r, i) => (
            <div
              key={r.label}
              className="flex items-baseline justify-between gap-4 px-4 py-3"
              style={{
                borderTop: i === 0 ? 'none' : `${hc ? 2 : 0.5}px solid ${hc ? '#000000' : theme.borderHairline}`,
              }}
            >
              <dt className="shrink-0" style={{ fontSize: `${scaled(15)}px`, color: theme.inkSecondary }}>
                {r.label}
              </dt>
              <dd className="text-right min-w-0" style={{ fontSize: `${scaled(15)}px`, color: theme.inkPrimary }}>
                {r.value}
              </dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="w-full max-w-md mx-auto px-4 pb-4 flex flex-col gap-1.5">
        <AppButton fullWidth size="lg" onClick={onMessageMentor}>
          <MessageSquare size={18} aria-hidden="true" />
          <span>Message {mentorFirst}</span>
        </AppButton>
        <div className="flex justify-center">
          <NavTextButton onClick={onViewSessions}>View in Sessions</NavTextButton>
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
  const confirm = useConfirm();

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

  const handleAction = async (session: SessionItem, action: 'accept' | 'decline' | 'cancel') => {
    const sessionId = session.id;
    if (action !== 'accept') {
      const ok = await confirm({
        header: action === 'decline' ? `Decline ${session.learnerName.split(' ')[0]}'s request?` : 'Cancel this session?',
        message: 'They will be notified. This cannot be undone.',
        confirmLabel: action === 'decline' ? 'Decline Request' : 'Cancel Session',
        destructive: true,
      });
      if (!ok) return;
    }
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

  const now = Date.now();
  const endsAt = (s: SessionItem) => new Date(s.scheduledAt).getTime() + s.durationMins * 60_000;
  const startsAt = (s: SessionItem) => new Date(s.scheduledAt).getTime();
  const byStart = (a: SessionItem, b: SessionItem) => startsAt(a) - startsAt(b);

  const pendingList = sessions.filter((s) => s.status === 'PENDING').sort(byStart);
  const incomingPending = pendingList.filter((s) => s.mentorId === user?.id);
  const sentPending = pendingList.filter((s) => s.mentorId !== user?.id);
  const accepted = sessions.filter((s) => s.status === 'ACCEPTED');
  // Accepted sessions whose time has passed are not "upcoming": they need a wrap-up
  const needsWrapUp = accepted.filter((s) => startsAt(s) <= now).sort(byStart);
  const upcomingList = accepted.filter((s) => startsAt(s) > now).sort(byStart);
  const completedList = sessions
    .filter((s) => s.status === 'COMPLETED' || s.status === 'DECLINED' || s.status === 'CANCELLED')
    .sort((a, b) => byStart(b, a));

  const groups: { title?: string; items: SessionItem[] }[] =
    tab === 'PENDING'
      ? [
          { title: 'Requests for you', items: incomingPending },
          { title: 'Sent by you', items: sentPending },
        ]
      : tab === 'UPCOMING'
        ? [
            { title: 'Needs wrap-up', items: needsWrapUp },
            { title: needsWrapUp.length ? 'Coming up' : undefined, items: upcomingList },
          ]
        : [{ items: completedList }];
  const visibleCount = groups.reduce((n, g) => n + g.items.length, 0);

  return (
    <div className="flex flex-col flex-1" style={{ backgroundColor: theme.bgCanvas }}>
      <LargeTitleHeader
        title="Sessions"
        pinnedAccessory={
          <div className="pb-2.5 pt-0.5">
            <DraggableSegmentedControl
              ariaLabel="Session status filter"
              value={tab}
              onChange={setTab}
              options={[
                { id: 'PENDING', label: 'Pending', badge: loading ? undefined : incomingPending.length },
                {
                  id: 'UPCOMING',
                  label: 'Upcoming',
                  badge: loading ? undefined : upcomingList.length + needsWrapUp.length,
                },
                { id: 'COMPLETED', label: 'Past' },
              ]}
            />
          </div>
        }
      />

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

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-4">
        {loading ? (
          <SessionsCardsSkeleton count={3} />
        ) : visibleCount === 0 ? (
          offlineMsg ? (
            <EmptyState icon={WifiOff}
              title="Couldn't load your sessions"
              description="Check your connection, then try again."
              actionLabel="Try Again"
              onAction={() => void loadSessions()}
            />
          ) : (
            <EmptyState icon={CalendarDays}
              title={
                tab === 'PENDING'
                  ? 'No pending requests'
                  : tab === 'UPCOMING'
                    ? 'Nothing scheduled yet'
                    : 'No past sessions yet'
              }
              description={
                tab === 'PENDING'
                  ? 'Requests you send, and requests from learners who want your skills, show up here.'
                  : 'Find someone who wants what you can teach and propose a swap.'
              }
              actionLabel="Explore Skills"
              onAction={onOpenExplore}
            />
          )
        ) : (
          <div className="flex flex-col gap-6">
            {groups
              .filter((g) => g.items.length > 0)
              .map((group) => (
                <section key={group.title ?? 'all'} className="flex flex-col gap-2.5">
                  {group.title && (
                    <h2
                      className="px-1 font-semibold"
                      style={{ fontSize: `${scaled(15)}px`, color: theme.inkSecondary }}
                    >
                      {group.title}
                    </h2>
                  )}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {group.items.map((session) => {
                      const isMentor = user?.id === session.mentorId;
                      const partnerName = isMentor ? session.learnerName : session.mentorName;
                      const partnerAvatar = isMentor ? session.learnerAvatar : session.mentorAvatar;
                      const dateBadge = getDateBadgeParts(session.scheduledAt);
                      const endTime = new Date(endsAt(session)).toLocaleTimeString(undefined, {
                        hour: 'numeric',
                        minute: '2-digit',
                      });
                      const awaitingWrapUp = session.status === 'ACCEPTED' && startsAt(session) <= now;
                      const canRespond = session.status === 'PENDING' && isMentor;
                      const canReview = session.status === 'COMPLETED' && !session.hasReview && !isMentor;

                      return (
                        <article
                          key={session.id}
                          className="sb-card overflow-hidden"
                          aria-label={`${session.skillTitle} with ${partnerName}`}
                        >
                          <button
                            type="button"
                            onClick={() => onOpenSession(session.id)}
                            className="sb-pressable w-full p-4 flex items-start gap-3 text-left cursor-pointer"
                          >
                            {/* Scannable calendar date tile */}
                            <div
                              className="w-12 py-1.5 rounded-xl flex flex-col items-center justify-center shrink-0 text-center"
                              style={{
                                backgroundColor: awaitingWrapUp ? theme.statusWarningBg : theme.brandPrimarySoft,
                                border: `${theme.borderWidth}px solid ${
                                  settings.highContrast ? theme.borderHairline : 'transparent'
                                }`,
                              }}
                              aria-hidden="true"
                            >
                              <span
                                className="font-semibold uppercase"
                                style={{
                                  color: awaitingWrapUp ? theme.statusWarning : theme.brandPrimary,
                                  fontSize: `${Math.min(scaled(11), 13)}px`,
                                }}
                              >
                                {dateBadge.month}
                              </span>
                              <span
                                className="font-editorial font-bold leading-tight tabular-nums"
                                style={{ color: theme.inkPrimary, fontSize: `${Math.min(scaled(19), 24)}px` }}
                              >
                                {dateBadge.day}
                              </span>
                            </div>

                            <div className="min-w-0 flex-1 flex flex-col gap-1">
                              <AppText variant="cardTitle" as="h3" className="leading-snug">
                                {session.skillTitle}
                              </AppText>
                              <div className="flex items-center gap-2 min-w-0">
                                <Avatar src={partnerAvatar} name={partnerName} size={22} />
                                <span
                                  className="truncate"
                                  style={{ fontSize: `${scaled(14)}px`, color: theme.inkSecondary }}
                                >
                                  {isMentor ? `${partnerName} · learning from you` : `with ${partnerName}`}
                                </span>
                              </div>
                              {/* Time gets its own line so it never truncates, even at large text sizes */}
                              <span
                                className="inline-flex flex-wrap items-center gap-x-1.5 tabular-nums"
                                style={{ fontSize: `${scaled(14)}px`, color: theme.inkPrimary }}
                              >
                                <Clock size={14} aria-hidden="true" style={{ color: theme.inkSecondary }} />
                                <span>
                                  {dateBadge.time} – {endTime}
                                </span>
                                <span style={{ color: theme.inkSecondary }}>· {formatModeLabel(session.mode)}</span>
                              </span>
                              <div className="flex flex-wrap items-center gap-2 pt-1">
                                {awaitingWrapUp ? (
                                  <StatusBadge status="PENDING" customLabel="Did it happen?" />
                                ) : (
                                  <StatusBadge status={session.status} />
                                )}
                                {session.isSwap && (
                                  <span
                                    className="inline-flex items-center gap-1 font-medium"
                                    style={{ fontSize: `${scaled(13)}px`, color: theme.brandAccentInk }}
                                  >
                                    <ArrowLeftRight size={13} aria-hidden="true" />
                                    Swap
                                    {session.offeredSwapTitle ? ` for ${session.offeredSwapTitle}` : ''}
                                  </span>
                                )}
                              </div>
                            </div>

                            <ChevronRight
                              size={20}
                              className="shrink-0 self-center"
                              style={{ color: theme.inkSecondary }}
                              aria-hidden="true"
                            />
                          </button>

                          {(canRespond || canReview) && (
                            <div
                              className="px-4 pb-4 grid grid-cols-2 gap-2"
                              style={{ borderTop: 'none' }}
                            >
                              {canRespond ? (
                                <>
                                  <AppButton
                                    variant="secondary"
                                    fullWidth
                                    disabled={busyId === session.id}
                                    onClick={() => void handleAction(session, 'decline')}
                                  >
                                    Decline
                                  </AppButton>
                                  <AppButton
                                    fullWidth
                                    disabled={busyId === session.id}
                                    onClick={() => void handleAction(session, 'accept')}
                                  >
                                    Accept
                                  </AppButton>
                                </>
                              ) : (
                                <div className="col-span-2">
                                  <AppButton variant="secondary" fullWidth onClick={() => onLeaveReview(session)}>
                                    <Star size={16} aria-hidden="true" />
                                    <span>Leave a review</span>
                                  </AppButton>
                                </div>
                              )}
                            </div>
                          )}
                        </article>
                      );
                    })}
                  </div>
                </section>
              ))}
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
  const confirm = useConfirm();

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
                {formatModeLabel(session.mode)} · {session.durationMins} min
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

        {(() => {
          const startMs = new Date(session.scheduledAt).getTime();
          const endMs = startMs + session.durationMins * 60_000;
          const nowMs = Date.now();
          const hasStarted = nowMs >= startMs;
          const inJoinWindow = nowMs >= startMs - 15 * 60_000 && nowMs <= endMs;
          const meetingLink =
            session.meetingLink && isSafeUrl(session.meetingLink) ? session.meetingLink : null;
          const firstName = otherUserName.split(' ')[0];
          const isActive = session.status === 'PENDING' || session.status === 'ACCEPTED';

          const completeSession = async () => {
            const ok = await mutate(() => sessionsApi.complete(session.id));
            if (ok) setShowMilestone(true);
          };

          const cancelOrDecline = async (kind: 'cancel' | 'decline') => {
            const ok = await confirm({
              header:
                kind === 'decline'
                  ? `Decline ${firstName}'s request?`
                  : session.status === 'PENDING'
                    ? 'Withdraw this request?'
                    : 'Cancel this session?',
              message: `${firstName} will be notified. This cannot be undone.`,
              confirmLabel:
                kind === 'decline'
                  ? 'Decline Request'
                  : session.status === 'PENDING'
                    ? 'Withdraw Request'
                    : 'Cancel Session',
              cancelLabel: 'Keep It',
              destructive: true,
            });
            if (!ok) return;
            const done = await mutate(() =>
              kind === 'decline' ? sessionsApi.decline(session.id) : sessionsApi.cancel(session.id),
            );
            if (done) showToast(kind === 'decline' ? 'Request declined.' : 'Session cancelled.', 'info');
          };

          // One contextual primary action (iOS: a single prominent button per screen)
          let primary: React.ReactNode = null;
          let statusLine: string | null = null;
          if (session.status === 'PENDING' && isMentor) {
            primary = (
              <div className="grid grid-cols-2 gap-2.5">
                <AppButton variant="secondary" size="lg" disabled={busy} onClick={() => void cancelOrDecline('decline')}>
                  Decline
                </AppButton>
                <AppButton size="lg" disabled={busy} onClick={() => void mutate(() => sessionsApi.accept(session.id))}>
                  Accept
                </AppButton>
              </div>
            );
          } else if (session.status === 'PENDING') {
            statusLine = `Waiting for ${firstName} to respond. You'll get a notification.`;
          } else if (session.status === 'ACCEPTED' && hasStarted) {
            statusLine = inJoinWindow ? 'This session is happening now.' : `Did your session with ${firstName} happen?`;
            primary =
              inJoinWindow && meetingLink ? (
                <a
                  href={meetingLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="sb-pressable inline-flex items-center justify-center gap-2 min-h-[52px] px-5 rounded-full font-semibold w-full"
                  style={{ backgroundColor: theme.brandPrimary, color: theme.brandPrimaryInk, fontSize: `${scaled(15)}px` }}
                >
                  <Video size={18} aria-hidden="true" />
                  <span>Join Video Room</span>
                </a>
              ) : (
                <AppButton size="lg" fullWidth disabled={busy} onClick={() => void completeSession()}>
                  <Check size={18} aria-hidden="true" />
                  <span>Mark as Completed</span>
                </AppButton>
              );
          } else if (session.status === 'ACCEPTED') {
            statusLine = `Starts ${formatSessionDate(session.scheduledAt)}.`;
            primary = (
              <AppButton size="lg" fullWidth onClick={() => onOpenChat(otherUserId)}>
                <MessageSquare size={18} aria-hidden="true" />
                <span>Message {firstName}</span>
              </AppButton>
            );
          } else if (session.status === 'COMPLETED' && !session.hasReview && !isMentor) {
            primary = (
              <AppButton size="lg" fullWidth onClick={() => onLeaveReview(session)}>
                <Star size={18} aria-hidden="true" />
                <span>Leave a Review</span>
              </AppButton>
            );
          }

          const rows: { key: string; icon: React.ReactNode; label: string; onClick: () => void }[] = [];
          const primaryIsChat = session.status === 'ACCEPTED' && !hasStarted;
          if (!primaryIsChat) {
            rows.push({
              key: 'chat',
              icon: <MessageSquare size={19} aria-hidden="true" />,
              label: `Message ${firstName}`,
              onClick: () => onOpenChat(otherUserId),
            });
          }
          if (session.status === 'ACCEPTED' && meetingLink && !(hasStarted && inJoinWindow)) {
            rows.push({
              key: 'link',
              icon: <ExternalLink size={19} aria-hidden="true" />,
              label: 'Open video room link',
              onClick: () => window.open(meetingLink, '_blank', 'noopener,noreferrer'),
            });
          }
          if (session.status === 'ACCEPTED' && !hasStarted) {
            rows.push({
              key: 'calendar',
              icon: <CalendarPlus size={19} aria-hidden="true" />,
              label: 'Add to Calendar',
              onClick: () => {
                downloadSessionIcs(session);
                showToast('Calendar invite downloaded', 'success');
              },
            });
          }
          if (isActive && !hasStarted) {
            rows.push({
              key: 'reschedule',
              icon: <RefreshCw size={19} aria-hidden="true" />,
              label: 'Reschedule',
              onClick: () => onOpenReschedule(session),
            });
          }
          if (session.status === 'ACCEPTED' && hasStarted && inJoinWindow && meetingLink) {
            rows.push({
              key: 'complete',
              icon: <Check size={19} aria-hidden="true" />,
              label: 'Mark as Completed',
              onClick: () => void completeSession(),
            });
          }

          return (
            <>
              {(statusLine || primary) && (
                <section className="flex flex-col gap-3">
                  {statusLine && (
                    <p className="px-1" style={{ fontSize: `${scaled(15)}px`, color: theme.inkSecondary }}>
                      {statusLine}
                    </p>
                  )}
                  {primary}
                </section>
              )}

              {rows.length > 0 && (
                <section className="sb-card overflow-hidden" aria-label="Session actions">
                  {rows.map((row, idx) => (
                    <button
                      key={row.key}
                      type="button"
                      onClick={row.onClick}
                      className="sb-pressable w-full min-h-[52px] px-4 flex items-center gap-3 text-left cursor-pointer"
                      style={{
                        borderTop: idx > 0 ? `${theme.borderWidth}px solid ${theme.borderHairline}` : undefined,
                        color: theme.brandPrimary,
                      }}
                    >
                      <span className="shrink-0">{row.icon}</span>
                      <span className="flex-1 font-medium" style={{ fontSize: `${scaled(16)}px`, color: theme.inkPrimary }}>
                        {row.label}
                      </span>
                      <ChevronRight size={18} aria-hidden="true" style={{ color: theme.inkSecondary }} />
                    </button>
                  ))}
                </section>
              )}

              {isActive && !(session.status === 'PENDING' && isMentor) && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void cancelOrDecline('cancel')}
                  className="self-center min-h-[48px] px-4 font-semibold cursor-pointer disabled:opacity-50"
                  style={{ color: theme.statusDanger, fontSize: `${scaled(16)}px` }}
                >
                  {session.status === 'PENDING' ? 'Withdraw Request' : 'Cancel Session'}
                </button>
              )}
            </>
          );
        })()}
      </main>

      {/* Swap Milestone Celebration Modal (Viral Shareable Moment) */}
      {showMilestone && (
        <Portal>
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
                  <span>Leave a Review</span>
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
        </Portal>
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
