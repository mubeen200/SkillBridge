import React, { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  Award,
  Bell,
  Bookmark,
  Camera,
  Captions,
  Check,
  ChevronLeft,
  Clock,
  Code2,
  Flag,
  Globe,
  HandHeart,
  Languages,
  MapPin,
  MessageSquare,
  Music,
  Palette,
  Plus,
  Search,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Star,
  Users,
  Utensils,
  Video,
  X,
} from 'lucide-react';
import { requestsApi, skillsApi, usersApi, workshopsApi } from '../../api/endpoints';
import { ApiError } from '../../api/client';
import {
  AppButton,
  AppText,
  Avatar,
  EmptyState,
  NavBackButton,
  OfflineBanner,
  SkillBridgeLogo,
  SkillCardSkeleton,
  TopBar,
  useScrollEdge,
} from '../../components/Primitives';
import { SkillCard } from '../../components/SkillCard';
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
import { hapticLight, hapticSelection } from '../../utils/haptics';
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
  Coding: Code2,
  Languages: Languages,
  Music: Music,
  Cooking: Utensils,
  Crafts: Camera,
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

  // Top skill category strip: swipe to scroll, tap to select, press-and-hold (~230ms) to scrub visible options
  const catTrackRef = useRef<HTMLDivElement | null>(null);
  const catBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const catLastHapticRef = useRef<string>(filters.category);
  const catLastPointerCommitRef = useRef<number>(0);
  const catHoldTimerRef = useRef<number | null>(null);
  const catScrubbingRef = useRef<boolean>(false);
  const catStartPosRef = useRef<{ x: number; y: number; scrollLeft: number; pointerId: number }>({
    x: 0,
    y: 0,
    scrollLeft: 0,
    pointerId: -1,
  });
  const [catDragging, setCatDragging] = useState(false);
  const [catHover, setCatHover] = useState<string | null>(null);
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

  // Prevent native iOS Safari horizontal scroll while hold-to-scrub mode is active
  useEffect(() => {
    const el = catTrackRef.current;
    if (!el) return;
    const handleTouchMove = (ev: TouchEvent) => {
      if (catScrubbingRef.current) {
        ev.preventDefault();
      }
    };
    el.addEventListener('touchmove', handleTouchMove, { passive: false });
    return () => {
      el.removeEventListener('touchmove', handleTouchMove);
      if (catHoldTimerRef.current !== null) {
        window.clearTimeout(catHoldTimerRef.current);
      }
    };
  }, []);

  const clearCatHoldTimer = () => {
    if (catHoldTimerRef.current !== null) {
      window.clearTimeout(catHoldTimerRef.current);
      catHoldTimerRef.current = null;
    }
  };

  // Resolve category under finger among currently visible options without scrolling the strip
  const resolveCategoryAtClientX = (clientX: number) => {
    const track = catTrackRef.current;
    if (!track) return { cat: filters.category, left: catIndicator.left, width: catIndicator.width };

    const trackRect = track.getBoundingClientRect();
    let closestCat = filters.category;
    let closestDist = Number.POSITIVE_INFINITY;
    let matchedBtn: HTMLButtonElement | null = null;

    for (const cat of CATEGORIES) {
      const btn = catBtnRefs.current[cat];
      if (!btn) continue;
      const rect = btn.getBoundingClientRect();
      // Only consider options currently visible inside the strip viewport
      if (rect.right <= trackRect.left + 4 || rect.left >= trackRect.right - 4) continue;
      const center = rect.left + rect.width / 2;
      const dist = Math.abs(clientX - center);
      if (dist < closestDist) {
        closestDist = dist;
        closestCat = cat;
        matchedBtn = btn;
      }
    }

    const width = matchedBtn?.offsetWidth ?? 36;
    const minLeft = track.scrollLeft;
    const maxLeft = Math.max(minLeft, track.scrollLeft + track.clientWidth - width);
    const relX = clientX - trackRect.left + track.scrollLeft;
    const left = Math.max(minLeft, Math.min(maxLeft, relX - width / 2));
    return { cat: closestCat, left, width };
  };

  const handleCatPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const track = catTrackRef.current;
    if (!track) return;

    clearCatHoldTimer();
    catScrubbingRef.current = false;
    catStartPosRef.current = {
      x: e.clientX,
      y: e.clientY,
      scrollLeft: track.scrollLeft,
      pointerId: e.pointerId,
    };

    const startClientX = e.clientX;
    const targetEl = e.currentTarget;
    const pointerId = e.pointerId;

    catHoldTimerRef.current = window.setTimeout(() => {
      catHoldTimerRef.current = null;
      catScrubbingRef.current = true;
      if (catTrackRef.current) {
        catTrackRef.current.scrollLeft = catStartPosRef.current.scrollLeft;
      }
      try {
        targetEl.setPointerCapture(pointerId);
      } catch {
        // Ignore WebKit synthetic pointer capture errors
      }
      const { cat, left, width } = resolveCategoryAtClientX(startClientX);
      setCatDragging(true);
      setCatHover(cat);
      setCatIndicator({ left, width });
      catLastHapticRef.current = cat;
      hapticSelection();
    }, 230);
  };

  const handleCatPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!catScrubbingRef.current) {
      // Cancel hold-to-scrub if user starts swiping to scroll the strip
      const dx = Math.abs(e.clientX - catStartPosRef.current.x);
      const dy = Math.abs(e.clientY - catStartPosRef.current.y);
      if (dx > 8 || dy > 8) {
        clearCatHoldTimer();
      }
      return;
    }

    if (catTrackRef.current) {
      catTrackRef.current.scrollLeft = catStartPosRef.current.scrollLeft;
    }
    const { cat, left, width } = resolveCategoryAtClientX(e.clientX);
    setCatHover(cat);
    setCatIndicator({ left, width });
    if (cat !== catLastHapticRef.current) {
      catLastHapticRef.current = cat;
      hapticSelection();
    }
  };

  const finishCatDrag = (e: React.PointerEvent<HTMLDivElement>, commit: boolean) => {
    clearCatHoldTimer();
    if (!catScrubbingRef.current) return;

    catScrubbingRef.current = false;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore WebKit pointer capture release errors
    }

    const { cat } = resolveCategoryAtClientX(e.clientX);
    setCatDragging(false);
    setCatHover(null);

    const targetCat = commit ? cat : filters.category;
    measureCategoryIndicator(targetCat);
    if (commit) {
      catLastPointerCommitRef.current = Date.now();
      hapticLight();
      if (targetCat !== filters.category) {
        onChangeFilters({ ...filters, category: targetCat });
      }
    }
  };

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

  const isHC = settings.highContrast;

  const rankedSkills = React.useMemo(() => {
    const withMatch = skills.map((s) => ({
      skill: s,
      match: computeSkillMatch(s, user, settings.defaultCommPrefs),
    }));
    if (!user) return withMatch;
    return withMatch.sort((a, b) => (b.match?.score ?? 0) - (a.match?.score ?? 0));
  }, [skills, user, settings.defaultCommPrefs]);

  const featuredEntry = rankedSkills[0];

  return (
    <div className="flex flex-col flex-1" style={{ backgroundColor: theme.bgCanvas }}>
      <header
        className="sb-header-glass sticky top-0 z-20 px-4 sm:px-6 pt-3 pb-0"
        style={{
          borderBottom: `${theme.borderWidth}px solid ${theme.borderHairline}`,
        }}
      >
        <div className="max-w-5xl mx-auto flex flex-col gap-3">
          {/* Compact Top Row: Brand Crest + Actions */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <SkillBridgeLogo size={30} />
              <div className="flex items-baseline gap-1.5 min-w-0">
                <h1
                  className="font-wordmark font-bold tracking-tight truncate"
                  style={{ fontSize: `${scaled(21)}px`, color: theme.inkPrimary }}
                >
                  Skill<span style={{ color: theme.brandPrimary }}>Bridge</span>
                </h1>
                {!user && (
                  <span
                    className="px-2 py-0.5 rounded-full text-[10px] font-semibold"
                    style={{ backgroundColor: theme.bgSubtle, color: theme.inkSecondary }}
                  >
                    Guest
                  </span>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onOpenOfferSkill}
                className="sb-pressable inline-flex items-center gap-1 min-h-[38px] px-3.5 rounded-full font-semibold cursor-pointer"
                style={{
                  backgroundColor: theme.brandPrimary,
                  color: theme.brandPrimaryInk,
                  border: isHC ? '2px solid #000000' : 'none',
                  fontSize: `${scaled(12.5)}px`,
                }}
              >
                <Plus size={15} aria-hidden="true" />
                <span>{user ? 'Offer' : 'Sign In'}</span>
              </button>

              <button
                type="button"
                onClick={onOpenNotifications}
                aria-label={`Notifications${unreadNotifications > 0 ? ` (${unreadNotifications} unread)` : ''}`}
                className={`sb-pressable relative w-10 h-10 rounded-full flex items-center justify-center cursor-pointer ${
                  isHC ? '' : 'sb-glass-pill'
                }`}
                style={{
                  backgroundColor: isHC ? theme.bgSurface : undefined,
                  color: theme.inkPrimary,
                  border: isHC ? `${theme.borderWidth}px solid ${theme.borderHairline}` : undefined,
                }}
              >
                <Bell size={18} aria-hidden="true" />
                {unreadNotifications > 0 && (
                  <span
                    className="absolute top-1 right-1 min-w-[16px] h-[16px] px-1 rounded-full flex items-center justify-center text-[10px] font-bold"
                    style={{ backgroundColor: theme.brandAccent, color: '#FFFFFF' }}
                  >
                    {unreadNotifications}
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Airbnb-Style Unified Floating Search Pill (Liquid Glass in Light/Dark, Solid in HC) */}
          <div
            className={`flex items-center gap-2 pl-4 pr-1.5 py-1.5 rounded-full min-w-0 ${
              isHC ? '' : 'sb-glass-pill'
            }`}
            style={{
              backgroundColor: isHC ? theme.bgSurface : undefined,
              border: isHC ? `${theme.borderWidth}px solid ${theme.borderHairline}` : undefined,
            }}
          >
            <button
              type="button"
              onClick={onOpenSearch}
              aria-label="Search skills, mentors, or topics"
              className="flex-1 min-w-0 flex items-center gap-2.5 text-left min-h-[38px] cursor-pointer"
            >
              <Search size={18} className="shrink-0" style={{ color: theme.inkPrimary }} aria-hidden="true" />
              <div className="min-w-0 flex flex-col">
                <span
                  className="font-semibold truncate leading-tight"
                  style={{ color: theme.inkPrimary, fontSize: `${scaled(13.5)}px` }}
                >
                  {filters.search || 'What do you want to learn?'}
                </span>
                <span
                  className="truncate leading-tight"
                  style={{ color: theme.inkSecondary, fontSize: `${scaled(11.5)}px` }}
                >
                  {user
                    ? `Matched for ${user.fullName.split(' ')[0]} · Any language · Online or local`
                    : 'Mentors · 1-on-1 Swaps · Captioned & multilingual'}
                </span>
              </div>
            </button>

            <button
              type="button"
              onClick={onOpenFilterModal}
              aria-label={`Filter skills${activeFilterCount ? ` (${activeFilterCount} active)` : ''}`}
              className="sb-pressable relative w-10 h-10 rounded-full flex items-center justify-center shrink-0 cursor-pointer"
              style={{
                backgroundColor: activeFilterCount > 0 ? theme.brandPrimary : theme.bgSubtle,
                color: activeFilterCount > 0 ? theme.brandPrimaryInk : theme.inkPrimary,
                border: isHC ? '2px solid #000000' : 'none',
              }}
            >
              <SlidersHorizontal size={16} aria-hidden="true" />
              {activeFilterCount > 0 && (
                <span
                  className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full flex items-center justify-center text-[10px] font-bold"
                  style={{ backgroundColor: theme.brandAccent, color: '#FFFFFF' }}
                >
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>

          {/* Airbnb-Style Icon-Over-Label Underline Category Strip (Swipe to Scroll, Tap or Hold-and-Slide to Select) */}
          <div
            ref={catTrackRef}
            onPointerDown={handleCatPointerDown}
            onPointerMove={handleCatPointerMove}
            onPointerUp={(e) => finishCatDrag(e, true)}
            onPointerCancel={(e) => finishCatDrag(e, false)}
            onContextMenu={(e) => e.preventDefault()}
            className="relative flex items-center gap-5 overflow-x-auto no-scrollbar -mx-1 px-1 pt-0.5 select-none touch-pan-x cursor-pointer"
            style={{
              touchAction: catDragging ? 'none' : 'pan-x',
              userSelect: 'none',
              WebkitUserSelect: 'none',
              WebkitTouchCallout: 'none',
            }}
            role="tablist"
            aria-label="Skill categories"
          >
            {CATEGORIES.map((cat) => {
              const selected = (catHover ?? filters.category) === cat;
              const isScrubFocused = catDragging && catHover === cat;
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
                    if (Date.now() - catLastPointerCommitRef.current < 350) return;
                    hapticLight();
                    onChangeFilters({ ...filters, category: cat });
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      hapticLight();
                      onChangeFilters({ ...filters, category: cat });
                    }
                  }}
                  className="sb-pressable relative flex flex-col items-center justify-center gap-1 min-h-[44px] pb-2 pt-1 whitespace-nowrap cursor-pointer shrink-0 transition-transform duration-150"
                  style={{
                    color: selected ? theme.inkPrimary : theme.inkSecondary,
                    transform: isScrubFocused && !settings.reduceMotion ? 'scale(1.08)' : 'scale(1)',
                  }}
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
                  height: catDragging ? '3.5px' : '2.5px',
                  boxShadow:
                    catDragging && !isHC
                      ? `0 0 10px ${theme.brandPrimary}`
                      : 'none',
                }}
                animate={{
                  x: catIndicator.left,
                  width: catIndicator.width,
                }}
                transition={
                  catDragging
                    ? { type: 'spring', stiffness: 760, damping: 44, mass: 0.35 }
                    : settings.reduceMotion
                      ? { duration: 0 }
                      : { type: 'spring', stiffness: 460, damping: 32, mass: 0.65 }
                }
              />
            )}
          </div>
        </div>
      </header>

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
            {!isHC && featuredEntry.skill.coverImage && (
              <>
                <img
                  src={featuredEntry.skill.coverImage}
                  alt={featuredEntry.skill.title}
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
              className="relative z-10 h-full min-h-[236px] p-5 flex flex-col justify-between gap-4"
              style={{ color: isHC ? '#000000' : '#FFFFFF' }}
            >
              {/* Top Row: Frosted Match Pill */}
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold tracking-tight backdrop-blur-md"
                  style={{
                    backgroundColor: isHC ? '#000000' : 'rgba(228, 87, 69, 0.94)',
                    color: '#FFFFFF',
                  }}
                >
                  <Sparkles size={12} aria-hidden="true" />
                  {featuredEntry.match?.isMutualSwap
                    ? `${featuredEntry.match.score}% Mutual Swap`
                    : featuredEntry.match
                      ? `${featuredEntry.match.score}% Top Match`
                      : 'Editor Pick'}
                </span>
                {featuredEntry.match?.wantedByMentor && (
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                      isHC ? '' : 'sb-glass-photo-dark'
                    }`}
                    style={{
                      backgroundColor: isHC ? '#FFFFFF' : undefined,
                      color: isHC ? '#000000' : '#F8FAFC',
                      border: isHC ? '2px solid #000000' : undefined,
                    }}
                  >
                    Wants {featuredEntry.match.wantedByMentor}
                  </span>
                )}
              </div>

              {/* Bottom Row: Bold Title, Mentor & Glass Action Pill */}
              <div className="flex flex-col gap-3">
                <h2
                  className="font-editorial font-bold leading-tight text-balance"
                  style={{ fontSize: `${scaled(22)}px` }}
                >
                  {featuredEntry.skill.title}
                </h2>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Avatar src={featuredEntry.skill.mentorAvatar} name={featuredEntry.skill.mentorName} size={32} />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate leading-tight">
                        {featuredEntry.skill.mentorName}
                      </div>
                      <div className="text-xs opacity-80 truncate">
                        {featuredEntry.skill.durationMins}m · {formatModeLabel(featuredEntry.skill.mode)} · {featuredEntry.skill.languages.slice(0, 2).join(', ')}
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
                    <span>Explore</span>
                    <ArrowRight size={14} aria-hidden="true" />
                  </span>
                </div>
              </div>
            </div>
          </section>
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
        <button
          type="button"
          onClick={onOpenCommunityRequests}
          className="sb-card sb-card-interactive p-3.5 flex items-center justify-between gap-3 text-left cursor-pointer"
          style={{
            backgroundColor: isHC ? '#FFFFFF' : theme.brandPrimarySoft,
            border: `${theme.borderWidth}px solid ${isHC ? theme.borderHairline : 'rgba(10, 108, 103, 0.2)'}`,
          }}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: isHC ? theme.borderHairline : theme.brandPrimary,
                color: isHC ? '#FFFFFF' : theme.brandPrimaryInk,
              }}
            >
              <HandHeart size={19} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <AppText variant="cardTitle" as="h2" className="truncate">
                Community Skill Requests
              </AppText>
              <AppText variant="caption" muted className="truncate">
                See what neighbors want to learn &amp; offer to teach
              </AppText>
            </div>
          </div>
          <span
            className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
            style={{
              backgroundColor: theme.bgSurface,
              color: theme.brandPrimary,
              border: `${theme.borderWidth}px solid ${theme.borderHairline}`,
            }}
          >
            <ArrowRight size={16} aria-hidden="true" />
          </span>
        </button>

        {activeFilterCount > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <AppText variant="caption" muted>
              Active filters:
            </AppText>
            {filters.mode && (
              <span className="px-3 py-1 rounded-full font-semibold" style={{ backgroundColor: theme.brandPrimarySoft, color: theme.brandPrimary, fontSize: `${scaled(12)}px` }}>
                {formatModeLabel(filters.mode)}
              </span>
            )}
            {filters.level && (
              <span className="px-3 py-1 rounded-full font-semibold" style={{ backgroundColor: theme.brandPrimarySoft, color: theme.brandPrimary, fontSize: `${scaled(12)}px` }}>
                {formatLevelLabel(filters.level)}
              </span>
            )}
            {filters.language && (
              <span className="px-3 py-1 rounded-full font-semibold" style={{ backgroundColor: theme.brandPrimarySoft, color: theme.brandPrimary, fontSize: `${scaled(12)}px` }}>
                {filters.language}
              </span>
            )}
            {filters.accessibilityTag && (
              <span className="px-3 py-1 rounded-full font-semibold" style={{ backgroundColor: theme.brandPrimarySoft, color: theme.brandPrimary, fontSize: `${scaled(12)}px` }}>
                {filters.accessibilityTag}
              </span>
            )}
            <button
              type="button"
              onClick={() =>
                onChangeFilters({
                  search: '',
                  category: 'All',
                  mode: '',
                  level: '',
                  language: '',
                  accessibilityTag: '',
                })
              }
              className="min-h-[44px] px-2.5 underline font-semibold cursor-pointer"
              style={{ color: theme.brandAccentInk, fontSize: `${scaled(13)}px` }}
            >
              Reset all
            </button>
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4" aria-busy="true">
            {[1, 2, 3, 4].map((i) => (
              <SkillCardSkeleton key={i} />
            ))}
          </div>
        ) : skills.length === 0 ? (
          <EmptyState
            title="No skills match these filters"
            description="Try clearing a filter or post a Community Request so local mentors know what you'd like to learn."
            actionLabel="Post a Skill Request"
            onAction={onOpenCommunityRequests}
          />
        ) : (
          (() => {
            const heroShown =
              !loading &&
              Boolean(featuredEntry) &&
              filters.category === 'All' &&
              activeFilterCount === 0 &&
              !filters.search &&
              !isHC;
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
                      : `${filters.category} Skills`}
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
  const [draft, setDraft] = useState<ExploreFiltersState>(filters);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  const modes: { value: SessionMode | ''; label: string }[] = [
    { value: '', label: 'Any Mode' },
    { value: 'ONLINE', label: 'Online' },
    { value: 'IN_PERSON', label: 'In-Person' },
    { value: 'BOTH', label: 'Online & In-Person' },
  ];

  const levels: { value: SkillLevel | ''; label: string }[] = [
    { value: '', label: 'Any Level' },
    { value: 'BEGINNER', label: 'Beginner' },
    { value: 'INTERMEDIATE', label: 'Intermediate' },
    { value: 'ADVANCED', label: 'Advanced' },
    { value: 'ALL_LEVELS', label: 'All Levels' },
  ];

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
            Inclusive Filters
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
          <div className="flex flex-col gap-2">
            <AppText variant="cardTitle" as="h3">
              Session Mode
            </AppText>
            <div className="flex flex-wrap gap-2">
              {modes.map((m) => {
                const selected = draft.mode === m.value;
                return (
                  <button
                    key={m.label}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setDraft({ ...draft, mode: m.value })}
                    className="min-h-[44px] px-4 rounded-full font-semibold cursor-pointer"
                    style={{
                      backgroundColor: selected ? theme.brandPrimary : theme.bgSurface,
                      color: selected ? theme.brandPrimaryInk : theme.inkPrimary,
                      border: `${theme.borderWidth}px solid ${selected ? theme.brandPrimary : theme.borderHairline}`,
                      fontSize: `${scaled(13)}px`,
                    }}
                  >
                    {m.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <AppText variant="cardTitle" as="h3">
              Skill Level
            </AppText>
            <div className="flex flex-wrap gap-2">
              {levels.map((l) => {
                const selected = draft.level === l.value;
                return (
                  <button
                    key={l.label}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setDraft({ ...draft, level: l.value })}
                    className="min-h-[44px] px-4 rounded-full font-semibold cursor-pointer"
                    style={{
                      backgroundColor: selected ? theme.brandPrimary : theme.bgSurface,
                      color: selected ? theme.brandPrimaryInk : theme.inkPrimary,
                      border: `${theme.borderWidth}px solid ${selected ? theme.brandPrimary : theme.borderHairline}`,
                      fontSize: `${scaled(13)}px`,
                    }}
                  >
                    {l.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <AppText variant="cardTitle" as="h3">
              Spoken Language
            </AppText>
            <div className="flex flex-wrap gap-2">
              {['', ...LANGUAGES].map((lang) => {
                const selected = draft.language === lang;
                return (
                  <button
                    key={lang || 'any'}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setDraft({ ...draft, language: lang })}
                    className="min-h-[44px] px-4 rounded-full font-semibold cursor-pointer"
                    style={{
                      backgroundColor: selected ? theme.brandPrimary : theme.bgSurface,
                      color: selected ? theme.brandPrimaryInk : theme.inkPrimary,
                      border: `${theme.borderWidth}px solid ${selected ? theme.brandPrimary : theme.borderHairline}`,
                      fontSize: `${scaled(13)}px`,
                    }}
                  >
                    {lang || 'Any Language'}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <AppText variant="cardTitle" as="h3">
              Accessibility &amp; Communication Support
            </AppText>
            <div className="flex flex-wrap gap-2">
              {['', ...ACCESSIBILITY_OPTIONS].map((tag) => {
                const selected = draft.accessibilityTag === tag;
                return (
                  <button
                    key={tag || 'any-a11y'}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => setDraft({ ...draft, accessibilityTag: tag })}
                    className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-full font-semibold cursor-pointer"
                    style={{
                      backgroundColor: selected ? theme.brandPrimary : theme.bgSurface,
                      color: selected ? theme.brandPrimaryInk : theme.inkPrimary,
                      border: `${theme.borderWidth}px solid ${selected ? theme.brandPrimary : theme.borderHairline}`,
                      fontSize: `${scaled(13)}px`,
                    }}
                  >
                    {selected && <Check size={14} aria-hidden="true" />}
                    <span>{tag || 'Any Support'}</span>
                  </button>
                );
              })}
            </div>
          </div>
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
            onClick={() => {
              onApply(draft);
              onClose();
            }}
          >
            Show Matching Skills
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

  const quickChips = ['Figma', 'Arabic', 'Python', 'Guitar', 'Captioned Video', 'Urdu'];

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const data = await skillsApi.list({ search: query.trim() || undefined });
        if (active) setResults(data);
      } catch {
        if (active) setResults([]);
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
        <div className="relative">
          <Search
            size={18}
            className="absolute left-3.5 top-1/2 -translate-y-1/2"
            style={{ color: theme.inkSecondary }}
            aria-hidden="true"
          />
          <input
            type="search"
            autoFocus
            aria-label="Search skills, mentors, or accessibility options"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Python, Figma, Urdu, Guitar…"
            className="sb-input w-full pl-11 pr-12"
            style={{ fontSize: `${scaled(15)}px` }}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer"
              style={{ color: theme.inkSecondary }}
            >
              <X size={18} />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {quickChips.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() => setQuery(chip)}
              className="min-h-[40px] px-3.5 rounded-full font-medium cursor-pointer"
              style={{
                backgroundColor: theme.bgSurface,
                color: theme.inkPrimary,
                border: `${theme.borderWidth}px solid ${theme.borderHairline}`,
                fontSize: `${scaled(13)}px`,
              }}
            >
              {chip}
            </button>
          ))}
        </div>

        {loading ? (
          <AppText variant="body" muted>
            Searching community listings…
          </AppText>
        ) : results.length === 0 ? (
          <EmptyState
            title={`No results for "${query}"`}
            description="Can't find what you're hoping to learn? Post a request so community mentors can reach out."
            actionLabel="Request This Skill"
            onAction={onOpenCommunityRequests}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {results.map((skill) => (
              <SkillCard key={skill.id} skill={skill} onSelect={onSelectSkill} />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Screen 5: Skill Detail                                                     */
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
      text: `Learn "${skill.title}" with ${skill.mentorName} (${skill.durationMins}m · ${formatModeLabel(skill.mode)}) on SkillBridge!`,
      url: shareUrl,
    });
    if (outcome === 'copied') {
      showToast('Skill link copied to clipboard', 'info');
    }
  };

  const isOwnListing = skill && user && skill.mentorId === user.id;
  const showFullBleedHero = Boolean(skill?.coverImage) && !settings.highContrast && !loading;
  const match = skill ? computeSkillMatch(skill, user, settings.defaultCommPrefs) : null;
  const swapFirst = Boolean(match?.isMutualSwap);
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
            <section className="sb-card p-5 flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className="px-3 py-1 rounded-full font-semibold"
                  style={{
                    backgroundColor: theme.brandPrimarySoft,
                    color: theme.brandPrimary,
                    fontSize: `${scaled(12)}px`,
                  }}
                >
                  {skill.category}
                </span>
                <span
                  className="px-3 py-1 rounded-full font-semibold"
                  style={{
                    backgroundColor: theme.brandAccentSoft,
                    color: theme.brandAccentInk,
                    fontSize: `${scaled(12)}px`,
                  }}
                >
                  {formatLevelLabel(skill.level)}
                </span>
              </div>

              <AppText variant="screenTitle" as="h2">
                {skill.title}
              </AppText>

              <button
                type="button"
                onClick={() => onOpenMentor(skill.mentorId)}
                className="flex items-center justify-between gap-3 pt-3 mt-1 text-left cursor-pointer min-h-[56px]"
                style={{ borderTop: `${theme.borderWidth}px solid ${theme.borderHairline}` }}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar src={skill.mentorAvatar} name={skill.mentorName} size={48} />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-semibold truncate" style={{ fontSize: `${scaled(15)}px` }}>
                        {skill.mentorName}
                      </span>
                      {skill.mentorVerified && (
                        <ShieldCheck size={16} style={{ color: theme.brandPrimary }} aria-label="Verified mentor" />
                      )}
                    </div>
                    <div className="flex items-center gap-1" style={{ fontSize: `${scaled(13)}px`, color: theme.inkSecondary }}>
                      <Star size={14} fill={theme.brandAccent} color={theme.brandAccent} aria-hidden="true" />
                      <span>
                        {skill.mentorRating > 0 ? skill.mentorRating.toFixed(1) : 'New'} · {skill.mentorSessionsCount} session{skill.mentorSessionsCount === 1 ? '' : 's'} completed
                      </span>
                    </div>
                  </div>
                </div>
                <span className="font-semibold shrink-0" style={{ color: theme.brandPrimary, fontSize: `${scaled(13)}px` }}>
                  View Profile
                </span>
              </button>
            </section>

            {user && !isOwnListing && (match?.isMutualSwap || (skill.mentorLearnSkills?.length ?? 0) > 0) && (
              <section className="sb-card p-5 flex flex-col gap-4" aria-labelledby="your-swap-title">
                <div className="flex items-center justify-between gap-2">
                  <AppText variant="sectionHeader" as="h3" id="your-swap-title">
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
                      Mutual match
                    </span>
                  )}
                </div>

                {match?.isMutualSwap ? (
                  <div className="grid items-start gap-2" style={{ gridTemplateColumns: '1fr auto 1fr' }}>
                    <div className="flex flex-col items-center text-center gap-1.5 min-w-0">
                      <Avatar src={user.avatarUrl} name={user.fullName} size={52} />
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
                    ? 'Swaps are free: you each teach one session. Booking instead uses 1 Skill Credit once the session is completed.'
                    : `Teach one of these to swap for free, or book and use 1 Skill Credit once the session is completed.`}
                </p>
              </section>
            )}

            <section className="sb-card p-5 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="flex items-start gap-2.5">
                {skill.mode === 'IN_PERSON' ? (
                  <MapPin size={19} style={{ color: theme.brandPrimary }} className="shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <Video size={19} style={{ color: theme.brandPrimary }} className="shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <div>
                  <AppText variant="caption" muted>
                    Format
                  </AppText>
                  <AppText variant="cardTitle">{formatModeLabel(skill.mode)}</AppText>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Clock size={19} style={{ color: theme.brandPrimary }} className="shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <AppText variant="caption" muted>
                    Duration
                  </AppText>
                  <AppText variant="cardTitle">{skill.durationMins} mins</AppText>
                </div>
              </div>

              <div className="flex items-start gap-2.5">
                <Globe size={19} style={{ color: theme.brandPrimary }} className="shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <AppText variant="caption" muted>
                    Languages
                  </AppText>
                  <AppText variant="cardTitle">{skill.languages.join(', ')}</AppText>
                </div>
              </div>
            </section>

            <section className="sb-card p-5 flex flex-col gap-3">
              <AppText variant="sectionHeader" as="h3">
                What you will learn
              </AppText>
              <AppText variant="body">{skill.description}</AppText>
              {skill.highlights?.length > 0 && (
                <ul className="flex flex-col gap-2 mt-1">
                  {skill.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check size={17} style={{ color: theme.brandPrimary }} className="shrink-0 mt-1" aria-hidden="true" />
                      <AppText variant="body">{item}</AppText>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="sb-card p-5 flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <Captions size={20} style={{ color: theme.brandPrimary }} aria-hidden="true" />
                <AppText variant="sectionHeader" as="h3">
                  Accessibility &amp; Availability
                </AppText>
              </div>
              <div className="flex flex-wrap gap-2">
                {skill.accessibilityTags.map((tag) => (
                  <span
                    key={tag}
                    className="px-3 py-1.5 rounded-full font-medium"
                    style={{
                      backgroundColor: theme.brandPrimarySoft,
                      color: theme.brandPrimary,
                      fontSize: `${scaled(13)}px`,
                    }}
                  >
                    {tag}
                  </span>
                ))}
              </div>
              <AppText variant="caption" muted>
                Usually available: {skill.availabilityDays.join(', ')} ({skill.availabilityTime.join(' / ')})
              </AppText>
            </section>

            {skill.reviews && skill.reviews.length > 0 && (
              <section className="sb-card p-5 flex flex-col gap-4">
                <AppText variant="sectionHeader" as="h3">
                  Learner Reviews ({skill.reviews.length})
                </AppText>
                {skill.reviews.map((rev, idx) => (
                  <div
                    key={rev.id}
                    className="pt-3 first:pt-0 flex flex-col gap-1.5"
                    style={{
                      borderTop:
                        idx > 0 ? `${theme.borderWidth}px solid ${theme.borderHairline}` : undefined,
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold" style={{ fontSize: `${scaled(14)}px` }}>
                        {rev.reviewerName}
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold" style={{ fontSize: `${scaled(13)}px` }}>
                        <Star size={14} fill={theme.brandAccent} color={theme.brandAccent} aria-hidden="true" />
                        {rev.rating.toFixed(1)}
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

      {skill && !isOwnListing && (
        <div
          className="fixed bottom-0 left-0 right-0 z-30 pointer-events-none px-4"
          style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)' }}
        >
          <div
            className={`pointer-events-auto max-w-md mx-auto rounded-full p-2 grid grid-cols-2 gap-2 ${
              settings.highContrast ? '' : 'sb-liquid-glass'
            }`}
            style={
              settings.highContrast
                ? {
                    backgroundColor: '#FFFFFF',
                    border: '2px solid #000000',
                  }
                : undefined
            }
          >
            {swapFirst ? (
              <>
                <AppButton variant="secondary" fullWidth onClick={() => onRequestSession(skill, false)}>
                  Book · 1 credit
                </AppButton>
                <AppButton fullWidth onClick={() => onRequestSession(skill, true)}>
                  Propose swap
                </AppButton>
              </>
            ) : (
              <>
                <AppButton variant="secondary" fullWidth onClick={() => onRequestSession(skill, true)}>
                  Propose swap
                </AppButton>
                <AppButton fullWidth onClick={() => onRequestSession(skill, false)}>
                  Book · 1 credit
                </AppButton>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Screen 9: Public Mentor Profile                                            */
/* -------------------------------------------------------------------------- */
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
  const { theme, scaled } = useAccessibility();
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
        title="Mentor Profile"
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
                    {profile.user.stats.rating.toFixed(1)}★
                  </div>
                  <AppText variant="caption" muted>
                    Rating
                  </AppText>
                </div>
              </div>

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
                <div className="flex flex-wrap gap-2">
                  {profile.badges
                    .filter((b) => b.earned)
                    .map((b) => (
                      <span
                        key={b.id}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full font-semibold"
                        style={{
                          backgroundColor: theme.brandPrimarySoft,
                          color: theme.brandPrimary,
                          fontSize: `${scaled(13)}px`,
                        }}
                      >
                        <Award size={15} aria-hidden="true" />
                        <span>{b.title}</span>
                      </span>
                    ))}
                </div>
              </section>
            )}

            <section className="flex flex-col gap-3">
              <AppText variant="sectionHeader" as="h3">
                Skills Offered ({profile.listings.length})
              </AppText>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {profile.listings.map((skill) => (
                  <SkillCard key={skill.id} skill={skill} onSelect={onSelectSkill} />
                ))}
              </div>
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
                      <span className="font-semibold" style={{ color: theme.brandAccentInk, fontSize: `${scaled(13)}px` }}>
                        {rev.rating.toFixed(1)} ★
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
      onRequireAuth('Sign in to post a community skill request');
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
      showToast('Community request posted!', 'success');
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

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: theme.bgCanvas }}>
      <TopBar
        title="Community Requests"
        onBack={onBack}
        rightAction={
          <AppButton
            onClick={() => {
              if (!isAuthenticated) {
                onRequireAuth('Sign in to post a community skill request');
                return;
              }
              setShowPostForm((p) => !p);
            }}
          >
            <Plus size={16} aria-hidden="true" />
            <span>{showPostForm ? 'Cancel' : 'Post Request'}</span>
          </AppButton>
        }
      />

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-5 flex flex-col gap-5">
        {loadError && <OfflineBanner message={loadError} onRetry={() => void loadRequests()} />}
        {showPostForm && (
          <form onSubmit={handlePostRequest} className="sb-card p-5 flex flex-col gap-4">
            <AppText variant="sectionHeader" as="h2">
              Ask the community to teach a skill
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
                  Preferred Mode
                </label>
                <select
                  id="req-mode"
                  value={mode}
                  onChange={(e) => setMode(e.target.value as SessionMode)}
                  className="sb-input w-full px-3"
                  style={{ fontSize: `${scaled(14)}px` }}
                >
                  <option value="ONLINE">Online</option>
                  <option value="IN_PERSON">In-Person</option>
                  <option value="BOTH">Online &amp; In-Person</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="req-swap" className="font-semibold" style={{ fontSize: `${scaled(14)}px` }}>
                Skill you can offer in return (Optional)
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
                Helpful notes or pacing preferences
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
              {submitting ? 'Publishing Request…' : 'Publish Community Request'}
            </AppButton>
          </form>
        )}

        {loading ? (
          <div className="sb-card p-6 h-40 animate-pulse" />
        ) : requests.length === 0 ? (
          <EmptyState
            title="No open skill requests yet"
            description="Be the first to ask the community for a skill you'd like to learn or swap."
            actionLabel="Post a Skill Request"
            onAction={() => {
              if (!isAuthenticated) {
                onRequireAuth('Sign in to post a community skill request');
                return;
              }
              setShowPostForm(true);
            }}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {requests.map((req) => (
              <article key={req.id} className="sb-card p-5 flex flex-col justify-between gap-4">
                <div className="flex flex-col gap-2.5">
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
                    <span
                      className="px-2.5 py-1 rounded-full text-xs font-semibold shrink-0"
                      style={{
                        backgroundColor:
                          req.status === 'MATCHED' ? theme.statusSuccessBg : theme.brandAccentSoft,
                        color: req.status === 'MATCHED' ? theme.statusSuccess : theme.brandAccentInk,
                      }}
                    >
                      {req.status === 'MATCHED' ? '✓ Matched' : 'Open'}
                    </span>
                  </div>

                  <AppText variant="sectionHeader" as="h3">
                    {req.wantedSkill}
                  </AppText>

                  {req.offeredSwapSkill && (
                    <AppText variant="caption" muted>
                      Can swap: <strong style={{ color: theme.inkPrimary }}>{req.offeredSwapSkill}</strong>
                    </AppText>
                  )}

                  {req.notes && <AppText variant="body" muted>{req.notes}</AppText>}
                </div>

                {req.status === 'OPEN' && req.requesterId !== user?.id && (
                  <AppButton variant="secondary" fullWidth onClick={() => handleOfferToTeach(req)}>
                    I Can Teach This
                  </AppButton>
                )}
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Screens 12 & 13: Offer a Skill (Step 1 of 2 & Step 2 of 2)                 */
/* -------------------------------------------------------------------------- */
export function OfferSkillScreen({
  onBack,
  onCreated,
}: {
  onBack: () => void;
  onCreated: (created: SkillListing) => void;
}) {
  const { theme, scaled } = useAccessibility();
  const [step, setStep] = useState<1 | 2>(1);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Design');
  const [level, setLevel] = useState<SkillLevel>('BEGINNER');
  const [description, setDescription] = useState('');
  const [mode, setMode] = useState<SessionMode>('ONLINE');
  const [durationMins, setDurationMins] = useState(45);
  const [languages, setLanguages] = useState<string[]>(['English']);
  const [accessibilityTags, setAccessibilityTags] = useState<string[]>(['Captioned Video', 'Flexible Pacing']);
  const [availabilityDays, setAvailabilityDays] = useState<string[]>(['Tue', 'Thu', 'Sat']);
  const [availabilityTime, setAvailabilityTime] = useState<string[]>(['Evening']);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const toggle = (list: string[], value: string, setter: (v: string[]) => void) => {
    setter(list.includes(value) ? list.filter((i) => i !== value) : [...list, value]);
  };

  const handleNext = () => {
    setError(null);
    if (!title.trim() || !description.trim()) {
      setError('Please provide both a skill title and a brief description.');
      return;
    }
    setStep(2);
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const created = await skillsApi.create({
        title: title.trim(),
        category,
        level,
        description: description.trim(),
        mode,
        durationMins,
        languages: languages.length ? languages : ['English'],
        accessibilityTags,
        availabilityDays: availabilityDays.length ? availabilityDays : ['Sat'],
        availabilityTime: availabilityTime.length ? availabilityTime : ['Evening'],
      });
      onCreated(created);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to publish listing.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: theme.bgCanvas }}>
      <TopBar
        title={`Offer a Skill (${step} of 2)`}
        onBack={step === 2 ? () => setStep(1) : onBack}
      />
      <main className="flex-1 w-full max-w-xl mx-auto px-4 sm:px-6 py-6 flex flex-col gap-5">
        <div className="w-full h-2 rounded-full overflow-hidden" style={{ backgroundColor: theme.borderHairline }}>
          <div
            className="h-full transition-all"
            style={{ width: step === 1 ? '50%' : '100%', backgroundColor: theme.brandPrimary }}
          />
        </div>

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

        {step === 1 ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleNext();
            }}
            className="sb-card p-5 flex flex-col gap-4"
          >
            <AppText variant="sectionHeader" as="h2">
              Basic Skill Details
            </AppText>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="offer-title" className="font-semibold" style={{ fontSize: `${scaled(14)}px` }}>
                Skill Title
              </label>
              <input
                id="offer-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Accessible Web Forms Workshop"
                className="sb-input w-full px-4"
                style={{ fontSize: `${scaled(15)}px` }}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="offer-cat" className="font-semibold" style={{ fontSize: `${scaled(14)}px` }}>
                  Category
                </label>
                <select
                  id="offer-cat"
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
                <label htmlFor="offer-level" className="font-semibold" style={{ fontSize: `${scaled(14)}px` }}>
                  Level
                </label>
                <select
                  id="offer-level"
                  value={level}
                  onChange={(e) => setLevel(e.target.value as SkillLevel)}
                  className="sb-input w-full px-3"
                  style={{ fontSize: `${scaled(14)}px` }}
                >
                  <option value="BEGINNER">Beginner</option>
                  <option value="INTERMEDIATE">Intermediate</option>
                  <option value="ADVANCED">Advanced</option>
                  <option value="ALL_LEVELS">All Levels</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="offer-desc" className="font-semibold" style={{ fontSize: `${scaled(14)}px` }}>
                What will learners take away?
              </label>
              <textarea
                id="offer-desc"
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe your teaching style and what a learner will practice during the session…"
                className="sb-input w-full px-4 py-3"
                style={{ fontSize: `${scaled(14)}px` }}
              />
            </div>

            <AppButton type="submit" fullWidth size="lg">
              <span>Next: Format &amp; Accessibility</span>
              <ArrowRight size={18} aria-hidden="true" />
            </AppButton>
          </form>
        ) : (
          <form onSubmit={handlePublish} className="sb-card p-5 flex flex-col gap-5">
            <AppText variant="sectionHeader" as="h2">
              Format, Languages &amp; Accessibility
            </AppText>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="flex flex-col gap-1.5">
                <label htmlFor="offer-mode" className="font-semibold" style={{ fontSize: `${scaled(14)}px` }}>
                  Session Mode
                </label>
                <select
                  id="offer-mode"
                  value={mode}
                  onChange={(e) => setMode(e.target.value as SessionMode)}
                  className="sb-input w-full px-3"
                  style={{ fontSize: `${scaled(14)}px` }}
                >
                  <option value="ONLINE">Online</option>
                  <option value="IN_PERSON">In-Person</option>
                  <option value="BOTH">Online &amp; In-Person</option>
                </select>
              </div>
              <div className="flex flex-col gap-1.5">
                <label htmlFor="offer-duration" className="font-semibold" style={{ fontSize: `${scaled(14)}px` }}>
                  Session Length
                </label>
                <select
                  id="offer-duration"
                  value={durationMins}
                  onChange={(e) => setDurationMins(Number(e.target.value))}
                  className="sb-input w-full px-3"
                  style={{ fontSize: `${scaled(14)}px` }}
                >
                  <option value={30}>30 minutes</option>
                  <option value={45}>45 minutes</option>
                  <option value={60}>60 minutes</option>
                  <option value={90}>90 minutes</option>
                </select>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <AppText variant="cardTitle" as="h3">
                Languages
              </AppText>
              <div className="flex flex-wrap gap-2">
                {LANGUAGES.map((lang) => {
                  const selected = languages.includes(lang);
                  return (
                    <button
                      key={lang}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggle(languages, lang, setLanguages)}
                      className="min-h-[42px] px-3.5 rounded-full font-medium cursor-pointer"
                      style={{
                        backgroundColor: selected ? theme.brandPrimary : theme.bgSurface,
                        color: selected ? theme.brandPrimaryInk : theme.inkPrimary,
                        border: `${theme.borderWidth}px solid ${selected ? theme.brandPrimary : theme.borderHairline}`,
                        fontSize: `${scaled(13)}px`,
                      }}
                    >
                      {lang}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <AppText variant="cardTitle" as="h3">
                Accessibility Support Offered
              </AppText>
              <div className="flex flex-wrap gap-2">
                {ACCESSIBILITY_OPTIONS.map((tag) => {
                  const selected = accessibilityTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggle(accessibilityTags, tag, setAccessibilityTags)}
                      className="min-h-[42px] px-3.5 rounded-full font-medium cursor-pointer"
                      style={{
                        backgroundColor: selected ? theme.brandPrimarySoft : theme.bgSurface,
                        color: selected ? theme.brandPrimary : theme.inkPrimary,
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

            <div className="flex flex-col gap-2">
              <AppText variant="cardTitle" as="h3">
                Available Days &amp; Times
              </AppText>
              <div className="flex flex-wrap gap-1.5">
                {DAYS.map((day) => {
                  const selected = availabilityDays.includes(day);
                  return (
                    <button
                      key={day}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggle(availabilityDays, day, setAvailabilityDays)}
                      className="min-w-[48px] min-h-[42px] px-3 rounded-lg font-semibold cursor-pointer"
                      style={{
                        backgroundColor: selected ? theme.brandPrimary : theme.bgSurface,
                        color: selected ? theme.brandPrimaryInk : theme.inkPrimary,
                        border: `${theme.borderWidth}px solid ${selected ? theme.brandPrimary : theme.borderHairline}`,
                        fontSize: `${scaled(13)}px`,
                      }}
                    >
                      {day}
                    </button>
                  );
                })}
              </div>
              <div className="flex flex-wrap gap-2 mt-1">
                {TIMES.map((time) => {
                  const selected = availabilityTime.includes(time);
                  return (
                    <button
                      key={time}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggle(availabilityTime, time, setAvailabilityTime)}
                      className="min-h-[42px] px-4 rounded-full font-medium cursor-pointer"
                      style={{
                        backgroundColor: selected ? theme.brandPrimarySoft : theme.bgSurface,
                        color: selected ? theme.brandPrimary : theme.inkPrimary,
                        border: `${theme.borderWidth}px solid ${selected ? theme.brandPrimary : theme.borderHairline}`,
                        fontSize: `${scaled(13)}px`,
                      }}
                    >
                      {time}
                    </button>
                  );
                })}
              </div>
            </div>

            <AppButton type="submit" fullWidth size="lg" disabled={submitting}>
              {submitting ? 'Publishing Skill…' : 'Publish Skill Listing'}
            </AppButton>
          </form>
        )}
      </main>
    </div>
  );
}
