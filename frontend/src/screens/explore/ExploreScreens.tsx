import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeftRight,
  Info,
  ArrowRight,
  Award,
  Bell,
  Bookmark,
  Brush,
  Calendar,
  Camera,
  Captions,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  Code2,
  Flag,
  Globe,
  HandHeart,
  Languages,
  MapPin,
  MessageSquare,
  MoreHorizontal,
  Music,
  Palette,
  Scissors,
  Search,
  SearchX,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
  Users,
  Utensils,
  Video,
  WifiOff,
  X,
} from 'lucide-react';
import { requestsApi, skillsApi, usersApi, workshopsApi } from '../../api/endpoints';
import { ApiError } from '../../api/client';
import {
  AppButton,
  AppText,
  Avatar,
  EmptyState,
  LargeTitleHeader,
  NavBackButton,
  NavIconButton,
  NavTextButton,
  OfflineBanner,
  ListSectionHeader,
  SearchField,
  SkillBridgeLogo,
  SkillCardSkeleton,
  TopBar,
  useScrollEdge,
} from '../../components/Primitives';
import { SkillCard } from '../../components/SkillCard';
import { HowSwapsWorkSheet } from '../../components/HowSwapsWorkSheet';
import { useConfirm } from '../../components/confirm';
import { useAccessibility } from '../../context/AccessibilityContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import type {
  CommunityRequest,
  MentorPublicProfile,
  SessionMode,
  SkillLevel,
  SkillListing,
  WorkshopItem,
} from '../../types/api';
import { formatLevelLabel, formatModeLabel, formatRelativeTime, formatSessionDate } from '../../utils/logic';
import { hapticLight } from '../../utils/haptics';
import { computeSkillMatch } from '../../utils/matching';
import { shareNative } from '../../utils/share';

export interface ExploreFiltersState {
  search: string;
  category: string;
  mode: SessionMode | '';
  level: SkillLevel | '';
  language: string;
  accessibilityTag: string;
}

import {
  ACCESSIBILITY_OPTIONS,
  AVAILABILITY_DAYS as DAYS,
  AVAILABILITY_TIMES as TIMES,
  LANGUAGES,
  SKILL_CATEGORIES,
} from '../../constants/catalog';

const CATEGORIES = [...SKILL_CATEGORIES];
const CATEGORY_ICONS: Record<string, React.ComponentType<{ size?: number }>> = {
  All: Sparkles,
  Design: Palette,
  Art: Brush,
  Coding: Code2,
  Languages: Languages,
  Music: Music,
  Cooking: Utensils,
  Crafts: Scissors,
  Photography: Camera,
};

/* -------------------------------------------------------------------------- */
/* Screens 3 & 28: Explore Home Feed (adapts live to High-Contrast 1.4x)      */
/* -------------------------------------------------------------------------- */
export function ExploreHomeScreen({
  filters,
  onChangeFilters,
  onOpenFilterModal,
  onOpenSearch,
  onSelectSkill,
  onOpenCommunityRequests,
  onOpenCommunityCircles,
  onOpenOfferSkill,
  onOpenNotifications,
  onRequireAuth,
  unreadNotifications,
}: {
  filters: ExploreFiltersState;
  onChangeFilters: (next: ExploreFiltersState) => void;
  onOpenFilterModal: () => void;
  onOpenSearch: () => void;
  onSelectSkill: (skill: SkillListing) => void;
  onOpenCommunityRequests: () => void;
  onOpenCommunityCircles?: (tab?: 'all' | 'joined' | 'hosting') => void;
  onOpenOfferSkill: () => void;
  onOpenNotifications: () => void;
  onRequireAuth?: (reason: string) => void;
  unreadNotifications: number;
}) {
  const { user } = useAuth();
  const { theme, settings, scaled } = useAccessibility();
  const { showToast } = useToast();
  const [skills, setSkills] = useState<SkillListing[]>([]);
  const [workshops, setWorkshops] = useState<WorkshopItem[]>([]);
  const [rsvpBusyId, setRsvpBusyId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [offlineError, setOfflineError] = useState<string | null>(null);

  // Top skill category strip: swipe to scroll, tap to select
  const catTrackRef = useRef<HTMLDivElement | null>(null);
  const catBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [catIndicator, setCatIndicator] = useState<{ left: number; width: number }>({
    left: 0,
    width: 0,
  });

  const measureCategoryIndicator = useCallback((categoryName: string) => {
    const btn = catBtnRefs.current[categoryName];
    if (!btn) return;
    setCatIndicator({ left: btn.offsetLeft, width: btn.offsetWidth });
  }, []);

  useEffect(() => {
    measureCategoryIndicator(filters.category);
    const onResize = () => measureCategoryIndicator(filters.category);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [filters.category, settings.textScale, measureCategoryIndicator]);

  const loadSkills = useCallback(async () => {
    setLoading(true);
    setOfflineError(null);
    try {
      const [data, circles] = await Promise.all([
        skillsApi.list({
          search: filters.search || undefined,
          category: filters.category === 'All' ? undefined : filters.category,
          mode: filters.mode || undefined,
          level: filters.level || undefined,
          language: filters.language || undefined,
          accessibilityTag: filters.accessibilityTag || undefined,
        }),
        workshopsApi.list().catch(() => [] as WorkshopItem[]),
      ]);
      setSkills(data);
      setWorkshops(circles);
    } catch (err) {
      setOfflineError(err instanceof ApiError ? err.message : 'Unable to load skills.');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  const handleToggleCircle = async (circle: WorkshopItem) => {
    if (!user) {
      if (onRequireAuth) {
        onRequireAuth('Sign in to RSVP for Community Circles');
      } else {
        showToast('Sign in to RSVP for Community Circles', 'info');
      }
      return;
    }
    if (circle.hostId === user.id) {
      onOpenCommunityCircles?.('hosting');
      return;
    }
    if (rsvpBusyId) return;
    setRsvpBusyId(circle.id);
    try {
      const res = await workshopsApi.toggleRsvp(circle.id);
      setWorkshops((prev) =>
        prev.map((w) =>
          w.id === circle.id ? { ...w, isJoined: res.joined, seatsTaken: res.seatsTaken } : w,
        ),
      );
      showToast(
        res.joined ? `Joined "${circle.title}"!` : `Left "${circle.title}"`,
        res.joined ? 'success' : 'info',
      );
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to update RSVP', 'error');
    } finally {
      setRsvpBusyId(null);
    }
  };

  useEffect(() => {
    void loadSkills();
  }, [loadSkills]);

  const activeFilterCount = [
    filters.mode,
    filters.level,
    filters.language,
    filters.accessibilityTag,
  ].filter(Boolean).length;

  // Applied filters as dismissible chips under the search field (the category has its own strip)
  const appliedChips: { key: string; label: string; clear: Partial<ExploreFiltersState> }[] = [
    ...(filters.search ? [{ key: 'search', label: `“${filters.search}”`, clear: { search: '' } }] : []),
    ...(filters.mode ? [{ key: 'mode', label: formatModeLabel(filters.mode), clear: { mode: '' as const } }] : []),
    ...(filters.level ? [{ key: 'level', label: formatLevelLabel(filters.level), clear: { level: '' as const } }] : []),
    ...(filters.language ? [{ key: 'language', label: filters.language, clear: { language: '' } }] : []),
    ...(filters.accessibilityTag
      ? [{ key: 'a11y', label: filters.accessibilityTag, clear: { accessibilityTag: '' } }]
      : []),
  ];

  const isHC = settings.highContrast;

  const rankedSkills = React.useMemo(() => {
    // Never recommend your own listings back to you
    const withMatch = skills.filter((s) => s.mentorId !== user?.id).map((s) => ({
      skill: s,
      match: computeSkillMatch(s, user, settings.defaultCommPrefs),
    }));
    if (!user) return withMatch;
    // Preferred session language (Learning Preferences) breaks ties in favour of listings taught in it
    const pref = settings.appLanguage?.toLowerCase();
    const langBonus = (s: SkillListing) => (pref && s.languages.some((l) => l.toLowerCase() === pref) ? 0.5 : 0);
    return withMatch.sort(
      (a, b) => (b.match?.score ?? 0) + langBonus(b.skill) - ((a.match?.score ?? 0) + langBonus(a.skill)),
    );
  }, [skills, user, settings.defaultCommPrefs, settings.appLanguage]);

  const featuredEntry = rankedSkills[0];

  return (
    <div className="flex flex-col flex-1" style={{ backgroundColor: theme.bgCanvas }}>
      <LargeTitleHeader
        title="Explore"
        leading={<SkillBridgeLogo size={24} />}
        titleAdornment={
          !user ? (
            <span
              className="px-2 py-0.5 rounded-full font-semibold"
              style={{ backgroundColor: theme.bgSubtle, color: theme.inkSecondary, fontSize: `${scaled(12)}px` }}
            >
              Guest
            </span>
          ) : null
        }
        trailing={
          <>
            {user ? (
              <NavTextButton onClick={onOpenOfferSkill} ariaLabel="Offer a skill">
                Offer skill
              </NavTextButton>
            ) : (
              <button
                type="button"
                onClick={onOpenOfferSkill}
                className="min-h-[44px] px-2 font-semibold cursor-pointer"
                style={{ color: theme.brandPrimary, fontSize: `${Math.min(scaled(17), 21)}px` }}
              >
                Sign in
              </button>
            )}
            <NavIconButton
              onClick={onOpenNotifications}
              ariaLabel={`Notifications${unreadNotifications > 0 ? ` (${unreadNotifications} unread)` : ''}`}
              badge={unreadNotifications}
            >
              <Bell size={22} strokeWidth={2} aria-hidden="true" />
            </NavIconButton>
          </>
        }
        accessory={
          <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="Search skills, mentors, or topics"
              className="sb-glass-pill flex-1 min-w-0 flex items-center gap-2 px-3 min-h-[40px] rounded-[10px] text-left cursor-pointer"
              style={{ border: isHC ? `${theme.borderWidth}px solid ${theme.borderHairline}` : undefined }}
            >
              <Search size={18} className="shrink-0" style={{ color: theme.inkSecondary }} aria-hidden="true" />
              <span
                className="truncate"
                style={{
                  color: filters.search ? theme.inkPrimary : theme.inkSecondary,
                  fontSize: `${Math.min(scaled(17), 21)}px`,
                }}
              >
                {filters.search || 'Skills, mentors, topics'}
              </span>
            </button>
            <button
              type="button"
              onClick={onOpenFilterModal}
              aria-label={`Filters${activeFilterCount ? ` (${activeFilterCount} active)` : ''}`}
              className="sb-pressable relative w-10 h-10 rounded-[10px] flex items-center justify-center shrink-0 cursor-pointer"
              style={{
                backgroundColor: activeFilterCount > 0 ? theme.brandPrimary : 'var(--sb-control-fill)',
                color: activeFilterCount > 0 ? theme.brandPrimaryInk : theme.inkPrimary,
                border: isHC ? '2px solid #000000' : 'none',
              }}
            >
              <SlidersHorizontal size={18} aria-hidden="true" />
              {activeFilterCount > 0 && (
                <span
                  className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center text-[11px] font-bold"
                  style={{ backgroundColor: theme.inkPrimary, color: theme.bgCanvas }}
                >
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>
          {appliedChips.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar -mx-1 px-1" aria-label="Applied filters">
              {appliedChips.map((chip) => (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => onChangeFilters({ ...filters, ...chip.clear })}
                  aria-label={`Remove filter: ${chip.label}`}
                  className="sb-pressable shrink-0 min-h-[32px] pl-3 pr-2 rounded-full inline-flex items-center gap-1 font-medium whitespace-nowrap cursor-pointer"
                  style={{
                    backgroundColor: isHC ? '#FFFFFF' : theme.brandPrimarySoft,
                    color: isHC ? '#000000' : theme.brandPrimary,
                    border: isHC ? '2px solid #000000' : 'none',
                    fontSize: `${Math.min(scaled(14), 18)}px`,
                  }}
                >
                  {chip.label}
                  <X size={14} strokeWidth={2.5} aria-hidden="true" />
                </button>
              ))}
              {appliedChips.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    onChangeFilters({ ...filters, search: '', mode: '', level: '', language: '', accessibilityTag: '' })
                  }
                  className="shrink-0 min-h-[32px] px-2 font-normal whitespace-nowrap cursor-pointer"
                  style={{ color: theme.brandPrimary, fontSize: `${Math.min(scaled(14), 18)}px` }}
                >
                  Clear all
                </button>
              )}
            </div>
          )}
          </div>
        }
        pinnedAccessory={
      <div
        ref={catTrackRef}
        className="relative flex items-center gap-5 overflow-x-auto no-scrollbar -mx-1 px-1 pt-0.5 select-none"
        style={{ touchAction: 'pan-x', WebkitUserSelect: 'none', WebkitTouchCallout: 'none' }}
        role="tablist"
        aria-label="Skill categories"
      >
        {CATEGORIES.map((cat) => {
          const selected = filters.category === cat;
          const CatIcon = CATEGORY_ICONS[cat] ?? Sparkles;
          return (
            <button
              key={cat}
              ref={(el) => {
                catBtnRefs.current[cat] = el;
              }}
              type="button"
              role="tab"
              aria-selected={filters.category === cat}
              onClick={() => {
                hapticLight();
                catBtnRefs.current[cat]?.scrollIntoView({ inline: 'nearest', block: 'nearest', behavior: settings.reduceMotion ? 'auto' : 'smooth' });
                onChangeFilters({ ...filters, category: cat });
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  hapticLight();
                  onChangeFilters({ ...filters, category: cat });
                }
              }}
              className="sb-pressable relative flex flex-col items-center justify-center gap-1 min-h-[44px] pb-2 pt-1 whitespace-nowrap cursor-pointer shrink-0"
              style={{ color: selected ? theme.inkPrimary : theme.inkSecondary }}
            >
              <CatIcon size={19} />
              <span
                className="leading-none tracking-tight"
                style={{
                  fontSize: `${scaled(12)}px`,
                  fontWeight: selected ? 700 : 500,
                }}
              >
                {cat}
              </span>
            </button>
          );
        })}

        {catIndicator.width > 0 && (
          <motion.span
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-0 rounded-full"
            style={{
              backgroundColor: theme.brandPrimary,
              height: '2.5px',
            }}
            animate={{
              x: catIndicator.left,
              width: catIndicator.width,
            }}
            transition={
              settings.reduceMotion
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 460, damping: 32, mass: 0.65 }
            }
          />
        )}
      </div>
        }
      />

      {offlineError && <OfflineBanner message={offlineError} onRetry={loadSkills} retrying={loading} />}

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-5 flex flex-col gap-6">
        {/* App Store "Today" Full-Bleed Photo Hero Card (Top Mutual Swap Match) */}
        {!loading && featuredEntry && filters.category === 'All' && activeFilterCount === 0 && !filters.search && (
          <section
            aria-label="Featured swap match"
            onClick={() => onSelectSkill(featuredEntry.skill)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectSkill(featuredEntry.skill);
              }
            }}
            className="sb-card sb-card-interactive relative overflow-hidden cursor-pointer"
            style={{
              minHeight: isHC ? undefined : '236px',
              backgroundColor: isHC ? '#FFFFFF' : '#0F172A',
              border: isHC ? '2px solid #000000' : 'none',
              boxShadow: isHC ? 'none' : 'var(--sb-shadow-float)',
            }}
          >
            {/* High Contrast keeps the photo as a band above solid text, never under it */}
            {isHC && featuredEntry.skill.coverImage && (
              <img
                src={featuredEntry.skill.coverImage}
                alt=""
                referrerPolicy="no-referrer"
                className="block w-full h-40 object-cover"
                style={{ borderBottom: "2px solid #000000" }}
              />
            )}
            {!isHC && featuredEntry.skill.coverImage && (
              <>
                <img
                  src={featuredEntry.skill.coverImage}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="absolute inset-0 w-full h-full object-cover"
                />
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background:
                      'linear-gradient(180deg, rgba(15,23,42,0.18) 0%, rgba(15,23,42,0.34) 42%, rgba(15,23,42,0.92) 100%)',
                  }}
                />
              </>
            )}

            <div
              className={`relative z-10 h-full p-5 flex flex-col justify-between gap-4 ${isHC ? "" : "min-h-[236px]"}`}
              style={{ color: isHC ? '#000000' : '#FFFFFF' }}
            >
              {/* Top Row: what kind of match this is, and why (no invented percentages) */}
              <div className="flex flex-wrap items-center gap-2">
                {featuredEntry.match?.isMutualSwap ? (
                  <span
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full sb-t-xs font-bold tracking-tight"
                    style={{ backgroundColor: isHC ? '#000000' : '#C8402F', color: '#FFFFFF' }}
                  >
                    <ArrowLeftRight size={12} aria-hidden="true" />
                    Mutual swap
                  </span>
                ) : (
                  <span
                    className={`px-3 py-1 rounded-full sb-t-xs font-bold tracking-tight ${isHC ? '' : 'sb-glass-photo-dark'}`}
                    style={{
                      backgroundColor: isHC ? '#000000' : undefined,
                      color: '#FFFFFF',
                    }}
                  >
                    {featuredEntry.match && featuredEntry.match.kind !== 'none' ? 'Best match for you' : featuredEntry.skill.category}
                  </span>
                )}
                {featuredEntry.match?.hint && (
                  <span
                    className={`px-2.5 py-1 rounded-full sb-t-xs font-semibold ${
                      isHC ? '' : 'sb-glass-photo-dark'
                    }`}
                    style={{
                      backgroundColor: isHC ? '#FFFFFF' : undefined,
                      color: isHC ? '#000000' : '#F8FAFC',
                      border: isHC ? '2px solid #000000' : undefined,
                    }}
                  >
                    {featuredEntry.match.isMutualSwap
                      ? `Wants your ${featuredEntry.match.wantedByMentor}`
                      : featuredEntry.match.hint}
                  </span>
                )}
              </div>

              {/* Bottom Row: Bold Title, Mentor & Glass Action Pill */}
              <div className="flex flex-col gap-3">
                <h2
                  className={`font-editorial font-bold leading-tight text-balance ${scaled(16) >= 19 ? "line-clamp-2" : "line-clamp-3"}`}
                  style={{ fontSize: `${scaled(22)}px` }}
                >
                  {featuredEntry.skill.title}
                </h2>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar src={featuredEntry.skill.mentorAvatar} name={featuredEntry.skill.mentorName} size={32} />
                    <div className="min-w-0">
                      <div className="sb-t-sm font-semibold truncate leading-tight">
                        {featuredEntry.skill.mentorName}
                      </div>
                      <div className="sb-t-xs opacity-80">
                        {featuredEntry.skill.durationMins} min · {formatModeLabel(featuredEntry.skill.mode)} · {featuredEntry.skill.languages.slice(0, 2).join(', ')}
                      </div>
                    </div>
                  </div>
                  <span
                    className="inline-flex items-center justify-center gap-1 min-h-[38px] px-4 rounded-full font-semibold shrink-0 backdrop-blur-md"
                    style={{
                      backgroundColor: isHC ? '#0B4642' : 'rgba(255, 255, 255, 0.94)',
                      color: isHC ? '#FFFFFF' : '#0F172A',
                      fontSize: `${scaled(13)}px`,
                    }}
                  >
                    <span>{featuredEntry.match?.isMutualSwap ? 'View swap' : 'View'}</span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </span>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Entry to Circles even before any exist, so the feature is discoverable */}
        {!loading && workshops.length === 0 && filters.category === 'All' && activeFilterCount === 0 && !filters.search && onOpenCommunityCircles && (
          <button
            type="button"
            onClick={() => onOpenCommunityCircles('all')}
            className="sb-card sb-pressable w-full p-4 flex items-center gap-3 text-left cursor-pointer"
          >
            <span
              className="w-11 h-11 rounded-full flex items-center justify-center shrink-0"
              style={{ backgroundColor: theme.brandPrimarySoft, color: theme.brandPrimary }}
              aria-hidden="true"
            >
              <Users size={20} />
            </span>
            <span className="flex-1 min-w-0">
              <span className="block font-semibold" style={{ fontSize: `${scaled(16)}px` }}>
                Community Circles
              </span>
              <span className="block" style={{ fontSize: `${scaled(14)}px`, color: theme.inkSecondary }}>
                Host the first small group
              </span>
            </span>
            <ChevronRight size={20} aria-hidden="true" style={{ color: theme.inkSecondary }} />
          </button>
        )}

        {/* Live Community Circles (Small-Group Micro-Workshops) */}
        {!loading && workshops.length > 0 && filters.category === 'All' && activeFilterCount === 0 && !filters.search && (
          <section aria-label="Live community circles" className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AppText variant="sectionHeader" as="h2">
                  Community Circles
                </AppText>
                <span
                  className="px-2.5 py-0.5 rounded-full font-bold"
                  style={{
                    backgroundColor: theme.brandAccentSoft,
                    color: theme.brandAccentInk,
                    fontSize: `${scaled(12)}px`,
                  }}
                >
                  Small Groups
                </span>
              </div>
              <button
                type="button"
                onClick={() => onOpenCommunityCircles?.('all')}
                className="inline-flex items-center gap-1 font-semibold cursor-pointer min-h-[44px] px-2"
                style={{ color: theme.brandPrimary, fontSize: `${scaled(13)}px` }}
              >
                <span>See all</span>
                <ArrowRight size={14} aria-hidden="true" />
              </button>
            </div>
            <div className="flex gap-3.5 overflow-x-auto snap-x snap-mandatory no-scrollbar -mx-4 px-4 pb-1">
              {workshops.map((circle) => {
                const seatsLeft = Math.max(0, circle.maxSeats - circle.seatsTaken);
                const isHost = Boolean(user && circle.hostId === user.id);
                return (
                  <article
                    key={circle.id}
                    className="sb-card w-[286px] shrink-0 snap-start p-4 flex flex-col justify-between gap-3"
                  >
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="px-2.5 py-0.5 rounded-full font-semibold"
                          style={{
                            backgroundColor: theme.brandPrimarySoft,
                            color: theme.brandPrimary,
                            fontSize: `${scaled(12)}px`,
                          }}
                        >
                          {circle.category}
                        </span>
                        <span
                          className="inline-flex items-center gap-1 font-semibold tabular-nums"
                          style={{
                            color: seatsLeft <= 2 ? theme.brandAccentInk : theme.inkSecondary,
                            fontSize: `${scaled(12)}px`,
                          }}
                        >
                          <Users size={13} aria-hidden="true" />
                          {circle.seatsTaken}/{circle.maxSeats}
                          {seatsLeft <= 2 && seatsLeft > 0 ? ' · Almost full' : ' joined'}
                        </span>
                      </div>

                      <h3
                        className="font-editorial font-semibold leading-snug"
                        style={{ fontSize: `${scaled(16)}px`, color: theme.inkPrimary }}
                      >
                        {circle.title}
                      </h3>

                      <p
                        className="line-clamp-2"
                        style={{ fontSize: `${scaled(13)}px`, color: theme.inkSecondary }}
                      >
                        {circle.description}
                      </p>

                      <div className="flex items-center gap-2 pt-0.5">
                        <Avatar src={circle.hostAvatar} name={circle.hostName} size={24} />
                        <span
                          className="font-medium truncate"
                          style={{ color: theme.inkPrimary, fontSize: `${scaled(12.5)}px` }}
                        >
                          Hosted by {circle.hostName}
                        </span>
                      </div>

                      <div
                        className="flex flex-wrap items-center gap-1.5"
                        style={{ color: theme.inkSecondary, fontSize: `${scaled(12)}px` }}
                      >
                        <span className="inline-flex items-center gap-1">
                          <Clock size={12} aria-hidden="true" />
                          {formatSessionDate(circle.scheduledAt)}
                        </span>
                        {circle.accessibilityTags[0] && (
                          <span
                            className="px-2 py-0.5 rounded-full font-medium"
                            style={{ backgroundColor: theme.bgSubtle, color: theme.inkPrimary }}
                          >
                            {circle.accessibilityTags[0]}
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={
                        !isHost && (rsvpBusyId === circle.id || (!circle.isJoined && seatsLeft === 0))
                      }
                      onClick={() => void handleToggleCircle(circle)}
                      className="sb-pressable w-full min-h-[44px] px-3 rounded-full font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                      style={{
                        backgroundColor: isHost
                          ? theme.brandAccentSoft
                          : circle.isJoined
                            ? theme.statusSuccessBg
                            : theme.brandPrimary,
                        color: isHost
                          ? theme.brandAccentInk
                          : circle.isJoined
                            ? theme.statusSuccess
                            : theme.brandPrimaryInk,
                        border: circle.isJoined ? `1px solid ${theme.statusSuccess}` : 'none',
                        fontSize: `${scaled(13)}px`,
                      }}
                    >
                      {isHost ? (
                        <span>Hosting · Manage Circle</span>
                      ) : circle.isJoined ? (
                        <>
                          <Check size={15} aria-hidden="true" />
                          <span>Going · Tap to leave</span>
                        </>
                      ) : seatsLeft === 0 ? (
                        <span>Circle Full</span>
                      ) : (
                        <span>Join Circle ({seatsLeft} spots left)</span>
                      )}
                    </button>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* Compact Community Requests Strip */}
        {/* Same row style as the Circles entry: one pattern for "go to another section" */}
        <button
          type="button"
          onClick={onOpenCommunityRequests}
          className="sb-card sb-pressable w-full p-4 flex items-center gap-3 text-left cursor-pointer"
        >
          <span
            className="w-11 h-11 rounded-full flex items-center justify-center shrink-0"
            style={{
              backgroundColor: theme.brandPrimarySoft,
              color: theme.brandPrimary,
              border: isHC ? `2px solid ${theme.borderHairline}` : 'none',
            }}
            aria-hidden="true"
          >
            <HandHeart size={20} />
          </span>
          <span className="flex-1 min-w-0">
            <span className="block font-semibold" style={{ fontSize: `${scaled(16)}px` }}>
              Wanted
            </span>
            <span className="block" style={{ fontSize: `${scaled(14)}px`, color: theme.inkSecondary }}>
              What neighbours want to learn
            </span>
          </span>
          <ChevronRight size={20} aria-hidden="true" style={{ color: theme.inkSecondary }} />
        </button>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4" aria-busy="true">
            {[1, 2, 3, 4].map((i) => (
              <SkillCardSkeleton key={i} />
            ))}
          </div>
        ) : rankedSkills.length === 0 && offlineError ? (
          <EmptyState icon={WifiOff}
            title="Couldn't load skills"
            description="Check your connection, then try again."
            actionLabel="Try again"
            onAction={() => void loadSkills()}
          />
        ) : rankedSkills.length === 0 ? (
          <EmptyState icon={SearchX}
            title={activeFilterCount > 0 || filters.search || filters.category !== 'All' ? 'No skills match these filters' : 'No skills yet'}
            description="Try clearing a filter, or post what you want to learn so neighbours who teach it can reach out."
            actionLabel="Post what you want to learn"
            onAction={onOpenCommunityRequests}
          />
        ) : (
          (() => {
            const heroShown =
              !loading &&
              Boolean(featuredEntry) &&
              filters.category === 'All' &&
              activeFilterCount === 0 &&
              !filters.search;
            const feedEntries =
              heroShown && rankedSkills.length > 1 ? rankedSkills.slice(1) : rankedSkills;
            return (
              <section aria-label="Skill listings">
                <div className="flex items-center justify-between mb-3">
                  <AppText variant="sectionHeader" as="h2">
                    {filters.category === 'All'
                      ? heroShown && rankedSkills.length > 1
                        ? 'More Skills for You'
                        : 'Recommended for You'
                      : filters.category}
                  </AppText>
                  <AppText variant="caption" muted>
                    {feedEntries.length} {feedEntries.length === 1 ? 'skill' : 'skills'}
                  </AppText>
                </div>
                <div className={`grid grid-cols-1 ${isHC ? '' : 'md:grid-cols-2'} gap-4`}>
                  {feedEntries.map(({ skill, match }) => (
                    <SkillCard key={skill.id} skill={skill} match={match} onSelect={onSelectSkill} />
                  ))}
                </div>
              </section>
            );
          })()
        )}
      </main>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Screen 4: Inclusive Filter Modal                                           */
/* -------------------------------------------------------------------------- */
export function ExploreFilterModal({
  filters,
  onApply,
  onClose,
}: {
  filters: ExploreFiltersState;
  onApply: (next: ExploreFiltersState) => void;
  onClose: () => void;
}) {
  const { theme, scaled, settings } = useAccessibility();
  const { user } = useAuth();
  const [draft, setDraft] = useState<ExploreFiltersState>(filters);
  const [matchCount, setMatchCount] = useState<number | null>(null);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        const data = await skillsApi.list({
          search: draft.search || undefined,
          category: draft.category === 'All' ? undefined : draft.category,
          mode: draft.mode || undefined,
          level: draft.level || undefined,
          language: draft.language || undefined,
          accessibilityTag: draft.accessibilityTag || undefined,
        });
        if (active) setMatchCount(data.filter((sk) => sk.mentorId !== user?.id).length);
      } catch {
        if (active) setMatchCount(null);
      }
    }, 200);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [draft, user?.id]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  // No "Any" chips: nothing selected means any; tap a selected chip again to clear it
  const modes: { value: SessionMode; label: string }[] = [
    { value: 'ONLINE', label: 'Online' },
    { value: 'IN_PERSON', label: 'In person' },
    { value: 'BOTH', label: 'Online or in person' },
  ];

  const levels: { value: SkillLevel; label: string }[] = [
    { value: 'BEGINNER', label: 'Beginner' },
    { value: 'INTERMEDIATE', label: 'Intermediate' },
    { value: 'ADVANCED', label: 'Advanced' },
  ];

  const [expanded, setExpanded] = React.useState<Record<string, boolean>>({});

  const chipGroup = <T extends string>(
    key: string,
    title: string,
    options: { value: T; label: string }[],
    value: T | '',
    onPick: (next: T | '') => void,
    collapseAfter = 0,
  ) => {
    const isOpen = expanded[key] || collapseAfter === 0 || options.length <= collapseAfter;
    // Keep a selection visible even when the group is collapsed
    const shown = isOpen
      ? options
      : options.filter((o, i) => i < collapseAfter || o.value === value);
    return (
      <div className="flex flex-col gap-2" role="group" aria-label={title}>
        <AppText variant="cardTitle" as="h3">
          {title}
        </AppText>
        <div className="flex flex-wrap gap-2">
          {shown.map((o) => {
            const selected = value === o.value;
            return (
              <button
                key={o.value}
                type="button"
                aria-pressed={selected}
                onClick={() => onPick(selected ? '' : o.value)}
                className="inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-full font-semibold cursor-pointer"
                style={{
                  backgroundColor: selected ? theme.brandPrimary : theme.bgSurface,
                  color: selected ? theme.brandPrimaryInk : theme.inkPrimary,
                  border: `${theme.borderWidth}px solid ${selected ? theme.brandPrimary : theme.borderHairline}`,
                  fontSize: `${scaled(13)}px`,
                }}
              >
                {selected && <Check size={14} aria-hidden="true" />}
                <span>{o.label}</span>
              </button>
            );
          })}
          {!isOpen && (
            <button
              type="button"
              onClick={() => setExpanded((prev) => ({ ...prev, [key]: true }))}
              className="min-h-[44px] px-3 font-semibold cursor-pointer"
              style={{ color: theme.brandPrimary, fontSize: `${scaled(13)}px` }}
            >
              More…
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <motion.div
      initial={settings.reduceMotion ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={settings.reduceMotion ? undefined : { opacity: 0 }}
      transition={{ duration: 0.18 }}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-[2px] p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="filter-modal-title"
    >
      <motion.div
        initial={settings.reduceMotion ? false : { y: '100%' }}
        animate={{ y: 0 }}
        exit={settings.reduceMotion ? undefined : { y: '100%' }}
        transition={settings.reduceMotion ? { duration: 0 } : { type: 'spring', damping: 32, stiffness: 360 }}
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-lg max-h-[90vh] flex flex-col rounded-t-3xl sm:rounded-3xl overflow-hidden pb-safe"
        style={{
          backgroundColor: theme.bgCanvas,
          border: `${theme.borderWidth}px solid ${theme.borderHairline}`,
          boxShadow: 'var(--sb-shadow-float)',
        }}
      >
        {/* Native iOS-style drag handle pill */}
        <div className="pt-2.5 pb-1 flex justify-center sm:hidden" aria-hidden="true">
          <span
            className="w-10 h-1.5 rounded-full"
            style={{ backgroundColor: theme.borderHairline }}
          />
        </div>
        <div
          className="px-5 py-3 flex items-center justify-between"
          style={{ borderBottom: `${theme.borderWidth}px solid ${theme.borderHairline}` }}
        >
          <AppText id="filter-modal-title" variant="sectionHeader" as="h2">
            Filters
          </AppText>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close filters"
            className="min-w-[48px] min-h-[48px] flex items-center justify-center rounded-lg cursor-pointer"
            style={{ color: theme.inkPrimary }}
          >
            <X size={22} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 flex flex-col gap-5">
          {chipGroup('mode', 'Format', modes, draft.mode, (v) => setDraft({ ...draft, mode: v }))}
          {chipGroup('level', 'Level', levels, draft.level, (v) => setDraft({ ...draft, level: v }))}
          {chipGroup(
            'language',
            'Language',
            LANGUAGES.map((l) => ({ value: l, label: l })),
            draft.language,
            (v) => setDraft({ ...draft, language: v }),
            3,
          )}
          {chipGroup(
            'support',
            'Accessibility and communication',
            ACCESSIBILITY_OPTIONS.map((t) => ({ value: t, label: t })),
            draft.accessibilityTag,
            (v) => setDraft({ ...draft, accessibilityTag: v }),
            3,
          )}
        </div>

        <div
          className="px-5 py-4 flex items-center gap-3"
          style={{
            backgroundColor: theme.bgSurface,
            borderTop: `${theme.borderWidth}px solid ${theme.borderHairline}`,
          }}
        >
          <AppButton
            variant="secondary"
            onClick={() =>
              setDraft({
                ...draft,
                mode: '',
                level: '',
                language: '',
                accessibilityTag: '',
              })
            }
          >
            Reset
          </AppButton>
          <AppButton
            fullWidth
            disabled={matchCount === 0}
            onClick={() => {
              onApply(draft);
              onClose();
            }}
          >
            {matchCount === null ? 'Show results' : matchCount === 0 ? 'No matching skills' : `Show ${matchCount} skill${matchCount === 1 ? '' : 's'}`}
          </AppButton>
        </div>
      </motion.div>
    </motion.div>
  );
}

/* -------------------------------------------------------------------------- */
/* Screen 8: Active Search & Results                                          */
/* -------------------------------------------------------------------------- */
export function ActiveSearchScreen({
  initialQuery,
  onBack,
  onSelectSkill,
  onOpenCommunityRequests,
}: {
  initialQuery: string;
  onBack: () => void;
  onSelectSkill: (skill: SkillListing) => void;
  onOpenCommunityRequests: () => void;
}) {
  const { theme, scaled } = useAccessibility();
  const [query, setQuery] = useState(initialQuery);
  const [results, setResults] = useState<SkillListing[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState(false);
  const { user } = useAuth();

  // Labelled suggestion groups instead of one mixed row
  const suggestionGroups = [
    ...(user?.learnSkills?.length ? [{ title: 'Your learning goals', items: user.learnSkills.slice(0, 4) }] : []),
    {
      title: 'Popular skills',
      items: ['Python', 'Figma', 'Guitar', 'Photography', 'Cooking'].filter(
        (p) => !(user?.learnSkills ?? []).some((g) => g.toLowerCase().includes(p.toLowerCase()) || p.toLowerCase().includes(g.toLowerCase())),
      ),
    },
    { title: 'Languages', items: ['Urdu', 'Arabic', 'English'] },
    { title: 'Accessibility', items: ['Captioned Video', 'Text-Chat Friendly'] },
  ];
  const hasQuery = query.trim().length > 0;

  // Recent searches stay on this device. A query counts once you press Return or open a result,
  // so half-typed text never lands here.
  const [recent, setRecent] = useState<string[]>(readRecentSearches);
  const rememberQuery = (raw: string) => {
    const q = raw.trim();
    if (!q) return;
    setRecent((prev) => {
      const next = [q, ...prev.filter((r) => r.toLowerCase() !== q.toLowerCase())].slice(0, RECENT_SEARCH_LIMIT);
      writeRecentSearches(next);
      return next;
    });
  };
  const clearRecent = () => {
    setRecent([]);
    writeRecentSearches([]);
  };

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const data = await skillsApi.list({ search: query.trim() || undefined });
        if (active) {
          setResults(data.filter((s) => s.mentorId !== user?.id));
          setSearchError(false);
        }
      } catch {
        if (active) {
          setResults([]);
          setSearchError(true);
        }
      } finally {
        if (active) setLoading(false);
      }
    }, 180);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query]);

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: theme.bgCanvas }}>
      <TopBar title="Search Skills" onBack={onBack} />
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-4 flex flex-col gap-4">
        <SearchField
          value={query}
          onChange={setQuery}
          autoFocus
          placeholder="Skills, mentors or languages"
          ariaLabel="Search skills, mentors, or accessibility options"
          onSubmit={rememberQuery}
        />

        {!hasQuery && recent.length > 0 && (
          <section className="flex flex-col gap-1.5" aria-labelledby="recent-searches-title">
            <ListSectionHeader
              id="recent-searches-title"
              trailing={
                <NavTextButton onClick={clearRecent} ariaLabel="Clear recent searches">
                  Clear
                </NavTextButton>
              }
            >
              Recent
            </ListSectionHeader>
            <ul className="sb-card overflow-hidden">
              {recent.map((r, i) => (
                <li key={r} style={{ borderTop: i ? `${theme.borderWidth}px solid ${theme.borderHairline}` : undefined }}>
                  <button
                    type="button"
                    onClick={() => setQuery(r)}
                    className="sb-pressable w-full min-h-[48px] px-4 flex items-center gap-3 text-left cursor-pointer"
                    style={{ fontSize: `${scaled(17)}px`, color: theme.inkPrimary }}
                  >
                    <Clock size={18} className="shrink-0" style={{ color: theme.inkSecondary }} aria-hidden="true" />
                    <span className="flex-1 min-w-0 truncate">{r}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {!hasQuery && (
          <div className="flex flex-col gap-4">
            {suggestionGroups.map((group) => (
              <section key={group.title} className="flex flex-col gap-2" aria-label={group.title}>
                <h2 className="px-1 font-semibold uppercase" style={{ fontSize: `${scaled(13)}px`, color: theme.inkSecondary, letterSpacing: '0.02em' }}>
                  {group.title}
                </h2>
                <div className="flex flex-wrap gap-2">
                  {group.items.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => setQuery(chip)}
                      className="min-h-[40px] px-3.5 rounded-full font-medium cursor-pointer"
                      style={{
                        backgroundColor: theme.bgSurface,
                        color: theme.inkPrimary,
                        border: `${theme.borderWidth}px solid ${theme.borderHairline}`,
                        fontSize: `${scaled(14)}px`,
                      }}
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}

        {!hasQuery ? null : loading ? (
          <AppText variant="body" muted>
            Searching community listings…
          </AppText>
        ) : results.length === 0 && searchError ? (
          <EmptyState icon={WifiOff}
            title="Couldn't search right now"
            description="Check your connection and try again."
          />
        ) : results.length === 0 ? (
          <EmptyState icon={SearchX}
            title={`No results for "${query}"`}
            description="Can't find what you're hoping to learn? Post a request so community mentors can reach out."
            actionLabel="Request this skill"
            onAction={onOpenCommunityRequests}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {results.map((skill) => (
              <SkillCard
                key={skill.id}
                skill={skill}
                onSelect={(s) => {
                  rememberQuery(query);
                  onSelectSkill(s);
                }}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

const RECENT_SEARCH_KEY = 'skillbridge_recent_searches_v1';
const RECENT_SEARCH_LIMIT = 6;

function readRecentSearches(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(RECENT_SEARCH_KEY) ?? '[]');
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string').slice(0, RECENT_SEARCH_LIMIT)
      : [];
  } catch {
    return [];
  }
}

function writeRecentSearches(list: string[]) {
  try {
    if (list.length) localStorage.setItem(RECENT_SEARCH_KEY, JSON.stringify(list));
    else localStorage.removeItem(RECENT_SEARCH_KEY);
  } catch {
    // Private mode or full storage: recents just won't persist
  }
}

/* -------------------------------------------------------------------------- */
/* Screen 5: Skill Detail                                                    */
/* -------------------------------------------------------------------------- */
export function SkillDetailScreen({
  skillId,
  onBack,
  onOpenMentor,
  onRequestSession,
}: {
  skillId: string;
  onBack: () => void;
  onOpenMentor: (mentorId: string) => void;
  onRequestSession: (skill: SkillListing, isSwap: boolean) => void;
}) {
  const { user } = useAuth();
  const { theme, scaled, settings } = useAccessibility();
  const { showToast } = useToast();
  const [skill, setSkill] = useState<SkillListing | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bookmarkBusy, setBookmarkBusy] = useState(false);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await skillsApi.getById(skillId);
      setSkill(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load skill details.');
    } finally {
      setLoading(false);
    }
  }, [skillId]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const handleBookmark = async () => {
    if (!skill || bookmarkBusy) return;
    if (!user) {
      showToast('Sign in to save skills to your bookmarks', 'info');
      return;
    }
    setBookmarkBusy(true);
    try {
      const res = await skillsApi.toggleBookmark(skill.id);
      setSkill({ ...skill, isBookmarked: res.bookmarked });
      showToast(res.bookmarked ? 'Saved to your bookmarks' : 'Removed from saved skills', 'info');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to update bookmark.', 'error');
    } finally {
      setBookmarkBusy(false);
    }
  };

  const handleShareSkill = async () => {
    if (!skill) return;
    const shareUrl =
      typeof window !== 'undefined'
        ? `${window.location.origin}/?skill=${encodeURIComponent(skill.id)}`
        : undefined;
    const outcome = await shareNative({
      title: `${skill.title} on SkillBridge`,
      text: `Learn "${skill.title}" with ${skill.mentorName} (${skill.durationMins} min · ${formatModeLabel(skill.mode)}) on SkillBridge!`,
      url: shareUrl,
    });
    if (outcome === 'copied') {
      showToast('Skill link copied to clipboard', 'info');
    }
  };

  const isOwnListing = skill && user && skill.mentorId === user.id;
  const showFullBleedHero = Boolean(skill?.coverImage) && !loading;
  const match = skill ? computeSkillMatch(skill, user, settings.defaultCommPrefs) : null;
  const swapFirst = Boolean(match?.isMutualSwap);
  const [helpOpen, setHelpOpen] = useState(false);
  // Inline nav bar fades in once the hero photo has scrolled under it (App Store / Airbnb pattern)
  const { barRef: heroBarRef, sentinelRef: heroEndRef, collapsed: heroScrolledAway } = useScrollEdge(
    showFullBleedHero && skill ? skill.id : null,
  );

  const shareButton = (onPhoto: boolean) => (
    <button
      type="button"
      onClick={() => void handleShareSkill()}
      aria-label="Share this skill"
      className={`sb-pressable w-11 h-11 rounded-full flex items-center justify-center cursor-pointer ${onPhoto ? 'sb-photo-chip' : ''}`}
      style={onPhoto ? undefined : { color: theme.brandPrimary }}
    >
      <Share2 size={19} aria-hidden="true" />
    </button>
  );

  const bookmarkButton = (onPhoto: boolean) =>
    skill ? (
      <button
        type="button"
        onClick={() => void handleBookmark()}
        aria-label={skill.isBookmarked ? 'Remove from saved skills' : 'Save this skill'}
        aria-pressed={Boolean(skill.isBookmarked)}
        className={`sb-pressable w-11 h-11 rounded-full flex items-center justify-center cursor-pointer ${onPhoto ? 'sb-photo-chip' : ''}`}
        style={onPhoto ? undefined : { color: theme.brandPrimary }}
      >
        <Bookmark
          size={20}
          aria-hidden="true"
          fill={skill.isBookmarked ? (onPhoto ? '#FFFFFF' : theme.brandPrimary) : 'none'}
        />
      </button>
    ) : null;

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: theme.bgCanvas }}>
      {!showFullBleedHero && (
        <TopBar
          title="Skill"
          onBack={onBack}
          rightAction={
            skill && (
              <div className="flex items-center">
                {shareButton(false)}
                {bookmarkButton(false)}
              </div>
            )
          }
        />
      )}

      {showFullBleedHero && skill && (
        <>
          {/* Zero-height sticky host: the inline bar overlays the hero without taking layout space */}
          <div className="sticky top-0 z-30 h-0">
            <header
              ref={heroBarRef}
              data-collapsed={heroScrolledAway ? 'true' : 'false'}
              aria-hidden={!heroScrolledAway}
              className="sb-nav-separator absolute inset-x-0 top-0 pt-safe transition-opacity duration-200"
              style={{
                opacity: heroScrolledAway ? 1 : 0,
                pointerEvents: heroScrolledAway ? 'auto' : 'none',
                background: 'var(--sb-material)',
                backdropFilter: 'var(--sb-material-filter)',
                WebkitBackdropFilter: 'var(--sb-material-filter)',
              }}
            >
              <div className="h-11 px-4 grid items-center gap-2" style={{ gridTemplateColumns: '1fr auto 1fr' }}>
                <div className="flex items-center min-w-0">
                  <NavBackButton onBack={onBack} iconOnly />
                </div>
                <span
                  className="font-editorial font-semibold truncate text-center max-w-[52vw]"
                  style={{ fontSize: `${Math.min(scaled(17), 21)}px`, color: theme.inkPrimary }}
                >
                  {skill.title}
                </span>
                <div className="flex items-center justify-end">
                  {shareButton(false)}
                  {bookmarkButton(false)}
                </div>
              </div>
            </header>
          </div>

          <div className="relative w-full h-72 sm:h-80 overflow-hidden" style={{ backgroundColor: theme.bgSubtle }}>
            <img
              src={skill.coverImage}
              alt=""
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div
              className="absolute inset-x-0 top-0 h-28 pointer-events-none"
              style={{ background: 'linear-gradient(180deg, rgba(0,0,0,0.38) 0%, rgba(0,0,0,0) 100%)' }}
            />
            <div
              className="absolute top-0 inset-x-0 px-4 flex items-center justify-between max-w-3xl mx-auto"
              style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 8px)' }}
            >
              <button
                type="button"
                onClick={onBack}
                aria-label="Back"
                className="sb-pressable sb-photo-chip w-11 h-11 rounded-full flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft size={26} strokeWidth={2.3} aria-hidden="true" />
              </button>
              <div className="flex items-center gap-2">
                {shareButton(true)}
                {bookmarkButton(true)}
              </div>
            </div>
          </div>
          {/* Collapses the inline bar in once the hero bottom passes beneath it */}
          <div ref={heroEndRef} aria-hidden="true" className="h-px -mb-px" />
        </>
      )}

      {error && <OfflineBanner message={error} onRetry={loadDetail} retrying={loading} />}

      <main
        className={`flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 pb-28 flex flex-col gap-5 ${
          showFullBleedHero ? 'relative -mt-6 rounded-t-3xl pt-5' : 'py-5'
        }`}
        style={{ backgroundColor: theme.bgCanvas }}
      >
        {loading || !skill ? (
          <SkillCardSkeleton />
        ) : (
          <>
            <section className="flex flex-col gap-2 pt-1">
              <AppText variant="screenTitle" as="h2">
                {skill.title}
              </AppText>
              {/* The one place level, format, length and languages appear */}
              <ul
                className="flex flex-wrap items-center gap-x-4 gap-y-1.5"
                aria-label="Session facts"
                style={{ fontSize: `${scaled(15)}px`, color: theme.inkSecondary }}
              >
                <li className="inline-flex items-center gap-1.5">
                  <Award size={16} aria-hidden="true" />
                  {skill.category} · {formatLevelLabel(skill.level)}
                </li>
                <li className="inline-flex items-center gap-1.5">
                  {skill.mode === 'IN_PERSON' ? <MapPin size={16} aria-hidden="true" /> : <Video size={16} aria-hidden="true" />}
                  {formatModeLabel(skill.mode)}
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <Clock size={16} aria-hidden="true" />
                  {skill.durationMins} min
                </li>
                <li className="inline-flex items-center gap-1.5">
                  <Globe size={16} aria-hidden="true" />
                  {skill.languages.join(', ')}
                </li>
              </ul>
            </section>

            <button
              type="button"
              onClick={() => onOpenMentor(skill.mentorId)}
              className="sb-pressable w-full rounded-2xl px-4 py-3 flex items-center gap-3 text-left cursor-pointer"
              style={{
                backgroundColor: theme.bgSurface,
                border: settings.highContrast ? '2px solid #000000' : 'none',
              }}
              aria-label={`${skill.mentorName}, view profile`}
            >
              <Avatar src={skill.mentorAvatar} name={skill.mentorName} size={48} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="font-semibold truncate" style={{ fontSize: `${scaled(17)}px`, color: theme.inkPrimary }}>
                    {skill.mentorName}
                  </span>
                  {skill.mentorVerified && (
                    <ShieldCheck size={16} style={{ color: theme.brandPrimary }} aria-label="Verified mentor" />
                  )}
                </div>
                <div className="flex items-center gap-1" style={{ fontSize: `${scaled(13)}px`, color: theme.inkSecondary }}>
                  {skill.mentorRating > 0 && (
                    <Star size={13} fill="currentColor" aria-hidden="true" />
                  )}
                  <span>
                    {skill.mentorRating > 0 ? skill.mentorRating.toFixed(1) : 'New mentor'} · {skill.mentorSessionsCount} session{skill.mentorSessionsCount === 1 ? '' : 's'}
                  </span>
                </div>
              </div>
              <ChevronRight size={18} className="shrink-0" style={{ color: theme.inkSecondary }} aria-hidden="true" />
            </button>

            {!isOwnListing && (match?.isMutualSwap || (skill.mentorLearnSkills?.length ?? 0) > 0) && (
              <section className="rounded-2xl p-4 flex flex-col gap-4" style={{ backgroundColor: theme.bgSurface, border: settings.highContrast ? '2px solid #000000' : 'none' }} aria-labelledby="your-swap-title">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setHelpOpen(true)}
                    aria-label="How swaps work"
                    className="order-last w-9 h-9 -mr-1 rounded-full flex items-center justify-center cursor-pointer"
                    style={{ color: settings.highContrast ? '#000000' : theme.brandPrimary }}
                  >
                    <Info size={19} aria-hidden="true" />
                  </button>
                  <AppText variant="sectionHeader" as="h3" id="your-swap-title" className="flex-1">
                    {match?.isMutualSwap ? 'Your swap' : `${skill.mentorName.split(' ')[0]} wants to learn`}
                  </AppText>
                  {match?.isMutualSwap && (
                    <span
                      className="px-2.5 py-1 rounded-full font-semibold shrink-0"
                      style={{
                        backgroundColor: theme.brandAccentSoft,
                        color: theme.brandAccentInk,
                        fontSize: `${scaled(12)}px`,
                      }}
                    >
                      Mutual swap
                    </span>
                  )}
                </div>

                {match?.isMutualSwap ? (
                  <div className="grid items-start gap-2" style={{ gridTemplateColumns: '1fr auto 1fr' }}>
                    <div className="flex flex-col items-center text-center gap-1.5 min-w-0">
                      <Avatar src={user?.avatarUrl} name={user?.fullName ?? "You"} size={52} />
                      <span style={{ fontSize: `${scaled(13)}px`, color: theme.inkSecondary }}>You teach</span>
                      <span className="font-semibold leading-tight" style={{ fontSize: `${scaled(15)}px` }}>
                        {match.wantedByMentor}
                      </span>
                    </div>
                    <span
                      className="mt-3 w-10 h-10 rounded-full flex items-center justify-center"
                      style={{ backgroundColor: theme.brandAccentSoft, color: theme.brandAccent }}
                      aria-label="in exchange for"
                    >
                      <ArrowLeftRight size={20} aria-hidden="true" />
                    </span>
                    <div className="flex flex-col items-center text-center gap-1.5 min-w-0">
                      <Avatar src={skill.mentorAvatar} name={skill.mentorName} size={52} />
                      <span style={{ fontSize: `${scaled(13)}px`, color: theme.inkSecondary }}>
                        {skill.mentorName.split(' ')[0]} teaches
                      </span>
                      <span className="font-semibold leading-tight line-clamp-2" style={{ fontSize: `${scaled(15)}px` }}>
                        {skill.category}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {(skill.mentorLearnSkills ?? []).map((wanted) => (
                      <span
                        key={wanted}
                        className="px-3 py-1.5 rounded-full font-medium"
                        style={{ backgroundColor: theme.bgSubtle, color: theme.inkPrimary, fontSize: `${scaled(13)}px` }}
                      >
                        {wanted}
                      </span>
                    ))}
                  </div>
                )}

                {match && match.reasons.length > 0 && (
                  <ul className="flex flex-col gap-1.5" aria-label="Why this is a match">
                    {match.reasons.map((reason) => (
                      <li key={reason} className="flex items-start gap-2">
                        <Check size={16} style={{ color: theme.brandPrimary }} className="shrink-0 mt-0.5" aria-hidden="true" />
                        <span style={{ fontSize: `${scaled(14)}px` }}>{reason}</span>
                      </li>
                    ))}
                  </ul>
                )}

                <p style={{ fontSize: `${scaled(13)}px`, color: theme.inkSecondary }}>
                  {match?.isMutualSwap
                    ? 'Swaps are free: you each teach one session. Booking holds 1 Skill Credit; it moves when the session is done.'
                    : `Teach one of these to swap for free, or book: that holds 1 Skill Credit, which moves when the session is done.`}
                </p>
              </section>
            )}

            <section className="flex flex-col gap-2">
              <AppText variant="sectionHeader" as="h3">
                What you&rsquo;ll learn
              </AppText>
              <AppText variant="body">{skill.description}</AppText>
              {skill.highlights?.length > 0 ? (
                <ul className="flex flex-col gap-2">
                  {skill.highlights.slice(0, 3).map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check size={18} strokeWidth={2.5} style={{ color: theme.brandPrimary }} className="shrink-0 mt-0.5" aria-hidden="true" />
                      <AppText variant="body">{item}</AppText>
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>

            <section className="flex flex-col gap-2">
              <AppText variant="sectionHeader" as="h3">
                Good to know
              </AppText>
              <dl
                className="rounded-2xl overflow-hidden"
                style={{ backgroundColor: theme.bgSurface, border: settings.highContrast ? '2px solid #000000' : 'none' }}
              >
                {[
                  { icon: Captions, label: 'Accessibility', value: skill.accessibilityTags.join(', ') || 'Ask the mentor' },
                  {
                    icon: Calendar,
                    label: 'Usually available',
                    value: `${skill.availabilityDays.join(', ')}${skill.availabilityTime.length ? ` · ${skill.availabilityTime.join(', ')}` : ''}`,
                  },
                ].map((row, i) => (
                  <div
                    key={row.label}
                    className="flex items-start gap-3 pl-4"
                  >
                    <row.icon size={19} style={{ color: theme.brandPrimary }} className="shrink-0 mt-3" aria-hidden="true" />
                    <div
                      className="flex-1 min-w-0 py-2.5 pr-4"
                      style={{
                        borderTop: i === 0 ? 'none' : `${settings.highContrast ? 2 : 0.5}px solid ${settings.highContrast ? '#000000' : theme.borderHairline}`,
                      }}
                    >
                      <dt style={{ fontSize: `${scaled(13)}px`, color: theme.inkSecondary }}>{row.label}</dt>
                      <dd style={{ fontSize: `${scaled(15)}px`, color: theme.inkPrimary }}>{row.value}</dd>
                    </div>
                  </div>
                ))}
              </dl>
            </section>

            {skill.reviews && skill.reviews.length > 0 && (
              <section className="flex flex-col gap-2">
                <AppText variant="sectionHeader" as="h3">
                  Reviews ({skill.reviews.length})
                </AppText>
                <ul
                  className="rounded-2xl overflow-hidden"
                  style={{ backgroundColor: theme.bgSurface, border: settings.highContrast ? '2px solid #000000' : 'none' }}
                >
                  {skill.reviews.map((rev, idx) => (
                    <li key={rev.id} className="pl-4">
                      <div
                        className="py-3 pr-4 flex flex-col gap-1"
                        style={{
                          borderTop: idx === 0 ? 'none' : `${settings.highContrast ? 2 : 0.5}px solid ${settings.highContrast ? '#000000' : theme.borderHairline}`,
                        }}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold" style={{ fontSize: `${scaled(15)}px`, color: theme.inkPrimary }}>
                            {rev.reviewerName}
                          </span>
                          <span
                            className="inline-flex items-center gap-1 tabular-nums"
                            style={{ fontSize: `${scaled(13)}px`, color: theme.inkSecondary }}
                            aria-label={`${rev.rating} out of 5`}
                          >
                            <Star size={13} fill="currentColor" aria-hidden="true" />
                            {rev.rating.toFixed(1)}
                          </span>
                        </div>
                        <AppText variant="body" muted>
                          {rev.comment}
                        </AppText>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </main>

      <HowSwapsWorkSheet open={helpOpen} onClose={() => setHelpOpen(false)} />

      {skill && !isOwnListing && (
        <div
          className="fixed bottom-0 left-0 right-0 z-30 pointer-events-none px-4"
          style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)' }}
        >
          {/* One primary that follows the match; the other way to learn is a quiet link under it */}
          <div
            className={`pointer-events-auto max-w-md mx-auto p-2 rounded-[28px] flex flex-col items-stretch gap-0.5 ${settings.highContrast ? '' : 'sb-liquid-glass'}`}
            style={settings.highContrast ? { backgroundColor: '#FFFFFF' } : undefined}
          >
            <AppButton fullWidth onClick={() => onRequestSession(skill, swapFirst)}>
              {swapFirst ? 'Propose swap' : 'Book · 1 credit'}
            </AppButton>
            <button
              type="button"
              onClick={() => onRequestSession(skill, !swapFirst)}
              className="min-h-[40px] px-3 font-semibold cursor-pointer"
              style={{ color: settings.highContrast ? '#0B4642' : theme.brandPrimary, fontSize: `${scaled(14)}px` }}
            >
              {swapFirst ? 'or book for 1 credit' : 'or propose a swap'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Screen 9: Public Mentor Profile                                            */
/* -------------------------------------------------------------------------- */
function MentorListingRow({ skill, onSelect }: { skill: SkillListing; onSelect: (skill: SkillListing) => void }) {
  const { theme, scaled, settings } = useAccessibility();
  const { user } = useAuth();
  const [imgError, setImgError] = useState(false);
  const match = computeSkillMatch(skill, user, settings.defaultCommPrefs);
  const isHC = settings.highContrast;
  const CatIcon = CATEGORY_ICONS[skill.category] ?? Sparkles;
  const showThumb = Boolean(skill.coverImage) && !imgError;
  return (
    <button
      type="button"
      onClick={() => onSelect(skill)}
      className="sb-pressable w-full px-4 py-3 flex items-center gap-3 text-left min-h-[72px] cursor-pointer"
    >
      <span
        className="w-14 h-14 rounded-xl overflow-hidden shrink-0 flex items-center justify-center"
        style={{
          backgroundColor: isHC ? '#FFFFFF' : theme.brandPrimarySoft,
          color: isHC ? '#000000' : theme.brandPrimary,
          border: isHC ? '2px solid #000000' : 'none',
        }}
        aria-hidden="true"
      >
        {showThumb ? (
          <img src={skill.coverImage} alt="" className="w-full h-full object-cover" onError={() => setImgError(true)} />
        ) : (
          <CatIcon size={24} />
        )}
      </span>
      <span className="flex-1 min-w-0 flex flex-col gap-0.5">
        <span className="font-semibold line-clamp-2" style={{ fontSize: `${scaled(16)}px`, color: theme.inkPrimary }}>
          {skill.title}
        </span>
        <span style={{ fontSize: `${scaled(13)}px`, color: theme.inkSecondary }}>
          {formatLevelLabel(skill.level)} · {skill.durationMins} min · {formatModeLabel(skill.mode)}
        </span>
        {match?.hint && (
          <span
            className="flex items-start gap-1 font-medium"
            style={{
              fontSize: `${scaled(13)}px`,
              color: match.isMutualSwap && !isHC ? theme.brandAccentInk : theme.inkSecondary,
            }}
          >
            {match.isMutualSwap && <ArrowLeftRight size={13} aria-hidden="true" className="shrink-0 mt-[0.2em]" />}
            <span>{match.hint}</span>
          </span>
        )}
      </span>
      <ChevronRight size={20} className="shrink-0" style={{ color: theme.inkSecondary }} aria-hidden="true" />
    </button>
  );
}

export function MentorProfileScreen({
  mentorId,
  onBack,
  onSelectSkill,
  onMessageMentor,
  onReportMentor,
}: {
  mentorId: string;
  onBack: () => void;
  onSelectSkill: (skill: SkillListing) => void;
  onMessageMentor: (mentorId: string, mentorName: string) => void;
  onReportMentor: (mentorId: string, mentorName: string) => void;
}) {
  const { user: currentUser } = useAuth();
  const { theme, scaled, settings } = useAccessibility();
  const [profile, setProfile] = useState<MentorPublicProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await usersApi.getPublicProfile(mentorId);
      setProfile(data);
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : 'Unable to load mentor profile.');
    } finally {
      setLoading(false);
    }
  }, [mentorId]);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const isOwnProfile = Boolean(currentUser && profile && currentUser.id === profile.user.id);

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: theme.bgCanvas }}>
      <TopBar
        title={profile?.user.fullName ?? 'Profile'}
        onBack={onBack}
        rightAction={
          profile && !isOwnProfile && (
            <button
              type="button"
              onClick={() => onReportMentor(profile.user.id, profile.user.fullName)}
              aria-label={`Report or block ${profile.user.fullName}`}
              className="min-w-[48px] min-h-[48px] flex items-center justify-center rounded-lg cursor-pointer"
              style={{ color: theme.inkSecondary }}
            >
              <Flag size={20} />
            </button>
          )
        }
      />

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-5 flex flex-col gap-5">
        {loading ? (
          <div className="sb-card p-6 h-64 animate-pulse" />
        ) : !profile ? (
          <OfflineBanner
            message={loadError ?? 'Mentor profile not found.'}
            onRetry={() => void loadProfile()}
          />
        ) : (
          <>
            <section className="sb-card p-5 flex flex-col gap-4">
              <div className="flex items-center gap-4">
                <Avatar src={profile.user.avatarUrl} name={profile.user.fullName} size={68} />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <AppText variant="screenTitle" as="h2">
                      {profile.user.fullName}
                    </AppText>
                    {profile.user.verified && (
                      <ShieldCheck size={20} style={{ color: theme.brandPrimary }} aria-label="Verified mentor" />
                    )}
                  </div>
                  <AppText variant="caption" muted>
                    {profile.user.city} · Speaks {profile.user.languages.join(', ')}
                  </AppText>
                </div>
              </div>

              <AppText variant="body">{profile.user.bio}</AppText>

              <div
                className="grid grid-cols-3 gap-2 pt-3 text-center"
                style={{ borderTop: `${theme.borderWidth}px solid ${theme.borderHairline}` }}
              >
                <div>
                  <div className="font-editorial font-semibold tabular-nums" style={{ fontSize: `${scaled(22)}px` }}>
                    {profile.user.stats.taughtCount}
                  </div>
                  <AppText variant="caption" muted>
                    Taught
                  </AppText>
                </div>
                <div>
                  <div className="font-editorial font-semibold tabular-nums" style={{ fontSize: `${scaled(22)}px` }}>
                    {profile.user.stats.learnedCount}
                  </div>
                  <AppText variant="caption" muted>
                    Learned
                  </AppText>
                </div>
                <div>
                  <div className="font-editorial font-semibold tabular-nums" style={{ fontSize: `${scaled(22)}px` }}>
                    {profile.user.stats.rating > 0 ? (
                      <span className="inline-flex items-center gap-1" aria-label={`${profile.user.stats.rating.toFixed(1)} stars`}>
                        <Star size={18} fill="currentColor" strokeWidth={0} aria-hidden="true" />
                        {profile.user.stats.rating.toFixed(1)}
                      </span>
                    ) : (
                      '–'
                    )}
                  </div>
                  <AppText variant="caption" muted>
                    {profile.user.stats.rating > 0 ? 'Rating' : 'No rating'}
                  </AppText>
                </div>
              </div>

              {(profile.user.learnSkills?.length ?? 0) > 0 && (
                <div className="flex flex-col gap-2">
                  <AppText variant="caption" muted>
                    {profile.user.fullName.split(' ')[0]} wants to learn
                  </AppText>
                  <ul className="flex flex-wrap gap-2">
                    {profile.user.learnSkills.map((wanted) => {
                      const youTeach = (currentUser?.teachSkills ?? []).some(
                        (t) => t.toLowerCase().includes(wanted.toLowerCase()) || wanted.toLowerCase().includes(t.toLowerCase()),
                      );
                      return (
                        <li
                          key={wanted}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-medium"
                          style={{
                            backgroundColor: settings.highContrast ? '#FFFFFF' : youTeach ? theme.brandAccentSoft : theme.bgSubtle,
                            color: settings.highContrast ? '#000000' : youTeach ? theme.brandAccentInk : theme.inkPrimary,
                            border: settings.highContrast ? '2px solid #000000' : 'none',
                            fontSize: `${scaled(13)}px`,
                          }}
                        >
                          {youTeach && <ArrowLeftRight size={13} aria-hidden="true" />}
                          <span>{wanted}</span>
                          {youTeach && <span className="sr-only">(you teach this)</span>}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
              {!isOwnProfile && (
                <AppButton
                  fullWidth
                  onClick={() => onMessageMentor(profile.user.id, profile.user.fullName)}
                >
                  <MessageSquare size={18} aria-hidden="true" />
                  <span>Message {profile.user.fullName.split(' ')[0]}</span>
                </AppButton>
              )}
            </section>

            {profile.badges.some((b) => b.earned) && (
              <section className="sb-card p-5 flex flex-col gap-3">
                <AppText variant="sectionHeader" as="h3">
                  Community Badges
                </AppText>
                <div className="flex flex-wrap gap-4">
                  {profile.badges
                    .filter((b) => b.earned)
                    .map((b) => (
                      <div key={b.id} className="w-[76px] flex flex-col items-center gap-1.5 text-center">
                        <span
                          className="w-12 h-12 rounded-full flex items-center justify-center"
                          style={
                            settings.highContrast
                              ? { backgroundColor: '#FFFFFF', color: '#000000', border: '2px solid #000000' }
                              : {
                                  background: 'linear-gradient(160deg, #17A89B 0%, #0A6C67 60%, #075551 100%)',
                                  color: '#FFFFFF',
                                  boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.35), 0 2px 6px rgba(7,85,81,0.25)',
                                }
                          }
                          aria-hidden="true"
                        >
                          <Award size={22} />
                        </span>
                        <span className="font-medium leading-tight" style={{ fontSize: `${scaled(12)}px` }}>
                          {b.title}
                        </span>
                      </div>
                    ))}
                </div>
              </section>
            )}

            <section className="flex flex-col gap-3">
              <AppText variant="sectionHeader" as="h3">
                Skills offered ({profile.listings.length})
              </AppText>
              {/* Compact rows: the whole page is about this mentor, so no repeated name or avatar */}
              <ul className="sb-card overflow-hidden">
                {profile.listings.map((skill, idx) => (
                  <li
                    key={skill.id}
                    style={{ borderTop: idx ? `${theme.borderWidth}px solid ${theme.borderHairline}` : undefined }}
                  >
                    <MentorListingRow skill={skill} onSelect={onSelectSkill} />
                  </li>
                ))}
              </ul>
            </section>

            {profile.reviews.length > 0 && (
              <section className="sb-card p-5 flex flex-col gap-3">
                <AppText variant="sectionHeader" as="h3">
                  Reviews ({profile.reviews.length})
                </AppText>
                {profile.reviews.map((rev, idx) => (
                  <div
                    key={rev.id}
                    className="pt-3 first:pt-0 flex flex-col gap-1"
                    style={{
                      borderTop:
                        idx > 0 ? `${theme.borderWidth}px solid ${theme.borderHairline}` : undefined,
                    }}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold" style={{ fontSize: `${scaled(14)}px` }}>
                        {rev.reviewerName}
                      </span>
                      <span className="font-semibold tabular-nums" style={{ color: theme.inkPrimary, fontSize: `${scaled(13)}px` }}>
                        <span className="inline-flex items-center gap-1" aria-label={`${rev.rating} out of 5`}>
                          <Star size={13} fill="currentColor" strokeWidth={0} aria-hidden="true" />
                          {rev.rating.toFixed(1)}
                        </span>
                      </span>
                    </div>
                    <AppText variant="body" muted>
                      {rev.comment}
                    </AppText>
                  </div>
                ))}
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Screen 27: Community Skill Requests                                        */
/* -------------------------------------------------------------------------- */
export function CommunityRequestsScreen({
  onBack,
  onOpenChat,
  onRequireAuth,
}: {
  onBack: () => void;
  onOpenChat: (otherUserId: string) => void;
  onRequireAuth: (reason: string) => void;
}) {
  const { user, isAuthenticated } = useAuth();
  const { theme, scaled } = useAccessibility();
  const confirm = useConfirm();
  const { showToast } = useToast();
  const [requests, setRequests] = useState<CommunityRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [showPostForm, setShowPostForm] = useState(false);
  const [wantedSkill, setWantedSkill] = useState('');
  const [category, setCategory] = useState('Languages');
  const [offeredSwapSkill, setOfferedSwapSkill] = useState('');
  const [mode, setMode] = useState<SessionMode>('ONLINE');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadRequests = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await requestsApi.list();
      setRequests(data);
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : 'Unable to load community requests.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRequests();
  }, [loadRequests]);

  const handlePostRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAuthenticated) {
      onRequireAuth('Sign in to post what you want to learn');
      return;
    }
    if (!wantedSkill.trim()) return;
    setSubmitting(true);
    try {
      await requestsApi.create({
        wantedSkill: wantedSkill.trim(),
        category,
        offeredSwapSkill: offeredSwapSkill.trim() || undefined,
        mode,
        languages: user?.languages ?? ['English'],
        accessibilityNeeds: user?.accessibility.defaultCommPrefs ?? [],
        notes: notes.trim() || undefined,
      });
      setWantedSkill('');
      setOfferedSwapSkill('');
      setNotes('');
      setShowPostForm(false);
      showToast('Posted to Wanted', 'success');
      await loadRequests();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to post request.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOfferToTeach = async (req: CommunityRequest) => {
    if (!isAuthenticated) {
      onRequireAuth('Sign in to offer to teach this skill');
      return;
    }
    try {
      await requestsApi.updateStatus(req.id, 'MATCHED');
      showToast(`Matched! Opening chat with ${req.requesterName.split(' ')[0]}…`, 'success');
      await loadRequests();
      if (req.requesterId !== user?.id) {
        onOpenChat(req.requesterId);
      }
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to match request.', 'error');
    }
  };

  const handleCloseRequest = async (req: CommunityRequest) => {
    const ok = await confirm({
      header: `Close your request for ${req.wantedSkill}?`,
      message: 'It stops showing to mentors. You can post a new one any time.',
      confirmLabel: 'Close request',
      destructive: true,
    });
    if (!ok) return;
    try {
      await requestsApi.updateStatus(req.id, 'CLOSED');
      showToast('Request closed', 'info');
      await loadRequests();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to close request.', 'error');
    }
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: theme.bgCanvas }}>
      <TopBar
        title="Wanted"
        onBack={onBack}
        rightAction={
          showPostForm ? (
            <NavTextButton onClick={() => setShowPostForm(false)}>Cancel</NavTextButton>
          ) : (
            <NavTextButton
              ariaLabel="Post what you want to learn"
              onClick={() => {
                if (!isAuthenticated) {
                  onRequireAuth('Sign in to post what you want to learn');
                  return;
                }
                setShowPostForm(true);
              }}
            >
              Ask to learn
            </NavTextButton>
          )
        }
      />

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-5 flex flex-col gap-5">
        {loadError && <OfflineBanner message={loadError} onRetry={() => void loadRequests()} />}
        {showPostForm && (
          <form onSubmit={handlePostRequest} className="sb-card p-5 flex flex-col gap-4">
            <AppText variant="sectionHeader" as="h2">
              Ask neighbours to teach you
            </AppText>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="req-wanted" className="font-semibold" style={{ fontSize: `${scaled(14)}px` }}>
                What do you want to learn?
              </label>
              <input
                id="req-wanted"
                required
                value={wantedSkill}
                onChange={(e) => setWantedSkill(e.target.value)}
                placeholder="e.g. Conversational Urdu for beginners"
                className="sb-input w-full px-4"
                style={{ fontSize: `${scaled(15)}px` }}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="req-cat" className="font-semibold" style={{ fontSize: `${scaled(14)}px` }}>
                  Category
                </label>
                <select
                  id="req-cat"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="sb-input w-full px-3"
                  style={{ fontSize: `${scaled(14)}px` }}
                >
                  {CATEGORIES.filter((c) => c !== 'All').map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="req-mode" className="font-semibold" style={{ fontSize: `${scaled(14)}px` }}>
                  Format
                </label>
                <select
                  id="req-mode"
                  value={mode}
                  onChange={(e) => setMode(e.target.value as SessionMode)}
                  className="sb-input w-full px-3"
                  style={{ fontSize: `${scaled(14)}px` }}
                >
                  <option value="ONLINE">Online</option>
                  <option value="IN_PERSON">In person</option>
                  <option value="BOTH">Online or in person</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="req-swap" className="font-semibold" style={{ fontSize: `${scaled(14)}px` }}>
                Skill you can teach in return (optional)
              </label>
              <input
                id="req-swap"
                value={offeredSwapSkill}
                onChange={(e) => setOfferedSwapSkill(e.target.value)}
                placeholder="e.g. Figma Portfolio Review"
                className="sb-input w-full px-4"
                style={{ fontSize: `${scaled(15)}px` }}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="req-notes" className="font-semibold" style={{ fontSize: `${scaled(14)}px` }}>
                Notes (optional)
              </label>
              <textarea
                id="req-notes"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Share your goals or preferred schedule…"
                className="sb-input w-full px-4 py-3"
                style={{ fontSize: `${scaled(14)}px` }}
              />
            </div>

            <AppButton type="submit" fullWidth disabled={submitting}>
              {submitting ? 'Posting…' : 'Post'}
            </AppButton>
          </form>
        )}

        {loading ? (
          <div className="sb-card p-6 h-40 animate-pulse" />
        ) : requests.length === 0 ? (
          <EmptyState icon={HandHeart}
            title="Nothing wanted yet"
            description="Be the first to ask the community for a skill you'd like to learn or swap."
            actionLabel="Post what you want to learn"
            onAction={() => {
              if (!isAuthenticated) {
                onRequireAuth('Sign in to post what you want to learn');
                return;
              }
              setShowPostForm(true);
            }}
          />
        ) : (
          (() => {
            const mine = requests.filter((r) => r.requesterId === user?.id);
            const others = requests.filter((r) => r.requesterId !== user?.id);
            const card = (req: CommunityRequest, isMine: boolean) => (
              <article key={req.id} className="sb-card p-5 flex flex-col justify-between gap-4">
                <div className="flex flex-col gap-2.5">
                  {isMine ? (
                    // Your own post: no need to show your name; manage it from the ⋯ button
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <AppText variant="sectionHeader" as="h3">
                          {req.wantedSkill}
                        </AppText>
                        <AppText variant="caption" muted>
                          Posted {formatRelativeTime(req.createdAt)} · {formatModeLabel(req.mode)}
                          {req.status !== 'OPEN' ? ` · ${req.status === 'MATCHED' ? 'Matched' : 'Closed'}` : ''}
                        </AppText>
                      </div>
                      {req.status === 'OPEN' && (
                        <NavIconButton onClick={() => void handleCloseRequest(req)} ariaLabel={`Options for your ${req.wantedSkill} post`}>
                          <MoreHorizontal size={22} aria-hidden="true" />
                        </NavIconButton>
                      )}
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Avatar src={req.requesterAvatar} name={req.requesterName} size={40} />
                          <div className="min-w-0">
                            <div className="font-semibold truncate" style={{ fontSize: `${scaled(14)}px` }}>
                              {req.requesterName}
                            </div>
                            <AppText variant="caption" muted>
                              {formatRelativeTime(req.createdAt)} · {formatModeLabel(req.mode)}
                            </AppText>
                          </div>
                        </div>
                        {req.status !== 'OPEN' && (
                          <span
                            className="px-2.5 py-1 rounded-full sb-t-xs font-semibold shrink-0"
                            style={{
                              backgroundColor: req.status === 'MATCHED' ? theme.statusSuccessBg : theme.bgSubtle,
                              color: req.status === 'MATCHED' ? theme.statusSuccess : theme.inkSecondary,
                              border: theme.borderWidth > 1 ? `2px solid ${theme.borderHairline}` : 'none',
                            }}
                          >
                            {req.status === 'MATCHED' ? 'Matched' : 'Closed'}
                          </span>
                        )}
                      </div>
                      <AppText variant="sectionHeader" as="h3">
                        {req.wantedSkill}
                      </AppText>
                    </>
                  )}

                  {req.offeredSwapSkill && (
                    <AppText variant="caption" muted>
                      Can swap: <strong style={{ color: theme.inkPrimary }}>{req.offeredSwapSkill}</strong>
                    </AppText>
                  )}

                  {req.notes && <AppText variant="body" muted>{req.notes}</AppText>}
                </div>

                {req.status === 'OPEN' && !isMine && (
                  <AppButton variant="secondary" fullWidth onClick={() => handleOfferToTeach(req)}>
                    I can teach this
                  </AppButton>
                )}
              </article>
            );
            return (
              <div className="flex flex-col gap-5">
                {mine.length > 0 && (
                  <section className="flex flex-col gap-2" aria-labelledby="wanted-mine">
                    <ListSectionHeader id="wanted-mine">Yours</ListSectionHeader>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{mine.map((r) => card(r, true))}</div>
                  </section>
                )}
                {others.length > 0 && (
                  <section className="flex flex-col gap-2" aria-labelledby="wanted-others">
                    {mine.length > 0 && <ListSectionHeader id="wanted-others">From neighbours</ListSectionHeader>}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{others.map((r) => card(r, false))}</div>
                  </section>
                )}
              </div>
            );
          })()
        )}
      </main>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Screens 12 & 13: Offer a Skill (Step 1 of 2 & Step 2 of 2)                 */
/* -------------------------------------------------------------------------- */
const OUTCOME_EXAMPLES: Record<string, string[]> = {
  Design: ['Lay out a simple screen', 'Pick colours with enough contrast', 'Share a clickable prototype'],
  Coding: ['Write and run a first script', 'Fix a common beginner error', 'Finish a small project'],
  Music: ['Play three basic chords', 'Keep a steady rhythm', 'Play one short song'],
  Languages: ['Greet someone and introduce yourself', 'Order food politely', 'Read a short menu'],
  Cooking: ['Mix and knead a simple dough', 'Shape and bake one loaf', 'Store it so it stays fresh'],
  default: ['Finish one small piece on their own', 'Use one new technique', 'Know what to practise next'],
};

/** One choice-chip style for every pick on a form: solid teal with a check when selected. */
function ChoiceChips<T extends string | number>({
  label,
  options,
  selected,
  onToggle,
  multiple = false,
}: {
  label: string;
  options: { value: T; label: string; icon?: React.ComponentType<{ size?: number }> }[];
  selected: T[];
  onToggle: (value: T) => void;
  multiple?: boolean;
}) {
  const { theme, scaled, settings } = useAccessibility();
  const hc = settings.highContrast;
  return (
    <div className="flex flex-wrap gap-2" role={multiple ? 'group' : 'radiogroup'} aria-label={label}>
      {options.map((o) => {
        const on = selected.includes(o.value);
        const Icon = o.icon;
        return (
          <button
            key={String(o.value)}
            type="button"
            role={multiple ? 'checkbox' : 'radio'}
            aria-checked={on}
            onClick={() => onToggle(o.value)}
            className="sb-pressable min-h-[44px] px-3.5 rounded-full font-medium inline-flex items-center gap-1.5 cursor-pointer"
            style={{
              backgroundColor: on ? (hc ? '#000000' : theme.brandPrimary) : theme.bgSurface,
              color: on ? (hc ? '#FFFFFF' : theme.brandPrimaryInk) : theme.inkPrimary,
              border: `${theme.borderWidth}px solid ${on ? (hc ? '#000000' : theme.brandPrimary) : theme.borderHairline}`,
              fontSize: `${scaled(14)}px`,
            }}
          >
            {on ? <Check size={15} aria-hidden="true" /> : Icon ? <Icon size={15} /> : null}
            <span>{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function OfferSkillScreen({
  onBack,
  onCreated,
}: {
  onBack: () => void;
  onCreated: (created: SkillListing) => void;
}) {
  const { theme, scaled, settings } = useAccessibility();
  const { user } = useAuth();
  const hc = settings.highContrast;
  const [step, setStep] = useState<1 | 2>(1);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('');
  const [level, setLevel] = useState<SkillLevel>('BEGINNER');
  const [description, setDescription] = useState('');
  const [outcomes, setOutcomes] = useState<string[]>(['', '', '']);
  const [mode, setMode] = useState<SessionMode>('ONLINE');
  const [durationMins, setDurationMins] = useState(45);
  // Start from what is true about you; nothing is claimed on your behalf
  const [languages, setLanguages] = useState<string[]>(user?.languages?.length ? user.languages : ['English']);
  const [accessibilityTags, setAccessibilityTags] = useState<string[]>([]);
  const [availabilityDays, setAvailabilityDays] = useState<string[]>([]);
  const [availabilityTime, setAvailabilityTime] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const toggleIn = <V,>(setter: React.Dispatch<React.SetStateAction<V[]>>) => (value: V) =>
    setter((list) => (list.includes(value) ? list.filter((i) => i !== value) : [...list, value]));

  const handleNext = () => {
    setError(null);
    if (!title.trim() || !description.trim()) {
      setError('Add a title and a short description.');
      return;
    }
    if (!category) {
      setError('Choose a category so learners can find your skill.');
      return;
    }
    setStep(2);
    window.scrollTo({ top: 0 });
  };

  const handlePublish = async () => {
    setError(null);
    if (languages.length === 0) {
      setError('Choose at least one language you teach in.');
      return;
    }
    if (availabilityDays.length === 0 || availabilityTime.length === 0) {
      setError('Choose the days and times you are usually free.');
      return;
    }
    setSubmitting(true);
    try {
      const created = await skillsApi.create({
        title: title.trim(),
        category,
        level,
        description: description.trim(),
        mode,
        durationMins,
        languages,
        accessibilityTags,
        outcomes: outcomes.map((o) => o.trim()).filter(Boolean),
        availabilityDays,
        availabilityTime,
      });
      onCreated(created);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to publish listing.');
    } finally {
      setSubmitting(false);
    }
  };

  const fieldLabel = (text: string, htmlFor?: string, optional = false) => (
    <label htmlFor={htmlFor} className="font-semibold" style={{ fontSize: `${scaled(15)}px`, color: theme.inkPrimary }}>
      {text}
      {optional && <span style={{ color: theme.inkSecondary, fontWeight: 400 }}> (optional)</span>}
    </label>
  );
  const textInput = 'w-full px-4 py-3 rounded-xl outline-none resize-none';
  const inputStyle: React.CSSProperties = {
    fontSize: `${scaled(16)}px`,
    color: theme.inkPrimary,
    backgroundColor: 'var(--sb-control-fill)',
    border: hc ? '2px solid #000000' : 'none',
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: theme.bgCanvas }}>
      <TopBar title="Offer a Skill" onBack={step === 2 ? () => setStep(1) : onBack} />
      <main className="flex-1 w-full max-w-xl mx-auto px-4 sm:px-6 py-5 pb-44 flex flex-col gap-5">
        {step === 1 ? (
          <form
            id="offer-step-1"
            onSubmit={(e) => {
              e.preventDefault();
              handleNext();
            }}
            className="flex flex-col gap-5"
          >
            <section className="sb-card p-4 flex flex-col gap-2">
              {fieldLabel('Title', 'offer-title')}
              <input
                id="offer-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Watercolour for beginners"
                className={`${textInput} min-h-[48px] py-0`}
                style={inputStyle}
              />
            </section>

            <section className="sb-card p-4 flex flex-col gap-3">
              {fieldLabel('Category')}
              <ChoiceChips
                label="Category"
                options={CATEGORIES.filter((c) => c !== 'All').map((c) => ({ value: c, label: c, icon: CATEGORY_ICONS[c] }))}
                selected={category ? [category] : []}
                onToggle={setCategory}
              />
              <div className="pt-1">{fieldLabel('Level')}</div>
              <ChoiceChips
                label="Level"
                options={(['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'ALL_LEVELS'] as SkillLevel[]).map((l) => ({ value: l, label: formatLevelLabel(l) }))}
                selected={[level]}
                onToggle={setLevel}
              />
            </section>

            <section className="sb-card p-4 flex flex-col gap-2">
              {fieldLabel('About this session', 'offer-desc')}
              <textarea
                id="offer-desc"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="How you teach, and what a learner will practise"
                className={textInput}
                style={inputStyle}
              />
            </section>

            <fieldset className="sb-card p-4 flex flex-col gap-2">
              <legend className="sr-only">Learners will be able to</legend>
              {fieldLabel('Learners will be able to…', undefined, true)}
              {outcomes.map((value, i) => (
                <input
                  key={i}
                  value={value}
                  maxLength={80}
                  onChange={(e) => setOutcomes((prev) => prev.map((o, j) => (j === i ? e.target.value : o)))}
                  aria-label={`Outcome ${i + 1}`}
                  placeholder={(OUTCOME_EXAMPLES[category] ?? OUTCOME_EXAMPLES.default)[i]}
                  className={`${textInput} min-h-[48px] py-0`}
                  style={inputStyle}
                />
              ))}
            </fieldset>
          </form>
        ) : (
          <form
            id="offer-step-2"
            onSubmit={(e) => {
              e.preventDefault();
              void handlePublish();
            }}
            className="flex flex-col gap-5"
          >
            <section className="sb-card p-4 flex flex-col gap-3">
              {fieldLabel('Format')}
              <ChoiceChips
                label="Format"
                options={(['ONLINE', 'IN_PERSON', 'BOTH'] as SessionMode[]).map((m) => ({ value: m, label: formatModeLabel(m) }))}
                selected={[mode]}
                onToggle={setMode}
              />
              <div className="pt-1">{fieldLabel('Length')}</div>
              <ChoiceChips
                label="Length"
                options={[30, 45, 60, 90].map((n) => ({ value: n, label: `${n} min` }))}
                selected={[durationMins]}
                onToggle={setDurationMins}
              />
            </section>

            <section className="sb-card p-4 flex flex-col gap-3">
              {fieldLabel('Languages you teach in')}
              <ChoiceChips
                label="Languages you teach in"
                multiple
                options={LANGUAGES.map((l) => ({ value: l, label: l }))}
                selected={languages}
                onToggle={toggleIn(setLanguages)}
              />
            </section>

            <section className="sb-card p-4 flex flex-col gap-3">
              {fieldLabel('Accessibility support you offer', undefined, true)}
              <ChoiceChips
                label="Accessibility support you offer"
                multiple
                options={ACCESSIBILITY_OPTIONS.map((t) => ({ value: t, label: t }))}
                selected={accessibilityTags}
                onToggle={toggleIn(setAccessibilityTags)}
              />
            </section>

            <section className="sb-card p-4 flex flex-col gap-3">
              {fieldLabel('When you are usually free')}
              <ChoiceChips
                label="Days"
                multiple
                options={DAYS.map((d) => ({ value: d, label: d }))}
                selected={availabilityDays}
                onToggle={toggleIn(setAvailabilityDays)}
              />
              <ChoiceChips
                label="Times of day"
                multiple
                options={TIMES.map((t) => ({ value: t, label: t }))}
                selected={availabilityTime}
                onToggle={toggleIn(setAvailabilityTime)}
              />
              <p style={{ fontSize: `${scaled(13)}px`, color: theme.inkSecondary }}>
                Learners can only request these days and times.
              </p>
            </section>
          </form>
        )}
      </main>

      {/* Docked: the step and the next action stay in thumb reach; errors show right above */}
      <div
        className="fixed bottom-0 left-0 right-0 z-30 px-4 pointer-events-none"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)' }}
      >
        <div
          className={`pointer-events-auto max-w-xl mx-auto rounded-[28px] p-2 flex flex-col gap-1.5 ${hc ? '' : 'sb-liquid-glass'}`}
          style={hc ? { backgroundColor: '#FFFFFF', border: '2px solid #000000' } : undefined}
        >
          {error && (
            <p role="alert" className="px-3 pt-1 font-medium" style={{ color: theme.statusDanger, fontSize: `${scaled(14)}px` }}>
              {error}
            </p>
          )}
          <AppButton
            fullWidth
            size="lg"
            disabled={submitting}
            onClick={() => (step === 1 ? handleNext() : void handlePublish())}
          >
            <span>{step === 1 ? 'Next' : submitting ? 'Publishing…' : 'Publish listing'}</span>
            {step === 1 && <ArrowRight size={18} aria-hidden="true" />}
          </AppButton>
          <div className="flex items-center gap-2 px-3 pb-1" aria-label={`Step ${step} of 2`}>
            <span style={{ fontSize: `${scaled(13)}px`, color: theme.inkSecondary }}>
              Step {step} of 2 · {step === 1 ? 'What you teach' : 'When and how'}
            </span>
            <span className="flex-1 h-1 rounded-full overflow-hidden" style={{ backgroundColor: theme.borderHairline }} aria-hidden="true">
              <span className="block h-full" style={{ width: step === 1 ? '50%' : '100%', backgroundColor: theme.brandPrimary }} />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
