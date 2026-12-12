import React, { useCallback, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeftRight,
  Award,
  CalendarDays,
  CalendarPlus,
  Check,
  ChevronRight,
  Clock,
  ExternalLink,
  MessageCircle,
  MessageSquare,
  X,
  RefreshCw,
  Share2,
  Star,
  Video,
  WifiOff,
} from 'lucide-react';
import { reviewsApi, sessionsApi, skillsApi } from '../../api/endpoints';
import { ApiError, isSimulatedOffline, setSimulatedOffline } from '../../api/client';
import { SessionsCardsSkeleton } from '../../components/PageSkeletons';
import {
  AppButton,
  AppText,
  Avatar,
  DraggableSegmentedControl,
  LargeTitleHeader,
  ListSectionHeader,
  NavTextButton,
  EmptyState,
  OfflineBanner,
  Portal,
  SkillBridgeLogo,
  StatusBadge,
  TopBar,
} from '../../components/Primitives';
import { useConfirm } from '../../components/confirm';
import { SwipeRow, type SwipeAction } from '../../components/SwipeRow';
import { useDeferredCommit } from '../../components/useDeferredCommit';
import { useAccessibility } from '../../context/AccessibilityContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import type { SessionItem, SessionMode, SkillListing } from '../../types/api';
import { downloadSessionIcs } from '../../utils/calendar';
import { formatModeLabel, formatSessionDate, isSafeUrl, sessionStatusText } from '../../utils/logic';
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

/** The next `count` days (from tomorrow, or from the day after `after`) on allowed weekdays. */
function getUpcomingDays(count = 5, allowedWeekdays: string[] = [], after?: Date | string) {
  const days: { key: string; weekday: string; dayNum: string; monthShort: string; date: Date }[] = [];
  const allowed = allowedWeekdays.map((d) => d.slice(0, 3).toLowerCase());
  const afterDate = after ? new Date(after) : null;
  const base = afterDate && afterDate.getTime() > Date.now() ? afterDate : new Date();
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

type UpcomingDay = ReturnType<typeof getUpcomingDays>[number];
type TimeSlot = { label: string; hour: number; minute: number };

/** Day chips plus time chips: one picker for every "when" on a form or sheet. */
function DayTimePicker({
  days,
  slots,
  dayKey,
  onDay,
  timeIdx,
  onTime,
  labelPrefix = '',
}: {
  days: UpcomingDay[];
  slots: TimeSlot[];
  dayKey: string;
  onDay: (key: string) => void;
  timeIdx: number;
  onTime: (idx: number) => void;
  labelPrefix?: string;
}) {
  const { theme, scaled } = useAccessibility();
  const months = [...new Set(days.map((d) => d.date.toLocaleDateString(undefined, { month: 'long' })))].join(' – ');
  const zone = new Intl.DateTimeFormat(undefined, { timeZoneName: 'short' })
    .formatToParts(new Date())
    .find((part) => part.type === 'timeZoneName')?.value;
  return (
    <>
      <p style={{ fontSize: `${scaled(13)}px`, color: theme.inkSecondary }}>
        {months}
        {zone ? ` · times in ${zone}` : ''}
      </p>
      <div
        className="flex gap-2 overflow-x-auto no-scrollbar -mx-1 px-1 pb-0.5"
        role="radiogroup"
        aria-label={`${labelPrefix}Day`}
        style={{
          maskImage: 'linear-gradient(to right, #000 85%, transparent)',
          WebkitMaskImage: 'linear-gradient(to right, #000 85%, transparent)',
        }}
      >
        {days.map((day) => {
          const selected = dayKey === day.key;
          return (
            <button
              key={day.key}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-label={day.date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
              onClick={() => onDay(day.key)}
              className="sb-pressable shrink-0 w-[60px] flex flex-col items-center justify-center py-2 rounded-2xl cursor-pointer"
              style={choiceStyle(selected, theme, `${scaled(13)}px`)}
            >
              <span className="font-semibold uppercase opacity-80" style={{ fontSize: `${Math.min(scaled(11), 14)}px` }}>
                {day.weekday}
              </span>
              <span className="font-editorial font-bold leading-tight tabular-nums" style={{ fontSize: `${Math.min(scaled(20), 26)}px` }}>
                {day.dayNum}
              </span>
            </button>
          );
        })}
      </div>
      <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={`${labelPrefix}Time`}>
        {slots.map((slot, idx) => {
          const selected = timeIdx === idx;
          return (
            <button
              key={slot.label}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => onTime(idx)}
              className="sb-pressable min-h-[48px] px-3.5 rounded-xl font-semibold flex items-center justify-center gap-2 cursor-pointer tabular-nums"
              style={choiceStyle(selected, theme, `${scaled(15)}px`)}
            >
              <Clock size={15} aria-hidden="true" className="shrink-0" />
              <span>{slot.label}</span>
            </button>
          );
        })}
      </div>
    </>
  );
}

function toIso(days: UpcomingDay[], dayKey: string, slots: TimeSlot[], timeIdx: number): string | null {
  const dayObj = days.find((d) => d.key === dayKey) ?? days[0];
  const slotObj = slots[timeIdx] ?? slots[0];
  if (!dayObj || !slotObj) return null;
  const at = new Date(dayObj.date);
  at.setHours(slotObj.hour, slotObj.minute, 0, 0);
  return at.toISOString();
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
  /** Undefined (deep link or reload without intent): follow the match. */
  initialIsSwap?: boolean;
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
  // Credits are held while a booking is pending or confirmed, so only free ones can book
  const heldCredits = user?.heldCredits ?? 0;
  const freeCredits = Math.max(0, (user?.availableCredits ?? 0) - heldCredits);
  const canBook = freeCredits > 0;
  const [isSwap, setIsSwap] = useState(canBook ? initialIsSwap ?? Boolean(match?.isMutualSwap) : true);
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

  // The half of a swap where you teach back: agree on it later, or pick a time now.
  // It comes after the session where you learn, so its days start after the chosen one.
  const learnDay = upcomingDays.find((d) => d.key === selectedDayKey)?.date;
  const returnDays = React.useMemo(() => getUpcomingDays(10, [], learnDay), [learnDay]);
  const [pickReturn, setPickReturn] = useState(false);
  const [returnDayKey, setReturnDayKey] = useState(returnDays[2]?.key ?? returnDays[0]?.key ?? '');
  useEffect(() => {
    if (returnDays.length && !returnDays.some((d) => d.key === returnDayKey)) setReturnDayKey(returnDays[0].key);
  }, [returnDays, returnDayKey]);
  const [returnTimeIdx, setReturnTimeIdx] = useState(0);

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
    const returnScheduledAt = isSwap && pickReturn ? toIso(returnDays, returnDayKey, TIME_SLOTS, returnTimeIdx) : null;

    setSubmitting(true);
    try {
      const created = await sessionsApi.create({
        skillListingId: skill.id,
        isSwap,
        offeredSwapTitle: isSwap ? offeredSwapTitle.trim() : undefined,
        returnScheduledAt: returnScheduledAt ?? undefined,
        scheduledAt: scheduled.toISOString(),
        mode,
        note: note.trim() || undefined,
      });
      onSubmitted(created);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't send your request. Check your connection and try again.");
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
      ? `${mentorFirst} is usually available ${skill.availabilityDays.join(', ')}${
          skill.availabilityTime?.length ? ` · ${skill.availabilityTime.join(' / ').toLowerCase()}` : ''
        }`
      : null;

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: theme.bgCanvas }}>
      <TopBar title={isSwap ? 'Propose Swap' : 'Book Session'} onBack={onBack} />
      <main
        className="flex-1 w-full max-w-xl mx-auto px-4 sm:px-6 pt-4 flex flex-col gap-4"
        style={{ paddingBottom: scaled(16) >= 19 ? 260 : 176 }} // clear the docked CTA, which grows with text size
      >
        <div className="sb-card p-4 flex items-center gap-3">
          <Avatar src={skill.mentorAvatar} name={skill.mentorName} size={48} />
          <div className="min-w-0">
            <AppText variant="cardTitle" as="h2" className="line-clamp-2">
              {skill.title}
            </AppText>
            <AppText variant="caption" muted>
              with {skill.mentorName} · {skill.durationMins} min
              {supportedModes.length === 1 ? ` · ${formatModeLabel(supportedModes[0])}` : ''}
            </AppText>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4" noValidate>
          <section className="sb-card p-4 flex flex-col gap-3" aria-labelledby="exchange-title">
            {sectionTitle('How do you want to learn?', 'exchange-title')}
            <DraggableSegmentedControl
              ariaLabel="Exchange type"
              variant="choice"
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
                : canBook
                  ? `Booking holds 1 Skill Credit; it moves when the session is done. You have ${freeCredits} ${freeCredits === 1 ? "credit" : "credits"} available.`
                  : heldCredits > 0
                    ? `Your ${heldCredits === 1 ? 'credit is' : `${heldCredits} credits are`} held for sessions you booked. Swap instead, or teach a session to earn one.`
                    : 'You have no Skill Credits yet. Swap instead, or teach a session to earn one.'}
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

                <span className="font-medium pt-2" style={{ fontSize: `${scaled(15)}px` }}>
                  When you&rsquo;ll teach {mentorFirst}
                </span>
                <DraggableSegmentedControl
                  ariaLabel={`When you'll teach ${mentorFirst}`}
                  variant="choice"
                  value={pickReturn ? 'pick' : 'later'}
                  onChange={(v) => setPickReturn(v === 'pick')}
                  options={[
                    { id: 'later', label: 'Decide later' },
                    { id: 'pick', label: 'Pick a time' },
                  ]}
                />
                {pickReturn ? (
                  <DayTimePicker
                    days={returnDays}
                    slots={TIME_SLOTS}
                    dayKey={returnDayKey}
                    onDay={setReturnDayKey}
                    timeIdx={returnTimeIdx}
                    onTime={setReturnTimeIdx}
                    labelPrefix="Teach-back "
                  />
                ) : (
                  <p style={{ fontSize: `${scaled(14)}px`, color: theme.inkSecondary }}>
                    You can set it from the session once {mentorFirst} accepts. It shows up in Sessions either way.
                  </p>
                )}
              </div>
            )}
          </section>

          <section className="sb-card p-4 flex flex-col gap-3" aria-labelledby="when-title">
            <div className="flex flex-col gap-0.5">
              {sectionTitle(`When ${mentorFirst} teaches you`, 'when-title')}
              {availabilityLine && (
                <p style={{ fontSize: `${scaled(14)}px`, color: theme.inkSecondary }}>{availabilityLine}</p>
              )}
            </div>
            <DayTimePicker
              days={upcomingDays}
              slots={timeSlots}
              dayKey={selectedDayKey}
              onDay={setSelectedDayKey}
              timeIdx={selectedTimeIdx}
              onTime={setSelectedTimeIdx}
            />
          </section>

          <section className="sb-card p-4 flex flex-col gap-3">
            {/* Format is only a question when there is a choice; otherwise it lives in the header line */}
            {supportedModes.length > 1 && (
              <>
                {sectionTitle('Format', 'format-title')}
                <DraggableSegmentedControl
                  ariaLabel="Session format"
                  variant="choice"
                  value={mode}
                  onChange={setMode}
                  options={supportedModes.map((m) => ({ id: m, label: formatModeLabel(m) }))}
                />
              </>
            )}
            <label htmlFor="session-note" className={`font-medium ${supportedModes.length > 1 ? 'pt-1' : ''}`} style={{ fontSize: `${scaled(15)}px` }}>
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

          {scaled(16) >= 19 && (
            <p className="px-1" style={{ fontSize: `${scaled(13)}px`, color: theme.inkSecondary }}>
              {mentorFirst} confirms before anything is scheduled.
            </p>
          )}

          {/* Docked in thumb reach, like Skill Detail; errors show right above the button */}
          <div
            className="fixed bottom-0 left-0 right-0 z-30 px-4 pointer-events-none"
            style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)' }}
          >
            <div
              className={`pointer-events-auto max-w-xl mx-auto rounded-[28px] p-2 flex flex-col gap-1.5 ${settings.highContrast ? '' : 'sb-liquid-glass'}`}
              style={settings.highContrast ? { backgroundColor: '#FFFFFF', border: '2px solid #000000' } : undefined}
            >
              {error && (
                <p role="alert" className="px-3 pt-1 font-medium" style={{ color: theme.statusDanger, fontSize: `${scaled(14)}px` }}>
                  {error}
                </p>
              )}
              <AppButton type="submit" fullWidth size="lg" disabled={submitting || (!isSwap && !canBook)}>
                {submitting ? 'Sending…' : isSwap ? 'Send swap proposal' : 'Send booking request'}
              </AppButton>
              {/* At large text sizes the dock keeps only the button, so the form stays visible */}
              {scaled(16) < 19 && (
                <p className="text-center pb-1" style={{ fontSize: `${scaled(13)}px`, color: theme.inkSecondary }}>
                  {mentorFirst} confirms before anything is scheduled.
                </p>
              )}
            </div>
          </div>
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
    { label: session.isSwap ? 'You learn on' : 'Proposed time', value: formatSessionDate(session.scheduledAt) },
    ...(session.isSwap
      ? [{ label: 'You teach on', value: session.returnScheduledAt ? formatSessionDate(session.returnScheduledAt) : 'To agree together' }]
      : []),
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

/** From this many wrap-ups, Sessions offers one sheet to answer them all. */
const BATCH_WRAP_UP_MIN = 3;

type WrapUpOutcome = 'done' | 'missed';

export function MySessionsScreen({
  initialTab = 'UPCOMING',
  onOpenSession,
  onMessage,
  onOpenExplore,
  onLeaveReview,
  onSessionMutated,
}: {
  initialTab?: SessionTab;
  onOpenSession: (sessionId: string) => void;
  onMessage?: (userId: string) => void;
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
  // Wrap-ups waiting behind their Undo toast are hidden from the to-do groups
  const [pendingDone, setPendingDone] = useState<Set<string>>(() => new Set());
  const deferCommit = useDeferredCommit();
  const confirm = useConfirm();
  const [wrapUpAllOpen, setWrapUpAllOpen] = useState(false);

  const loadSessions = useCallback(async () => {
    setLoading(true);
    setOfflineMsg(null);
    try {
      const data = await sessionsApi.list();
      setSessions(data);
    } catch (err) {
      setOfflineMsg(
        err instanceof ApiError ? err.message : "You're offline. Reconnect, then try again.",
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
        header:
          action === 'decline'
            ? `Decline ${session.learnerName.split(' ')[0]}'s request?`
            : session.status === 'PENDING'
              ? 'Cancel this request?'
              : 'Cancel this session?',
        message: 'They will be notified. This cannot be undone.',
        confirmLabel: action === 'decline' ? 'Decline request' : session.status === 'PENDING' ? 'Cancel request' : 'Cancel session',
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
          ? 'Session accepted'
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

  const handleWrapUp = async (entry: SessionEntry, outcome: 'done' | 'missed') => {
    const { session } = entry;
    if (outcome === 'done') {
      // "It happened" can't be reversed on the server (credits may move), so it waits behind an Undo toast
      setPendingDone((prev) => new Set(prev).add(entry.key));
      const release = () =>
        setPendingDone((prev) => {
          const next = new Set(prev);
          next.delete(entry.key);
          return next;
        });
      deferCommit(
        'Marked as done',
        async () => {
          try {
            if (entry.half === 'return') await sessionsApi.completeReturn(session.id);
            else await sessionsApi.complete(session.id);
          } catch (err) {
            showToast(err instanceof ApiError ? err.message : 'Unable to update session.', 'error');
          } finally {
            await loadSessions();
            release();
            onSessionMutated();
          }
        },
        release,
      );
      return;
    }
    {
      const ok = await confirm({
        header: `Mark “${entry.title}” as not happened?`,
        message:
          entry.half === 'return'
            ? `${entry.partnerName.split(' ')[0]} will be notified. It goes back to Pick a time so you can set a new one.`
            : `${entry.partnerName.split(' ')[0]} will be notified, and no credits move.`,
        confirmLabel: "It didn't happen",
        cancelLabel: 'Go back',
        destructive: true,
      });
      if (!ok) return;
    }
    setBusyId(entry.key);
    try {
      // Each half records exactly the outcome chosen; a missed teach-back returns to "Pick a time"
      if (entry.half === 'return') await sessionsApi.missReturn(session.id);
      else await sessionsApi.cancel(session.id);
      await loadSessions();
      onSessionMutated();
      showToast('Marked as not happened', 'info');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to update session.', 'error');
    } finally {
      setBusyId(null);
    }
  };

  // "Review all": answers chosen in the sheet. Nothing is preselected; unanswered rows stay as they are.
  const handleWrapUpAll = async (answers: Map<SessionEntry, WrapUpOutcome>) => {
    const done = [...answers].filter(([, o]) => o === 'done').map(([e]) => e);
    const missed = [...answers].filter(([, o]) => o === 'missed').map(([e]) => e);
    if (missed.length) {
      const ok = await confirm({
        header: missed.length === 1 ? `Mark “${missed[0].title}” as not happened?` : `Mark ${missed.length} sessions as not happened?`,
        message: 'Each person will be notified, and no credits move. A teach-back goes back to Pick a time.',
        confirmLabel: "They didn't happen",
        cancelLabel: 'Go back',
        destructive: true,
      });
      if (!ok) return;
    }
    setWrapUpAllOpen(false);
    let failed = 0;
    if (missed.length) {
      setBusyId('batch');
      for (const e of missed) {
        try {
          if (e.half === 'return') await sessionsApi.missReturn(e.session.id);
          else await sessionsApi.cancel(e.session.id);
        } catch {
          failed += 1;
        }
      }
      setBusyId(null);
      await loadSessions();
      onSessionMutated();
    }
    if (failed) showToast(`${failed} could not be updated. Try those again.`, 'error');
    if (!done.length) {
      if (!failed) showToast(missed.length === 1 ? 'Marked as not happened' : `${missed.length} marked as not happened`, 'info');
      return;
    }
    // "It happened" moves credits, so the whole batch waits behind one Undo toast
    const keys = done.map((e) => e.key);
    setPendingDone((prev) => new Set([...prev, ...keys]));
    const release = () =>
      setPendingDone((prev) => {
        const next = new Set(prev);
        keys.forEach((k) => next.delete(k));
        return next;
      });
    deferCommit(
      done.length === 1 ? 'Marked as done' : `${done.length} marked as done`,
      async () => {
        let commitFailed = 0;
        for (const e of done) {
          try {
            if (e.half === 'return') await sessionsApi.completeReturn(e.session.id);
            else await sessionsApi.complete(e.session.id);
          } catch {
            commitFailed += 1;
          }
        }
        if (commitFailed) showToast(`${commitFailed} could not be marked as done. Try those again.`, 'error');
        await loadSessions();
        release();
        onSessionMutated();
      },
      release,
    );
  };

  const now = Date.now();
  // Side-by-side buttons stack from larger text sizes so labels never wrap
  const stackPairs = scaled(16) >= 19;

  // A swap is two halves: the session you requested, and the one where you teach back.
  // Each half is its own entry so neither is forgotten.
  const entries: SessionEntry[] = [];
  for (const s of sessions) {
    const viewerIsMentor = user?.id === s.mentorId;
    const partnerName = viewerIsMentor ? s.learnerName : s.mentorName;
    const partnerAvatar = viewerIsMentor ? s.learnerAvatar : s.mentorAvatar;
    entries.push({
      key: s.id,
      session: s,
      half: 'main',
      title: s.skillTitle,
      at: s.scheduledAt,
      viewerTeaches: viewerIsMentor,
      partnerName,
      partnerAvatar,
      done: s.status === 'COMPLETED',
    });
    const swapAgreed = s.isSwap && (s.status === 'ACCEPTED' || s.status === 'COMPLETED');
    if (swapAgreed && s.offeredSwapTitle) {
      entries.push({
        key: `${s.id}:return`,
        session: s,
        half: 'return',
        title: s.offeredSwapTitle,
        at: s.returnScheduledAt,
        viewerTeaches: !viewerIsMentor,
        partnerName,
        partnerAvatar,
        done: Boolean(s.returnCompletedAt),
      });
    }
  }

  const atMs = (e: SessionEntry) => (e.at ? new Date(e.at).getTime() : Number.MAX_SAFE_INTEGER);
  const byStart = (a: SessionEntry, b: SessionEntry) => atMs(a) - atMs(b);
  const isLive = (e: SessionEntry) =>
    !e.done && !pendingDone.has(e.key) && (e.half === 'return' || e.session.status === 'ACCEPTED');
  const mains = entries.filter((e) => e.half === 'main');

  const pendingList = mains.filter((e) => e.session.status === 'PENDING').sort(byStart);
  const incomingPending = pendingList.filter((e) => e.viewerTeaches);
  const sentPending = pendingList.filter((e) => !e.viewerTeaches);
  const live = entries.filter(isLive);
  const needsWrapUp = live.filter((e) => e.at && atMs(e) <= now).sort(byStart);
  const toSchedule = live.filter((e) => !e.at);
  const comingUp = live.filter((e) => e.at && atMs(e) > now).sort(byStart);
  const pastList = entries
    .filter((e) => (e.half === 'main' ? ['COMPLETED', 'DECLINED', 'CANCELLED'].includes(e.session.status) : e.done))
    .sort((a, b) => byStart(b, a));

  const groups: { title?: string; items: SessionEntry[] }[] =
    tab === 'PENDING'
      ? [
          { title: 'Requests for you', items: incomingPending },
          { title: 'Sent by you', items: sentPending },
        ]
      : tab === 'UPCOMING'
        ? [
            { title: 'Needs wrap-up', items: needsWrapUp },
            { title: 'Pick a time', items: toSchedule },
            { title: needsWrapUp.length || toSchedule.length ? 'Coming up' : undefined, items: comingUp },
          ]
        : [{ items: pastList }];
  const visibleCount = groups.reduce((n, g) => n + g.items.length, 0);
  // The Scheduled badge counts to-dos only; the summary line says so when other rows are listed too
  const toDoCount = needsWrapUp.length + toSchedule.length;
  const scheduledSummary =
    tab === 'UPCOMING' && toDoCount > 0 && comingUp.length > 0
      ? `${toDoCount} ${toDoCount === 1 ? 'needs' : 'need'} you · ${comingUp.length} coming up`
      : null;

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
                // Badges count only what needs you: replies to give and sessions to wrap up
                {
                  id: 'PENDING',
                  label: 'Requests',
                  badge: loading ? undefined : incomingPending.length,
                  badgeLabel: `${incomingPending.length} waiting for your reply`,
                },
                {
                  id: 'UPCOMING',
                  label: 'Active',
                  badge: loading ? undefined : toDoCount,
                  badgeLabel: `${toDoCount} need you`,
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
              actionLabel="Try again"
              onAction={() => void loadSessions()}
            />
          ) : (
            <EmptyState icon={CalendarDays}
              title={
                tab === 'PENDING'
                  ? 'No requests right now'
                  : tab === 'UPCOMING'
                    ? 'Nothing scheduled yet'
                    : 'No past sessions yet'
              }
              description={
                tab === 'PENDING'
                  ? 'Requests you send, and requests from learners who want your skills, show up here.'
                  : 'Find someone who wants what you can teach and propose a swap.'
              }
              actionLabel="Explore skills"
              onAction={onOpenExplore}
            />
          )
        ) : (
          <div className="flex flex-col gap-6">
            {scheduledSummary && (
              <p className="px-1 -mb-3" style={{ fontSize: `${scaled(14)}px`, color: theme.inkSecondary }}>
                {scheduledSummary}
              </p>
            )}
            {groups
              .filter((g) => g.items.length > 0)
              .map((group) => (
                <section key={group.title ?? 'all'} className="flex flex-col gap-2.5">
                  {group.title && (
                    <div className="flex items-center justify-between gap-3 px-1">
                      <h2 className="font-semibold" style={{ fontSize: `${scaled(15)}px`, color: theme.inkSecondary }}>
                        {group.title}
                      </h2>
                      {group.items === needsWrapUp && needsWrapUp.length >= BATCH_WRAP_UP_MIN && (
                        <button
                          type="button"
                          disabled={busyId === 'batch'}
                          onClick={() => setWrapUpAllOpen(true)}
                          className="sb-pressable min-h-[44px] -my-2 px-1 font-semibold cursor-pointer disabled:opacity-40"
                          style={{ fontSize: `${Math.min(scaled(15), 19)}px`, color: settings.highContrast ? '#0B4642' : theme.brandPrimary }}
                        >
                          Review all
                        </button>
                      )}
                    </div>
                  )}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {group.items.map((entry) => {
                      const { session } = entry;
                      const dateBadge = entry.at ? getDateBadgeParts(entry.at) : null;
                      const endTime = entry.at
                        ? new Date(new Date(entry.at).getTime() + session.durationMins * 60_000).toLocaleTimeString(undefined, {
                            hour: 'numeric',
                            minute: '2-digit',
                          })
                        : null;
                      const status = entryStatus(entry, user?.id, now);
                      const awaitingWrapUp = isLive(entry) && Boolean(entry.at) && atMs(entry) <= now;
                      const canRespond = entry.half === 'main' && session.status === 'PENDING' && entry.viewerTeaches;
                      const canReview =
                        entry.half === 'main' && session.status === 'COMPLETED' && !session.hasReview && !entry.viewerTeaches;
                      const firstName = entry.partnerName.split(' ')[0];
                      const swapLine =
                        entry.half === 'return'
                          ? entry.viewerTeaches
                            ? `In return, ${firstName} teaches you ${session.skillTitle}`
                            : `In return, you teach ${firstName} ${session.skillTitle}`
                          : session.isSwap && session.offeredSwapTitle
                            ? entry.viewerTeaches
                              ? `In return, ${firstName} teaches you ${session.offeredSwapTitle}`
                              : `In return, you teach ${firstName} ${session.offeredSwapTitle}`
                            : null;

                      // Swipe shortcuts; each one is also a button on this card or on Session Detail
                      const partnerId = entry.viewerTeaches === (entry.half === 'main') ? session.learnerId : session.mentorId;
                      const canCancel =
                        entry.half === 'main' &&
                        !canRespond &&
                        (session.status === 'PENDING' || (session.status === 'ACCEPTED' && atMs(entry) > now));
                      const trailingActions: SwipeAction[] = [
                        ...(onMessage
                          ? [{ label: 'Message', tone: 'neutral' as const, icon: <MessageCircle size={20} aria-hidden="true" />, onSelect: () => onMessage(partnerId) }]
                          : []),
                        ...(canRespond
                          ? [{ label: 'Decline', tone: 'destructive' as const, icon: <X size={20} aria-hidden="true" />, onSelect: () => void handleAction(session, 'decline') }]
                          : canCancel
                            ? [{ label: 'Cancel', tone: 'destructive' as const, icon: <X size={20} aria-hidden="true" />, onSelect: () => void handleAction(session, 'cancel') }]
                            : []),
                      ];
                      const leadingActions: SwipeAction[] = awaitingWrapUp
                        ? [{ label: 'Done', tone: 'primary', icon: <Check size={20} aria-hidden="true" />, onSelect: () => void handleWrapUp(entry, 'done') }]
                        : canRespond
                          ? [{ label: 'Accept', tone: 'primary', icon: <Check size={20} aria-hidden="true" />, onSelect: () => void handleAction(session, 'accept') }]
                          : canReview
                            ? [{ label: 'Review', tone: 'primary', icon: <Star size={20} aria-hidden="true" />, onSelect: () => onLeaveReview(session) }]
                            : [];

                      return (
                        <article
                          key={entry.key}
                          className="sb-card overflow-hidden"
                          aria-label={`${entry.title} with ${entry.partnerName}`}
                        >
                          <SwipeRow leading={leadingActions} trailing={trailingActions} fullSwipeLeading={awaitingWrapUp}>
                          <button
                            type="button"
                            onClick={() => onOpenSession(session.id)}
                            className="sb-pressable w-full p-4 flex items-start gap-3 text-left cursor-pointer"
                          >
                            {/* Scannable calendar date tile */}
                            <div
                              className="w-12 py-1.5 rounded-xl flex flex-col items-center justify-center shrink-0 text-center"
                              style={{
                                backgroundColor: settings.highContrast
                                  ? '#FFFFFF'
                                  : awaitingWrapUp || !dateBadge
                                    ? theme.statusWarningBg
                                    : theme.brandPrimarySoft,
                                border: `${theme.borderWidth}px solid ${
                                  settings.highContrast ? theme.borderHairline : 'transparent'
                                }`,
                                minHeight: 52,
                              }}
                              aria-hidden="true"
                            >
                              {dateBadge ? (
                                <>
                                  <span
                                    className="font-semibold uppercase"
                                    style={{
                                      color: settings.highContrast ? '#000000' : awaitingWrapUp ? theme.statusWarning : theme.brandPrimary,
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
                                </>
                              ) : (
                                <CalendarPlus size={20} style={{ color: settings.highContrast ? '#000000' : theme.statusWarning }} />
                              )}
                            </div>

                            <div className="min-w-0 flex-1 flex flex-col gap-1">
                              <AppText variant="cardTitle" as="h3" className="leading-snug">
                                {entry.title}
                              </AppText>
                              {/* Role on its own wrapping line: never truncated at large text sizes */}
                              <div className="flex items-start gap-2 min-w-0">
                                <Avatar src={entry.partnerAvatar} name={entry.partnerName} size={22} />
                                <span style={{ fontSize: `${scaled(14)}px`, color: theme.inkSecondary }}>
                                  {entry.viewerTeaches ? `You teach ${entry.partnerName}` : `${entry.partnerName} teaches you`}
                                </span>
                              </div>
                              <span
                                className="inline-flex flex-wrap items-center gap-x-1.5 tabular-nums"
                                style={{ fontSize: `${scaled(14)}px`, color: theme.inkPrimary }}
                              >
                                <Clock size={14} aria-hidden="true" style={{ color: theme.inkSecondary }} />
                                {dateBadge ? (
                                  <>
                                    <span>
                                      {dateBadge.time} – {endTime}
                                    </span>
                                    <span style={{ color: theme.inkSecondary }}>{formatModeLabel(session.mode)}</span>
                                  </>
                                ) : (
                                  <span>No time yet · tap to pick one</span>
                                )}
                              </span>
                              {swapLine && (
                                <span
                                  className="inline-flex items-start gap-1.5 font-medium"
                                  style={{
                                    fontSize: `${scaled(13)}px`,
                                    color: settings.highContrast ? '#000000' : theme.brandAccentInk,
                                  }}
                                >
                                  <ArrowLeftRight size={13} className="shrink-0 mt-[0.2em]" aria-hidden="true" />
                                  <span>{swapLine}</span>
                                </span>
                              )}
                              {entry.at && !awaitingWrapUp && (
                                <div className="pt-1">
                                  <StatusBadge status={session.status} customLabel={status.label} tone={status.tone} />
                                </div>
                              )}
                            </div>

                            <ChevronRight
                              size={20}
                              className="shrink-0 self-center"
                              style={{ color: theme.inkSecondary }}
                              aria-hidden="true"
                            />
                          </button>

                          {(canRespond || canReview || awaitingWrapUp) && (
                            <div className={`px-4 pb-4 grid gap-2 ${stackPairs ? 'grid-cols-1' : 'grid-cols-2'}`}>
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
                              ) : awaitingWrapUp ? (
                                entry.half === 'return' ? (
                                  <div className="col-span-2">
                                    <AppButton
                                      fullWidth
                                      disabled={busyId === entry.key}
                                      onClick={() => void handleWrapUp(entry, 'done')}
                                    >
                                      <Check size={16} aria-hidden="true" />
                                      <span>It happened</span>
                                    </AppButton>
                                  </div>
                                ) : (
                                  <>
                                    <AppButton
                                      variant="secondary"
                                      fullWidth
                                      disabled={busyId === entry.key}
                                      onClick={() => void handleWrapUp(entry, 'missed')}
                                    >
                                      Didn&rsquo;t happen
                                    </AppButton>
                                    <AppButton
                                      fullWidth
                                      disabled={busyId === entry.key}
                                      onClick={() => void handleWrapUp(entry, 'done')}
                                    >
                                      <Check size={16} aria-hidden="true" />
                                      <span>It happened</span>
                                    </AppButton>
                                  </>
                                )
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
                          </SwipeRow>
                        </article>
                      );
                    })}
                  </div>
                </section>
              ))}
          </div>
        )}
      </main>

      {wrapUpAllOpen && (
        <WrapUpAllSheet
          entries={needsWrapUp}
          onCancel={() => setWrapUpAllOpen(false)}
          onDone={(answers) => void handleWrapUpAll(answers)}
        />
      )}
    </div>
  );
}

/** "Review all": one answer per session that needs wrap-up. Nothing starts selected. */
function WrapUpAllSheet({
  entries,
  onCancel,
  onDone,
}: {
  entries: SessionEntry[];
  onCancel: () => void;
  onDone: (answers: Map<SessionEntry, WrapUpOutcome>) => void;
}) {
  const { theme, scaled, settings } = useAccessibility();
  const hc = settings.highContrast;
  const [answers, setAnswers] = useState<Map<string, WrapUpOutcome>>(() => new Map());
  const answered = answers.size;
  const choose = (key: string, outcome: WrapUpOutcome) =>
    setAnswers((prev) => {
      const next = new Map(prev);
      if (next.get(key) === outcome) next.delete(key);
      else next.set(key, outcome);
      return next;
    });
  const hairline = `${hc ? 2 : 0.5}px solid ${hc ? '#000000' : theme.borderHairline}`;

  return (
    <Portal>
      <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40" onClick={onCancel}>
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="wrap-up-all-title"
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-t-3xl px-4 pt-2 pb-safe flex flex-col gap-3"
          style={{ backgroundColor: theme.mode === 'dark' ? theme.bgSurface : theme.bgCanvas, border: hc ? '2px solid #000000' : 'none' }}
        >
          <div className="grid grid-cols-[1fr_auto_1fr] items-center min-h-[44px]">
            <span className="justify-self-start">
              <NavTextButton onClick={onCancel}>Cancel</NavTextButton>
            </span>
            <h2 id="wrap-up-all-title" className="font-semibold text-center" style={{ fontSize: `${Math.min(scaled(17), 21)}px` }}>
              Wrap up
            </h2>
            <span className="justify-self-end">
              <NavTextButton
                emphasized
                disabled={answered === 0}
                onClick={() => onDone(new Map(entries.filter((e) => answers.has(e.key)).map((e) => [e, answers.get(e.key)!])))}
              >
                Done
              </NavTextButton>
            </span>
          </div>
          <p className="px-1" style={{ fontSize: `${scaled(14)}px`, color: theme.inkSecondary }}>
            Did these happen? Credits move only for sessions that happened. Anything you skip stays in Needs wrap-up.
          </p>
          <ul
            className="rounded-2xl overflow-hidden mb-4"
            style={{ backgroundColor: theme.mode === 'dark' ? theme.bgSubtle : theme.bgSurface, border: hc ? '2px solid #000000' : 'none' }}
          >
            {entries.map((entry, idx) => {
              const value = answers.get(entry.key);
              const when = entry.at ? formatSessionDate(entry.at) : '';
              const role = entry.viewerTeaches ? `You taught ${entry.partnerName}` : `${entry.partnerName} taught you`;
              return (
                <li key={entry.key} className="px-4 py-3 flex flex-col gap-2.5" style={{ borderTop: idx ? hairline : undefined }}>
                  <div className="flex items-start gap-3">
                    <Avatar src={entry.partnerAvatar} name={entry.partnerName} size={36} />
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold leading-snug" style={{ fontSize: `${scaled(15)}px` }}>
                        {entry.title}
                      </p>
                      <p style={{ fontSize: `${scaled(13)}px`, color: theme.inkSecondary }}>
                        {role}
                        {when ? ` · ${when}` : ''}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label={`Did ${entry.title} with ${entry.partnerName} happen?`}>
                    {([
                      // Same order as the buttons on each card
                      ['missed', 'Didn’t happen'],
                      ['done', 'It happened'],
                    ] as const).map(([outcome, label]) => {
                      const on = value === outcome;
                      return (
                        <button
                          key={outcome}
                          type="button"
                          role="radio"
                          aria-checked={on}
                          onClick={() => choose(entry.key, outcome)}
                          className="sb-pressable min-h-[44px] px-3 rounded-full font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer"
                          style={{
                            backgroundColor: on ? (hc ? '#000000' : theme.brandPrimary) : theme.bgSurface,
                            color: on ? (hc ? '#FFFFFF' : theme.brandPrimaryInk) : theme.inkPrimary,
                            border: `${theme.borderWidth}px solid ${on ? (hc ? '#000000' : theme.brandPrimary) : theme.borderHairline}`,
                            fontSize: `${Math.min(scaled(14), 18)}px`,
                          }}
                        >
                          {on && <Check size={15} aria-hidden="true" />}
                          <span>{label}</span>
                        </button>
                      );
                    })}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </Portal>
  );
}

type SessionEntry = {
  key: string;
  session: SessionItem;
  half: 'main' | 'return';
  title: string;
  at?: string;
  viewerTeaches: boolean;
  partnerName: string;
  partnerAvatar: string;
  done: boolean;
};

/** Status for one half of a session, in the shared vocabulary. */
function entryStatus(entry: SessionEntry, userId: string | undefined, now: number) {
  if (entry.half === 'main') return sessionStatusText(entry.session, userId, now);
  if (entry.done) return { label: 'Completed', tone: 'success' as const };
  if (!entry.at) return { label: 'Time not set', tone: 'warning' as const };
  return new Date(entry.at).getTime() <= now
    ? { label: 'Needs wrap-up', tone: 'warning' as const }
    : { label: 'Confirmed', tone: 'success' as const };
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
  // The teach-back comes after the main session
  const returnDays = React.useMemo(() => getUpcomingDays(10, [], session?.scheduledAt), [session?.scheduledAt]);
  const [returnSheet, setReturnSheet] = useState(false);
  const [returnDayKey, setReturnDayKey] = useState(returnDays[2]?.key ?? returnDays[0]?.key ?? '');
  useEffect(() => {
    if (returnDays.length && !returnDays.some((d) => d.key === returnDayKey)) setReturnDayKey(returnDays[0].key);
  }, [returnDays, returnDayKey]);
  const [returnTimeIdx, setReturnTimeIdx] = useState(0);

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
  const otherFirst = otherUserName.split(' ')[0];
  const hc = settings.highContrast;
  const stackPairs = scaled(16) >= 19;
  const statusText = sessionStatusText(session, user?.id);
  const groupStyle: React.CSSProperties = { backgroundColor: theme.bgSurface, border: hc ? '2px solid #000000' : 'none' };
  const separator = `${hc ? 2 : 0.5}px solid ${hc ? '#000000' : theme.borderHairline}`;
  // In a swap, the "Your swap" group carries both halves with their times, so no separate When row
  const detailRows = [
    ...(session.isSwap && session.offeredSwapTitle ? [] : [{ label: 'When', value: formatSessionDate(session.scheduledAt) }]),
    { label: 'Format', value: `${formatModeLabel(session.mode)} · ${session.durationMins} min` },
    { label: 'Accessibility and communication', value: session.accessibilitySummary },
    ...(session.note ? [{ label: isMentor ? `Note from ${otherFirst}` : 'Your note', value: session.note }] : []),
    ...(session.rescheduleNote ? [{ label: 'Reschedule note', value: session.rescheduleNote }] : []),
  ];
  // The requester (learner of the first half) teaches back in the second half
  const returnStarted = session.returnScheduledAt ? new Date(session.returnScheduledAt).getTime() <= Date.now() : false;
  const swapAlive = session.status === 'PENDING' || session.status === 'ACCEPTED' || session.status === 'COMPLETED';
  const missReturnHalf = async () => {
    const ok = await confirm({
      header: `Mark “${session.offeredSwapTitle ?? 'this half'}” as not happened?`,
      message: `${otherFirst} will be notified. It goes back to Pick a time so you can set a new one.`,
      confirmLabel: "It didn't happen",
      cancelLabel: 'Go back',
      destructive: true,
    });
    if (ok && (await mutate(() => sessionsApi.missReturn(session.id)))) showToast('Marked as not happened', 'info');
  };
  type HalfAction = { label: string; onClick: () => void };
  const swapHalves: { key: string; role: string; title: string; when?: string; done: boolean; action?: HalfAction; secondary?: HalfAction }[] = [
    { key: 'main', role: isMentor ? 'You teach' : 'You learn', title: session.skillTitle, when: session.scheduledAt, done: session.status === 'COMPLETED' },
    {
      key: 'return',
      role: isMentor ? 'You learn' : 'You teach',
      title: session.offeredSwapTitle ?? '',
      when: session.returnScheduledAt,
      done: Boolean(session.returnCompletedAt),
      action:
        !swapAlive || session.returnCompletedAt
          ? undefined
          : returnStarted && session.status !== 'PENDING'
            ? { label: 'It happened', onClick: () => void mutate(() => sessionsApi.completeReturn(session.id)) }
            : { label: session.returnScheduledAt ? 'Change' : 'Set a time', onClick: () => setReturnSheet(true) },
      secondary:
        swapAlive && !session.returnCompletedAt && returnStarted && session.status !== 'PENDING'
          ? { label: "Didn't happen", onClick: () => void missReturnHalf() }
          : undefined,
    },
  ];
  const saveReturn = async () => {
    const iso = toIso(returnDays, returnDayKey, TIME_SLOTS, returnTimeIdx);
    if (!iso) return;
    const ok = await mutate(() => sessionsApi.scheduleReturn(session.id, iso));
    if (ok) {
      setReturnSheet(false);
      showToast(`Time set. ${otherFirst} will be notified.`, 'success');
    }
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: theme.bgCanvas }}>
      <TopBar title="Session Details" onBack={onBack} />
      <main className="flex-1 w-full max-w-2xl mx-auto px-4 sm:px-6 py-5 flex flex-col gap-6">
        <header className="flex flex-col items-center text-center gap-2">
          <Avatar src={otherUserAvatar} name={otherUserName} size={64} />
          <AppText variant="screenTitle" as="h2" className="text-balance">
            {session.skillTitle}
          </AppText>
          <p style={{ fontSize: `${scaled(15)}px`, color: theme.inkSecondary }}>
            {isMentor ? `You teach ${otherUserName}` : `${otherUserName} teaches you`}
          </p>
          <StatusBadge status={session.status} customLabel={statusText.label} tone={statusText.tone} />
        </header>

        <dl className="order-2 rounded-2xl overflow-hidden" style={groupStyle}>
          {detailRows.map((r, i) => (
            <div
              key={r.label}
              className="flex flex-col gap-0.5 px-4 py-3"
              style={{ borderTop: i === 0 ? 'none' : separator }}
            >
              <dt style={{ fontSize: `${scaled(13)}px`, color: theme.inkSecondary }}>{r.label}</dt>
              <dd style={{ fontSize: `${scaled(16)}px`, color: theme.inkPrimary }}>{r.value}</dd>
            </div>
          ))}
        </dl>

        {session.isSwap && session.offeredSwapTitle && (
          <section className="order-3 flex flex-col gap-2" aria-labelledby="swap-halves-title">
            <h3
              id="swap-halves-title"
              className="px-1 inline-flex items-center gap-1.5 font-semibold uppercase"
              style={{ fontSize: `${scaled(13)}px`, color: theme.inkSecondary, letterSpacing: '0.02em' }}
            >
              <ArrowLeftRight size={14} aria-hidden="true" style={{ color: hc ? '#000000' : theme.brandAccent }} />
              Your swap
            </h3>
            <ul className="rounded-2xl overflow-hidden" style={groupStyle}>
              {swapHalves.map((half, i) => (
                <li
                  key={half.key}
                  className="flex items-center gap-3 px-4 py-3"
                  style={{ borderTop: i === 0 ? 'none' : separator }}
                >
                  <div className="min-w-0 flex-1 flex flex-col gap-0.5">
                    <span style={{ fontSize: `${scaled(13)}px`, color: theme.inkSecondary }}>{half.role}</span>
                    <span className="font-semibold" style={{ fontSize: `${scaled(16)}px`, color: theme.inkPrimary }}>
                      {half.title}
                    </span>
                    <span style={{ fontSize: `${scaled(14)}px`, color: half.when ? theme.inkPrimary : theme.statusWarning }}>
                      {half.when ? formatSessionDate(half.when) : 'Time not set yet'}
                      {half.done ? ' · Done' : ''}
                    </span>
                  </div>
                  {half.secondary && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={half.secondary.onClick}
                      className="shrink-0 min-h-[44px] px-1 font-semibold cursor-pointer disabled:opacity-50"
                      style={{ color: hc ? '#000000' : theme.brandPrimary, fontSize: `${scaled(14)}px` }}
                    >
                      {half.secondary.label}
                    </button>
                  )}
                  {half.action && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={half.action.onClick}
                      className="sb-pressable shrink-0 min-h-[44px] px-3.5 rounded-full font-semibold cursor-pointer disabled:opacity-50"
                      style={{
                        backgroundColor: hc ? '#FFFFFF' : theme.brandPrimarySoft,
                        color: hc ? '#000000' : theme.brandPrimary,
                        border: hc ? '2px solid #000000' : 'none',
                        fontSize: `${scaled(14)}px`,
                      }}
                    >
                      {half.action.label}
                    </button>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}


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
            // A credit booking moves a credit and can't be undone, so confirm it first
            if (!session.isSwap) {
              const sure = await confirm({
                header: 'Mark this session as happened?',
                message: isMentor
                  ? `1 Skill Credit moves from ${firstName} to you. This can't be undone.`
                  : `1 Skill Credit moves from you to ${firstName}. This can't be undone.`,
                confirmLabel: 'It happened',
                cancelLabel: 'Go back',
              });
              if (!sure) return;
            }
            const ok = await mutate(() => sessionsApi.complete(session.id));
            if (ok) setShowMilestone(true);
          };

          const cancelOrDecline = async (kind: 'cancel' | 'decline' | 'missed') => {
            const ok = await confirm({
              header:
                kind === 'missed'
                  ? `Mark this session as not happened?`
                  : kind === 'decline'
                  ? `Decline ${firstName}'s request?`
                  : session.status === 'PENDING'
                    ? 'Withdraw this request?'
                    : 'Cancel this session?',
              message: `${firstName} will be notified. This cannot be undone.`,
              confirmLabel:
                kind === 'missed'
                  ? "It didn't happen"
                  : kind === 'decline'
                  ? 'Decline request'
                  : session.status === 'PENDING'
                    ? 'Withdraw request'
                    : 'Cancel session',
              cancelLabel: 'Keep it',
              destructive: true,
            });
            if (!ok) return;
            const done = await mutate(() =>
              kind === 'decline' ? sessionsApi.decline(session.id) : sessionsApi.cancel(session.id),
            );
            if (done) showToast(kind === 'decline' ? 'Request declined' : kind === 'missed' ? 'Marked as not happened' : 'Session cancelled', 'info');
          };

          // One contextual primary action (iOS: a single prominent button per screen)
          let primary: React.ReactNode = null;
          let statusLine: string | null = null;
          if (session.status === 'PENDING' && isMentor) {
            primary = (
              <div className={`grid gap-2.5 ${stackPairs ? 'grid-cols-1' : 'grid-cols-2'}`}>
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
                  <span>Join video room</span>
                </a>
              ) : (
                <div className={`grid gap-2.5 ${stackPairs ? 'grid-cols-1' : 'grid-cols-2'}`}>
                  <AppButton variant="secondary" size="lg" disabled={busy} onClick={() => void cancelOrDecline('missed')}>
                    Didn&rsquo;t happen
                  </AppButton>
                  <AppButton size="lg" disabled={busy} onClick={() => void completeSession()}>
                    <Check size={18} aria-hidden="true" />
                    <span>It happened</span>
                  </AppButton>
                </div>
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
                <span>Leave a review</span>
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
          if (session.status === 'ACCEPTED' && meetingLink && !hasStarted) {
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
                <section className="order-1 flex flex-col gap-3">
                  {statusLine && (
                    <p className="px-1" style={{ fontSize: `${scaled(15)}px`, color: theme.inkSecondary }}>
                      {statusLine}
                    </p>
                  )}
                  {primary}
                </section>
              )}

              {rows.length > 0 && (
                <section className="order-4 sb-card overflow-hidden" aria-label="Session actions">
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

              {isActive && !hasStarted && !(session.status === 'PENDING' && isMentor) && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void cancelOrDecline('cancel')}
                  className="order-5 self-center min-h-[48px] px-4 font-semibold cursor-pointer disabled:opacity-50"
                  style={{ color: theme.statusDanger, fontSize: `${scaled(16)}px` }}
                >
                  {session.status === 'PENDING' ? 'Withdraw request' : 'Cancel session'}
                </button>
              )}
            </>
          );
        })()}
      </main>

      {returnSheet && (
        <Portal>
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40" onClick={() => setReturnSheet(false)}>
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="return-sheet-title"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-t-3xl px-4 pt-2 pb-safe flex flex-col gap-4"
              style={{ backgroundColor: theme.mode === 'dark' ? theme.bgSurface : theme.bgCanvas, border: hc ? '2px solid #000000' : 'none' }}
            >
              <div className="flex items-center justify-between gap-2 min-h-[44px]">
                <NavTextButton onClick={() => setReturnSheet(false)}>Cancel</NavTextButton>
                <h2 id="return-sheet-title" className="font-semibold text-center" style={{ fontSize: `${Math.min(scaled(17), 21)}px` }}>
                  {isMentor ? `When ${otherFirst} teaches you` : `When you teach ${otherFirst}`}
                </h2>
                <NavTextButton emphasized onClick={() => void saveReturn()}>
                  Save
                </NavTextButton>
              </div>
              <div className="flex flex-col gap-3 pb-4">
                <DayTimePicker
                  days={returnDays}
                  slots={TIME_SLOTS}
                  dayKey={returnDayKey}
                  onDay={setReturnDayKey}
                  timeIdx={returnTimeIdx}
                  onTime={setReturnTimeIdx}
                  labelPrefix="Swap "
                />
              </div>
            </div>
          </div>
        </Portal>
      )}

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

            <div className="flex flex-col gap-1">
              <AppText variant="screenTitle" as="h2">
                Session completed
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
                {isMentor ? '+1 Skill Credit for teaching' : 'Your badges and history are updated'}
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
                  <span>Leave a review</span>
                </AppButton>
              )}

              <AppButton
                variant="secondary"
                fullWidth
                onClick={async () => {
                  const res = await shareNative({
                    title: 'SkillBridge',
                    text: `I just completed "${session.skillTitle}" on SkillBridge — trading practical skills with zero fees!`,
                  });
                  if (res === 'copied') showToast('Copied to share', 'success');
                }}
              >
                <Share2 size={16} aria-hidden="true" />
                <span>Share milestone</span>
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
  const { theme, scaled, settings } = useAccessibility();
  const { showToast } = useToast();
  // Offer only the mentor's available days and times, like booking does
  const [availability, setAvailability] = useState<{ days: string[]; times: string[] } | null>(null);
  useEffect(() => {
    let alive = true;
    skillsApi
      .getById(session.skillListingId)
      .then((l) => alive && setAvailability({ days: l.availabilityDays ?? [], times: l.availabilityTime ?? [] }))
      .catch(() => alive && setAvailability({ days: [], times: [] }));
    return () => {
      alive = false;
    };
  }, [session.skillListingId]);
  const days = React.useMemo(() => getUpcomingDays(6, availability?.days ?? []), [availability]);
  const slots = React.useMemo(() => slotsForAvailability(availability?.times ?? []), [availability]);
  const [dayKey, setDayKey] = useState('');
  const [timeIdx, setTimeIdx] = useState(0);
  useEffect(() => {
    if (days.length && !days.some((d) => d.key === dayKey)) setDayKey(days[0].key);
  }, [days, dayKey]);
  useEffect(() => {
    if (timeIdx >= slots.length) setTimeIdx(0);
  }, [slots, timeIdx]);
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const hc = settings.highContrast;

  const handleSave = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const iso = toIso(days, dayKey, slots, timeIdx);
    if (!iso) return;
    setSaving(true);
    try {
      const updated = await sessionsApi.reschedule(session.id, {
        scheduledAt: iso,
        rescheduleNote: note.trim() || undefined,
      });
      showToast('New time sent', 'success');
      onUpdated(updated);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to reschedule session.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const sectionTitle = (text: string, id: string) => <ListSectionHeader id={id}>{text}</ListSectionHeader>;

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: theme.bgCanvas }}>
      <TopBar title="Reschedule" onBack={onBack} />
      <main className="flex-1 w-full max-w-xl mx-auto px-4 sm:px-6 py-5 pb-40">
        <form id="reschedule-form" onSubmit={handleSave} className="flex flex-col gap-5">
          <section className="flex flex-col gap-2" aria-labelledby="resched-current">
            {sectionTitle('Current time', 'resched-current')}
            <div className="sb-card px-4 py-3">
              <AppText variant="body">{formatSessionDate(session.scheduledAt)}</AppText>
              <AppText variant="caption" muted>
                {session.skillTitle}
              </AppText>
            </div>
          </section>

          <section className="flex flex-col gap-2" aria-labelledby="resched-new">
            {sectionTitle('New time', 'resched-new')}
            <div className="sb-card p-4 flex flex-col gap-3">
              {availability === null ? (
                <AppText variant="body" muted>
                  Loading available times…
                </AppText>
              ) : (
                <DayTimePicker days={days} slots={slots} dayKey={dayKey} onDay={setDayKey} timeIdx={timeIdx} onTime={setTimeIdx} />
              )}
            </div>
          </section>

          <section className="flex flex-col gap-2" aria-labelledby="resched-note-title">
            {sectionTitle('Message (optional)', 'resched-note-title')}
            <div className="sb-card overflow-hidden">
              <label htmlFor="reschedule-note" className="sr-only">
                Message to your partner
              </label>
              <textarea
                id="reschedule-note"
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Why this time works better"
                className="w-full px-4 py-3 bg-transparent outline-none resize-none"
                style={{ fontSize: `${scaled(16)}px`, color: theme.inkPrimary }}
              />
            </div>
          </section>
        </form>
      </main>

      {/* Docked in thumb reach, like booking */}
      <div
        className="fixed bottom-0 left-0 right-0 z-30 px-4 pointer-events-none"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)' }}
      >
        <div
          className={`pointer-events-auto max-w-xl mx-auto rounded-[28px] p-2 ${hc ? '' : 'sb-liquid-glass'}`}
          style={hc ? { backgroundColor: '#FFFFFF', border: '2px solid #000000' } : undefined}
        >
          <AppButton onClick={() => void handleSave()} fullWidth size="lg" disabled={saving || availability === null}>
            {saving ? 'Sending…' : 'Send new time'}
          </AppButton>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Screen 17: Leave a Review                                                  */
/* -------------------------------------------------------------------------- */
const REVIEW_TAGS = ['Patient', 'Clear explanations', 'Accessible & inclusive', 'Well prepared', 'Good pacing'];
const RATING_WORDS = ['', 'Poor', 'Fair', 'Good', 'Great', 'Excellent'];

export function LeaveReviewScreen({
  session,
  onBack,
  onSubmitted,
}: {
  session: SessionItem;
  onBack: () => void;
  onSubmitted: () => void;
}) {
  const { theme, scaled, settings } = useAccessibility();
  const { showToast } = useToast();
  const [rating, setRating] = useState(0);
  const [tags, setTags] = useState<string[]>([]);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const toggleTag = (tag: string) => {
    setTags((prev) => (prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]));
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    e?.preventDefault();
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
      showToast('Review posted. Thank you.', 'success');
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
      <main className="flex-1 w-full max-w-xl mx-auto px-4 sm:px-6 py-5 pb-36">
        <form id="review-form" onSubmit={handleSubmit} className="sb-card p-5 flex flex-col gap-5">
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
            <div className="flex items-center gap-1" role="radiogroup" aria-label="Star rating">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  role="radio"
                  aria-checked={rating === star}
                  aria-label={`${star} star${star > 1 ? 's' : ''}`}
                  onClick={() => setRating(star)}
                  className="sb-pressable min-w-[48px] min-h-[48px] flex items-center justify-center rounded-xl cursor-pointer"
                >
                  {/* Same ink star as every rating display; coral stays reserved for swaps */}
                  <Star
                    size={30}
                    strokeWidth={1.75}
                    fill={star <= rating ? theme.inkPrimary : 'none'}
                    color={star <= rating ? theme.inkPrimary : theme.inkSecondary}
                    aria-hidden="true"
                  />
                </button>
              ))}
            </div>
            <p aria-live="polite" style={{ fontSize: `${scaled(14)}px`, color: theme.inkSecondary }}>
              {rating ? RATING_WORDS[rating] : 'Tap a star to rate'}
            </p>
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
              style={{ fontSize: `${scaled(16)}px` }}
            />
          </div>
        </form>
      </main>

      {/* Docked like every other form */}
      <div
        className="fixed bottom-0 left-0 right-0 z-30 px-4 pointer-events-none"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)' }}
      >
        <div
          className={`pointer-events-auto max-w-xl mx-auto rounded-[28px] p-2 ${settings.highContrast ? '' : 'sb-liquid-glass'}`}
          style={settings.highContrast ? { backgroundColor: '#FFFFFF', border: '2px solid #000000' } : undefined}
        >
          <AppButton fullWidth size="lg" disabled={submitting || rating === 0} onClick={() => void handleSubmit()}>
            {submitting ? 'Posting…' : rating === 0 ? 'Choose a rating' : 'Post review'}
          </AppButton>
        </div>
      </div>
    </div>
  );
}
