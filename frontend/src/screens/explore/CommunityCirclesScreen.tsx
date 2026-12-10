import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowDownAZ,
  ArrowUpDown,
  CalendarPlus,
  Check,
  ChevronDown,
  Clock,
  Edit3,
  Flame,
  MapPin,
  MessageSquare,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Users,
  Video,
  X,
} from 'lucide-react';
import { ApiError } from '../../api/client';
import { workshopsApi, type WorkshopPayload } from '../../api/endpoints';
import {
  AppButton,
  AppText,
  Avatar,
  DraggableSegmentedControl,
  EmptyState,
  OfflineBanner,
  NavIconButton,
  Portal,
  TopBar,
} from '../../components/Primitives';
import { CirclesListSkeleton } from '../../components/PageSkeletons';
import { useAccessibility } from '../../context/AccessibilityContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import type { SessionMode, WorkshopItem } from '../../types/api';
import { downloadWorkshopIcs } from '../../utils/calendar';
import { hapticLight, hapticSelection } from '../../utils/haptics';
import { formatModeLabel, formatSessionDate } from '../../utils/logic';
import {
  ACCESSIBILITY_OPTIONS as CIRCLE_ACCESSIBILITY_OPTIONS,
  SKILL_CATEGORIES as CIRCLE_CATEGORIES,
} from '../../constants/catalog';

export type CircleViewTab = 'all' | 'joined' | 'hosting';
type CircleSortOption = 'soonest' | 'popular' | 'seats' | 'alpha';

const SORT_OPTIONS: {
  id: CircleSortOption;
  label: string;
  shortLabel: string;
  hint: string;
  icon: React.ComponentType<{ size?: number }>;
}[] = [
  { id: 'soonest', label: 'Soonest', shortLabel: 'Soonest', hint: 'Upcoming date first', icon: Clock },
  { id: 'popular', label: 'Most Joined', shortLabel: 'Popular', hint: 'Highest attendance', icon: Flame },
  { id: 'seats', label: 'Open Seats', shortLabel: 'Seats', hint: 'Most spots available', icon: Users },
  { id: 'alpha', label: 'A – Z', shortLabel: 'A – Z', hint: 'Alphabetical by title', icon: ArrowDownAZ },
];

const DURATION_OPTIONS = [30, 45, 60, 90];

function toDateTimeLocalValue(iso?: string): string {
  const date = iso ? new Date(iso) : new Date(Date.now() + 48 * 60 * 60 * 1000);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function CommunityCirclesScreen({
  initialTab = 'all',
  onBack,
  onOpenChat,
  onRequireAuth,
}: {
  initialTab?: CircleViewTab;
  onBack: () => void;
  onOpenChat: (otherUserId: string) => void;
  onRequireAuth: (reason: string) => void;
}) {
  const { user } = useAuth();
  const { theme, settings, scaled } = useAccessibility();
  const { showToast } = useToast();

  const [circles, setCircles] = useState<WorkshopItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [offlineError, setOfflineError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<CircleViewTab>(initialTab);
  const [category, setCategory] = useState<string>('All');
  const [sortBy, setSortBy] = useState<CircleSortOption>('soonest');
  const [sortMenuOpen, setSortMenuOpen] = useState(false);
  const sortMenuRef = useRef<HTMLDivElement | null>(null);
  const sortListRef = useRef<HTMLDivElement | null>(null);
  const sortLastHapticIdxRef = useRef<number>(-1);
  const [sortDragging, setSortDragging] = useState(false);
  const [sortDragPct, setSortDragPct] = useState(0);
  const [sortHoverIdx, setSortHoverIdx] = useState<number | null>(null);
  const [search, setSearch] = useState('');

  const activeSortIndex = Math.max(
    0,
    SORT_OPTIONS.findIndex((o) => o.id === sortBy),
  );
  const visualSortIndex = sortHoverIdx !== null ? sortHoverIdx : activeSortIndex;

  const computeSortFromClientY = (clientY: number) => {
    const rect = sortListRef.current?.getBoundingClientRect();
    if (!rect || rect.height <= 0) return { pct: activeSortIndex * 100, idx: activeSortIndex };
    const slotH = rect.height / SORT_OPTIONS.length;
    const relY = clientY - rect.top;
    const clampedCenter = Math.max(slotH / 2, Math.min(rect.height - slotH / 2, relY));
    const topPx = clampedCenter - slotH / 2;
    const pct = (topPx / slotH) * 100;
    const idx = Math.max(0, Math.min(SORT_OPTIONS.length - 1, Math.floor(relY / slotH)));
    return { pct, idx };
  };

  const handleSortPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore WebKit synthetic pointer capture errors
    }
    const { pct, idx } = computeSortFromClientY(e.clientY);
    setSortDragPct(pct);
    setSortHoverIdx(idx);
    sortLastHapticIdxRef.current = idx;
    setSortDragging(true);
  };

  const handleSortPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!sortDragging) return;
    const { pct, idx } = computeSortFromClientY(e.clientY);
    setSortDragPct(pct);
    setSortHoverIdx(idx);
    if (idx !== sortLastHapticIdxRef.current) {
      sortLastHapticIdxRef.current = idx;
      hapticSelection();
    }
  };

  const finishSortDrag = (e: React.PointerEvent<HTMLDivElement>, commit: boolean) => {
    if (!sortDragging) return;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore WebKit pointer capture release errors
    }
    const { idx } = computeSortFromClientY(e.clientY);
    setSortDragging(false);
    setSortHoverIdx(null);
    if (commit) {
      const target = SORT_OPTIONS[idx];
      if (target) {
        hapticLight();
        setSortBy(target.id);
        setSortMenuOpen(false);
      }
    }
  };

  useEffect(() => {
    if (!sortMenuOpen) return;
    const handlePointerDown = (e: PointerEvent) => {
      if (sortMenuRef.current && !sortMenuRef.current.contains(e.target as Node)) {
        setSortMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSortMenuOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [sortMenuOpen]);

  const [rsvpBusyId, setRsvpBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleteBusyId, setDeleteBusyId] = useState<string | null>(null);

  // Create / Edit Circle Modal state
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingCircle, setEditingCircle] = useState<WorkshopItem | null>(null);
  const [saving, setSaving] = useState(false);

  const [title, setTitle] = useState('');
  const [formCategory, setFormCategory] = useState('Design');
  const [description, setDescription] = useState('');
  const [scheduledLocal, setScheduledLocal] = useState(() => toDateTimeLocalValue());
  const [durationMins, setDurationMins] = useState(45);
  const [mode, setMode] = useState<SessionMode>('ONLINE');
  const [maxSeats, setMaxSeats] = useState(6);
  const [accessibilityTags, setAccessibilityTags] = useState<string[]>(['Captioned Video']);

  const loadCircles = useCallback(async () => {
    setLoading(true);
    setOfflineError(null);
    try {
      const data = await workshopsApi.list();
      setCircles(data);
    } catch (err) {
      setOfflineError(err instanceof ApiError ? err.message : 'Unable to load community circles.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCircles();
  }, [loadCircles]);

  const joinedCount = useMemo(
    () => circles.filter((c) => c.isJoined).length,
    [circles],
  );
  const hostingCount = useMemo(
    () => (user ? circles.filter((c) => c.hostId === user.id).length : 0),
    [circles, user],
  );

  const visibleCircles = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = circles.filter((c) => {
      if (activeTab === 'joined' && !c.isJoined) return false;
      if (activeTab === 'hosting' && (!user || c.hostId !== user.id)) return false;
      if (category !== 'All' && c.category !== category) return false;
      if (
        q &&
        !c.title.toLowerCase().includes(q) &&
        !c.description.toLowerCase().includes(q) &&
        !c.hostName.toLowerCase().includes(q) &&
        !c.category.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'popular') {
        const diff = b.seatsTaken - a.seatsTaken;
        if (diff !== 0) return diff;
        return new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime();
      }
      if (sortBy === 'seats') {
        const aLeft = Math.max(0, a.maxSeats - a.seatsTaken);
        const bLeft = Math.max(0, b.maxSeats - b.seatsTaken);
        const diff = bLeft - aLeft;
        if (diff !== 0) return diff;
        return new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime();
      }
      if (sortBy === 'alpha') {
        return a.title.localeCompare(b.title);
      }
      return new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime();
    });
  }, [circles, activeTab, category, search, sortBy, user]);

  const activeSortOption = SORT_OPTIONS.find((opt) => opt.id === sortBy) ?? SORT_OPTIONS[0];

  const openCreateModal = () => {
    if (!user) {
      onRequireAuth('Sign in to host a Community Circle');
      return;
    }
    setEditingCircle(null);
    setTitle('');
    setFormCategory('Design');
    setDescription('');
    setScheduledLocal(toDateTimeLocalValue());
    setDurationMins(45);
    setMode('ONLINE');
    setMaxSeats(6);
    setAccessibilityTags(['Captioned Video']);
    setEditorOpen(true);
  };

  const openEditModal = (circle: WorkshopItem) => {
    setEditingCircle(circle);
    setTitle(circle.title);
    setFormCategory(circle.category);
    setDescription(circle.description);
    setScheduledLocal(toDateTimeLocalValue(circle.scheduledAt));
    setDurationMins(circle.durationMins || 45);
    setMode(circle.mode);
    setMaxSeats(circle.maxSeats);
    setAccessibilityTags(
      circle.accessibilityTags?.length ? circle.accessibilityTags : ['Captioned Video'],
    );
    setEditorOpen(true);
  };

  const handleSaveCircle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !description.trim()) {
      showToast('Please enter a title and description', 'error');
      return;
    }
    const parsedDate = new Date(scheduledLocal);
    if (Number.isNaN(parsedDate.getTime())) {
      showToast('Please choose a valid date and time', 'error');
      return;
    }

    const payload: WorkshopPayload = {
      title: title.trim(),
      category: formCategory,
      description: description.trim(),
      scheduledAt: parsedDate.toISOString(),
      durationMins,
      mode,
      maxSeats,
      languages: user?.languages?.length ? user.languages : ['English'],
      accessibilityTags,
    };

    setSaving(true);
    try {
      if (editingCircle) {
        const updated = await workshopsApi.update(editingCircle.id, payload);
        setCircles((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
        showToast('Community Circle updated!', 'success');
      } else {
        const created = await workshopsApi.create(payload);
        setCircles((prev) => [created, ...prev]);
        setActiveTab('hosting');
        showToast('Community Circle created!', 'success');
      }
      setEditorOpen(false);
      setEditingCircle(null);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to save circle', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleRsvp = async (circle: WorkshopItem) => {
    if (!user) {
      onRequireAuth('Sign in to join or leave Community Circles');
      return;
    }
    if (rsvpBusyId) return;
    setRsvpBusyId(circle.id);
    try {
      const res = await workshopsApi.toggleRsvp(circle.id);
      setCircles((prev) =>
        prev.map((c) =>
          c.id === circle.id ? { ...c, isJoined: res.joined, seatsTaken: res.seatsTaken } : c,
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

  const handleDeleteCircle = async (circle: WorkshopItem) => {
    if (deleteBusyId) return;
    setDeleteBusyId(circle.id);
    try {
      await workshopsApi.remove(circle.id);
      setCircles((prev) => prev.filter((c) => c.id !== circle.id));
      setConfirmDeleteId(null);
      showToast(`Deleted "${circle.title}"`, 'info');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to delete circle', 'error');
    } finally {
      setDeleteBusyId(null);
    }
  };

  const toggleAccessibilityTag = (tag: string) => {
    hapticSelection();
    setAccessibilityTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag],
    );
  };

  const isHC = settings.highContrast;

  return (
    <div className="min-h-full flex flex-col" style={{ backgroundColor: theme.bgCanvas }}>
      <TopBar
        title="Circles"
        onBack={onBack}
        rightAction={
          <NavIconButton ariaLabel="Host a circle" onClick={openCreateModal}>
            <Plus size={24} strokeWidth={2.2} aria-hidden="true" />
          </NavIconButton>
        }
      />

      {offlineError && (
        <OfflineBanner message={offlineError} onRetry={loadCircles} retrying={loading} />
      )}

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-4 flex flex-col gap-4">
        {/* 3-Tab View Switcher: All / My Joined / Hosting (Tap or Finger-Drag) */}
        <DraggableSegmentedControl
          ariaLabel="Community Circles view"
          value={activeTab}
          onChange={setActiveTab}
          options={[
            { id: 'all', label: 'Discover', badge: circles.length },
            { id: 'joined', label: 'My Joined', badge: joinedCount },
            { id: 'hosting', label: 'Hosting', badge: hostingCount },
          ]}
        />

        {/* Search, sort and categories only make sense once circles exist */}
        {(loading || circles.length > 0) && (<>
        {/* Search + Custom Animated Sort Popover Row */}
        <div className="flex items-center gap-2">
          <div className="relative flex-1 min-w-0">
            <Search
              size={16}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              style={{ color: theme.inkSecondary }}
              aria-hidden="true"
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search circles, topics, or hosts..."
              aria-label="Search community circles"
              className="sb-input w-full pl-10 pr-4"
              style={{ fontSize: `${scaled(14)}px` }}
            />
          </div>

          <div ref={sortMenuRef} className="relative shrink-0">
            <button
              type="button"
              aria-haspopup="listbox"
              aria-expanded={sortMenuOpen}
              aria-label={`Sort community circles: ${activeSortOption.label}`}
              onClick={() => {
                hapticSelection();
                setSortMenuOpen((prev) => !prev);
              }}
              className={`sb-pressable inline-flex items-center gap-1.5 min-h-[48px] px-3.5 rounded-[14px] font-semibold cursor-pointer transition-colors ${
                isHC ? '' : 'sb-glass-pill'
              }`}
              style={{
                backgroundColor: isHC
                  ? sortMenuOpen
                    ? theme.brandPrimarySoft
                    : theme.bgSurface
                  : undefined,
                color: sortMenuOpen ? theme.brandPrimary : theme.inkPrimary,
                border: isHC
                  ? `2px solid ${sortMenuOpen ? theme.brandPrimary : '#000000'}`
                  : sortMenuOpen
                    ? `1px solid ${theme.brandPrimary}`
                    : undefined,
                fontSize: `${scaled(13)}px`,
              }}
            >
              <ArrowUpDown
                size={15}
                style={{ color: theme.brandPrimary }}
                aria-hidden="true"
              />
              <span className="whitespace-nowrap">{activeSortOption.shortLabel}</span>
              <ChevronDown
                size={15}
                className="transition-transform duration-200"
                style={{
                  color: theme.inkSecondary,
                  transform: sortMenuOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                }}
                aria-hidden="true"
              />
            </button>

            <AnimatePresence>
              {sortMenuOpen && (
                <motion.div
                  role="listbox"
                  aria-label="Sort options"
                  initial={settings.reduceMotion ? false : { opacity: 0, y: -6, scale: 0.96 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={settings.reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6, scale: 0.96 }}
                  transition={{ type: 'spring', stiffness: 480, damping: 32 }}
                  className={`absolute right-0 mt-2 w-56 rounded-2xl p-1.5 z-40 origin-top-right ${
                    isHC ? '' : 'sb-glass-popover'
                  }`}
                  style={
                    isHC
                      ? {
                          backgroundColor: '#FFFFFF',
                          border: '2px solid #000000',
                        }
                      : undefined
                  }
                >
                  <div
                    className="px-3 pt-1.5 pb-1 text-[11px] font-bold uppercase tracking-wider"
                    style={{ color: theme.inkSecondary }}
                  >
                    Sort circles by
                  </div>
                  <div
                    ref={sortListRef}
                    onPointerDown={handleSortPointerDown}
                    onPointerMove={handleSortPointerMove}
                    onPointerUp={(e) => finishSortDrag(e, true)}
                    onPointerCancel={(e) => finishSortDrag(e, false)}
                    onContextMenu={(e) => e.preventDefault()}
                    className="relative flex flex-col select-none touch-none cursor-grab active:cursor-grabbing"
                    style={{
                      touchAction: 'none',
                      userSelect: 'none',
                      WebkitUserSelect: 'none',
                      WebkitTouchCallout: 'none',
                    }}
                  >
                    {/* Gliding vertical highlight pill */}
                    <motion.span
                      aria-hidden="true"
                      className="pointer-events-none absolute top-0 left-0 right-0 rounded-xl"
                      style={{
                        height: `${100 / SORT_OPTIONS.length}%`,
                        backgroundColor: isHC ? theme.brandPrimary : theme.brandPrimarySoft,
                        border: isHC
                          ? '2px solid #000000'
                          : '1px solid rgba(255, 255, 255, 0.16)',
                      }}
                      animate={
                        sortDragging
                          ? {
                              y: `${sortDragPct}%`,
                              scaleX: settings.reduceMotion ? 1 : 1.02,
                              scaleY: settings.reduceMotion ? 1 : 1.03,
                            }
                          : {
                              y: `${activeSortIndex * 100}%`,
                              scaleX: 1,
                              scaleY: 1,
                            }
                      }
                      transition={
                        sortDragging
                          ? { type: 'spring', stiffness: 760, damping: 44, mass: 0.4 }
                          : settings.reduceMotion
                            ? { duration: 0 }
                            : { type: 'spring', stiffness: 460, damping: 32, mass: 0.7 }
                      }
                    />

                    {SORT_OPTIONS.map((opt, idx) => {
                      const highlighted = visualSortIndex === idx;
                      const OptIcon = opt.icon;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          role="option"
                          aria-selected={opt.id === sortBy}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              hapticLight();
                              setSortBy(opt.id);
                              setSortMenuOpen(false);
                            } else if (e.key === 'ArrowDown') {
                              e.preventDefault();
                              const next = SORT_OPTIONS[(idx + 1) % SORT_OPTIONS.length];
                              if (next) {
                                hapticSelection();
                                setSortBy(next.id);
                              }
                            } else if (e.key === 'ArrowUp') {
                              e.preventDefault();
                              const prev =
                                SORT_OPTIONS[(idx - 1 + SORT_OPTIONS.length) % SORT_OPTIONS.length];
                              if (prev) {
                                hapticSelection();
                                setSortBy(prev.id);
                              }
                            }
                          }}
                          className="relative z-10 w-full px-3 py-2.5 rounded-xl flex items-center gap-2.5 text-left cursor-pointer transition-colors"
                          style={{
                            color: highlighted
                              ? isHC
                                ? '#FFFFFF'
                                : theme.brandPrimary
                              : theme.inkPrimary,
                          }}
                        >
                          <OptIcon size={16} />
                          <div className="flex-1 min-w-0">
                            <div
                              className="font-semibold leading-tight"
                              style={{ fontSize: `${scaled(13.5)}px` }}
                            >
                              {opt.label}
                            </div>
                            <div
                              className="leading-tight mt-0.5 truncate"
                              style={{
                                fontSize: `${scaled(11)}px`,
                                color: highlighted
                                  ? isHC
                                    ? 'rgba(255,255,255,0.85)'
                                    : theme.brandPrimary
                                  : theme.inkSecondary,
                                opacity: highlighted ? 0.9 : 1,
                              }}
                            >
                              {opt.hint}
                            </div>
                          </div>
                          {highlighted && <Check size={16} strokeWidth={2.6} aria-hidden="true" />}
                        </button>
                      );
                    })}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Category Filter Chips */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {CIRCLE_CATEGORIES.map((cat) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  hapticSelection();
                  setCategory(cat);
                }}
                className="min-h-[36px] px-3.5 rounded-full font-semibold whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                style={{
                  backgroundColor: active ? theme.brandPrimary : theme.bgSurface,
                  color: active ? theme.brandPrimaryInk : theme.inkSecondary,
                  border: `${theme.borderWidth}px solid ${active ? theme.brandPrimary : theme.borderHairline}`,
                  fontSize: `${scaled(12.5)}px`,
                }}
              >
                {cat}
              </button>
            );
          })}
        </div>

        </>)}

        {/* Circle Cards List */}
        {loading ? (
          <CirclesListSkeleton count={3} />
        ) : visibleCircles.length === 0 ? (
          <EmptyState icon={Users}
            title={
              activeTab === 'joined'
                ? 'No joined circles yet'
                : activeTab === 'hosting'
                  ? 'You are not hosting any circles yet'
                  : circles.length === 0
                    ? 'No circles yet'
                    : 'No matching circles'
            }
            description={
              activeTab === 'joined'
                ? 'Explore small-group circles and tap Join to reserve your seat.'
                : activeTab === 'hosting'
                  ? 'Host a calm small-group workshop to share a skill with 2–20 learners.'
                  : circles.length === 0
                    ? 'Host the first small-group circle and invite your community.'
                    : 'Try clearing your search or switching categories.'
            }
            actionLabel={
              activeTab === 'hosting'
                ? 'Host a Circle'
                : activeTab === 'joined'
                  ? 'Discover Circles'
                  : circles.length === 0
                    ? 'Host a Circle'
                    : 'Reset Filters'
            }
            onAction={() => {
              if (activeTab === 'hosting' || (activeTab === 'all' && circles.length === 0)) {
                openCreateModal();
              } else if (activeTab === 'joined') {
                setActiveTab('all');
              } else {
                setCategory('All');
                setSearch('');
              }
            }}
          />
        ) : (
          <div className="flex flex-col gap-3.5">
            {visibleCircles.map((circle) => {
              const isHost = Boolean(user && circle.hostId === user.id);
              const seatsLeft = Math.max(0, circle.maxSeats - circle.seatsTaken);
              const fillPct = Math.min(100, Math.round((circle.seatsTaken / Math.max(1, circle.maxSeats)) * 100));
              const isConfirmingDelete = confirmDeleteId === circle.id;

              return (
                <motion.article
                  key={circle.id}
                  layout={!settings.reduceMotion}
                  transition={
                    settings.reduceMotion
                      ? { duration: 0 }
                      : { type: 'spring', stiffness: 420, damping: 32 }
                  }
                  className="sb-card p-4 sm:p-5 flex flex-col gap-3.5"
                >
                  {/* Top Meta Row */}
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className="px-2.5 py-0.5 rounded-full text-xs font-semibold"
                        style={{
                          backgroundColor: theme.brandPrimarySoft,
                          color: theme.brandPrimary,
                        }}
                      >
                        {circle.category}
                      </span>
                      {isHost && (
                        <span
                          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold"
                          style={{
                            backgroundColor: theme.brandAccentSoft,
                            color: theme.brandAccentInk,
                          }}
                        >
                          <Sparkles size={11} aria-hidden="true" />
                          Hosting
                        </span>
                      )}
                      <span
                        className="inline-flex items-center gap-1 font-medium"
                        style={{ color: theme.inkSecondary, fontSize: `${scaled(12)}px` }}
                      >
                        {circle.mode === 'ONLINE' ? (
                          <Video size={13} aria-hidden="true" />
                        ) : (
                          <MapPin size={13} aria-hidden="true" />
                        )}
                        {formatModeLabel(circle.mode)} · {circle.durationMins} min
                      </span>
                    </div>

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

                  {/* Title & Description */}
                  <div className="flex flex-col gap-1">
                    <h2
                      className="font-editorial font-semibold leading-snug"
                      style={{ fontSize: `${scaled(17)}px`, color: theme.inkPrimary }}
                    >
                      {circle.title}
                    </h2>
                    <p
                      className="leading-relaxed"
                      style={{ fontSize: `${scaled(13.5)}px`, color: theme.inkSecondary }}
                    >
                      {circle.description}
                    </p>
                  </div>

                  {/* Seat Fill Bar */}
                  <div className="flex flex-col gap-1">
                    <div
                      className="w-full h-1.5 rounded-full overflow-hidden"
                      style={{ backgroundColor: theme.bgSubtle }}
                      aria-hidden="true"
                    >
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${fillPct}%`,
                          backgroundColor: seatsLeft === 0 ? theme.brandAccent : theme.brandPrimary,
                        }}
                      />
                    </div>
                  </div>

                  {/* Host + Schedule + Accessibility Tags */}
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <Avatar src={circle.hostAvatar} name={circle.hostName} size={28} />
                        <span
                          className="font-semibold"
                          style={{ fontSize: `${scaled(13)}px`, color: theme.inkPrimary }}
                        >
                          Hosted by {isHost ? 'You' : circle.hostName}
                        </span>
                      </div>
                      <span
                        className="inline-flex items-center gap-1.5 font-medium"
                        style={{ fontSize: `${scaled(12.5)}px`, color: theme.inkSecondary }}
                      >
                        <Clock size={13} aria-hidden="true" />
                        {formatSessionDate(circle.scheduledAt)}
                      </span>
                    </div>

                    {circle.accessibilityTags?.length > 0 && (
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {circle.accessibilityTags.map((tag) => (
                          <span
                            key={tag}
                            className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold"
                            style={{
                              backgroundColor: theme.bgSubtle,
                              color: theme.inkPrimary,
                              border: isHC ? '1.5px solid #000000' : 'none',
                            }}
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Action Row */}
                  <div
                    className="pt-3 flex items-center gap-2 flex-wrap"
                    style={{ borderTop: `1px solid ${theme.borderHairline}` }}
                  >
                    {!isHost && (
                      <button
                        type="button"
                        disabled={rsvpBusyId === circle.id || (!circle.isJoined && seatsLeft === 0)}
                        onClick={() => void handleToggleRsvp(circle)}
                        className="sb-pressable flex-1 min-w-[136px] min-h-[42px] px-3.5 rounded-full font-semibold flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer disabled:opacity-50"
                        style={{
                          backgroundColor: circle.isJoined ? theme.statusSuccessBg : theme.brandPrimary,
                          color: circle.isJoined ? theme.statusSuccess : theme.brandPrimaryInk,
                          border: circle.isJoined
                            ? `1.5px solid ${theme.statusSuccess}`
                            : isHC
                              ? '2px solid #000000'
                              : 'none',
                          fontSize: `${scaled(13)}px`,
                        }}
                      >
                        {rsvpBusyId === circle.id ? (
                          <span>Updating...</span>
                        ) : circle.isJoined ? (
                          <>
                            <Check size={15} strokeWidth={2.6} aria-hidden="true" />
                            <span>Going · Leave</span>
                          </>
                        ) : seatsLeft === 0 ? (
                          <span>Circle Full</span>
                        ) : (
                          <span>Join ({seatsLeft} left)</span>
                        )}
                      </button>
                    )}

                    {(circle.isJoined || isHost) && (
                      <button
                        type="button"
                        onClick={() => {
                          hapticLight();
                          downloadWorkshopIcs(circle);
                          showToast('Calendar invite (.ics) downloaded!', 'success');
                        }}
                        className="sb-pressable min-h-[42px] px-3.5 rounded-full font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        style={{
                          backgroundColor: theme.bgSubtle,
                          color: theme.inkPrimary,
                          border: isHC ? '2px solid #000000' : `1px solid ${theme.borderHairline}`,
                          fontSize: `${scaled(12.5)}px`,
                        }}
                        aria-label={`Add ${circle.title} to calendar`}
                      >
                        <CalendarPlus size={15} aria-hidden="true" />
                        <span>Calendar</span>
                      </button>
                    )}

                    {!isHost && (
                      <button
                        type="button"
                        onClick={() => onOpenChat(circle.hostId)}
                        className="sb-pressable min-h-[42px] px-3.5 rounded-full font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                        style={{
                          backgroundColor: theme.bgSubtle,
                          color: theme.inkPrimary,
                          border: isHC ? '2px solid #000000' : `1px solid ${theme.borderHairline}`,
                          fontSize: `${scaled(12.5)}px`,
                        }}
                      >
                        <MessageSquare size={15} aria-hidden="true" />
                        <span>Host</span>
                      </button>
                    )}

                    {isHost && !isConfirmingDelete && (
                      <>
                        <button
                          type="button"
                          onClick={() => openEditModal(circle)}
                          className="sb-pressable flex-1 min-h-[42px] px-4 rounded-full font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
                          style={{
                            backgroundColor: theme.brandPrimary,
                            color: theme.brandPrimaryInk,
                            border: isHC ? '2px solid #000000' : 'none',
                            fontSize: `${scaled(13)}px`,
                          }}
                        >
                          <Edit3 size={15} aria-hidden="true" />
                          <span>Edit Circle</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            hapticSelection();
                            setConfirmDeleteId(circle.id);
                          }}
                          className="sb-pressable min-h-[42px] px-3.5 rounded-full font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                          style={{
                            backgroundColor: theme.statusDangerBg,
                            color: theme.statusDanger,
                            border: `1px solid ${theme.statusDanger}`,
                            fontSize: `${scaled(12.5)}px`,
                          }}
                          aria-label={`Delete ${circle.title}`}
                        >
                          <Trash2 size={15} aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      </>
                    )}

                    {isHost && isConfirmingDelete && (
                      <div className="flex-1 flex items-center justify-between gap-2 flex-wrap">
                        <span
                          className="font-semibold"
                          style={{ fontSize: `${scaled(12.5)}px`, color: theme.statusDanger }}
                        >
                          Delete this circle?
                        </span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[38px] px-3 rounded-full font-semibold cursor-pointer"
                            style={{
                              backgroundColor: theme.bgSubtle,
                              color: theme.inkPrimary,
                              fontSize: `${scaled(12.5)}px`,
                            }}
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={deleteBusyId === circle.id}
                            onClick={() => void handleDeleteCircle(circle)}
                            className="min-h-[38px] px-3.5 rounded-full font-semibold cursor-pointer disabled:opacity-50"
                            style={{
                              backgroundColor: theme.statusDanger,
                              color: '#FFFFFF',
                              fontSize: `${scaled(12.5)}px`,
                            }}
                          >
                            {deleteBusyId === circle.id ? 'Deleting...' : 'Confirm Delete'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </motion.article>
              );
            })}
          </div>
        )}
      </main>

      {/* Host / Edit Community Circle Bottom Sheet Modal */}
      <Portal>
      <AnimatePresence>
        {editorOpen && (
          <motion.div
            initial={settings.reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={settings.reduceMotion ? undefined : { opacity: 0 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="circle-modal-title"
            onKeyDown={(e) => {
              if (e.key === 'Escape' && !saving) setEditorOpen(false);
            }}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
            style={{ backgroundColor: 'rgba(15, 23, 42, 0.56)' }}
            onClick={() => !saving && setEditorOpen(false)}
          >
            <motion.div
              initial={settings.reduceMotion ? false : { y: 48, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={settings.reduceMotion ? { opacity: 0 } : { y: 48, opacity: 0 }}
              transition={
                settings.reduceMotion
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 360, damping: 30 }
              }
              onClick={(e) => e.stopPropagation()}
              className="w-full sm:max-w-lg max-h-[88dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl p-5 flex flex-col gap-4"
              style={{
                backgroundColor: theme.bgSurface,
                border: isHC ? `2px solid ${theme.borderHairline}` : `1px solid ${theme.borderHairline}`,
                boxShadow: 'var(--sb-shadow-float)',
              }}
            >
              <div className="flex items-center justify-between gap-2">
                <AppText id="circle-modal-title" variant="sectionHeader" as="h2">
                  {editingCircle ? 'Edit Community Circle' : 'Host a Community Circle'}
                </AppText>
                <button
                  type="button"
                  onClick={() => !saving && setEditorOpen(false)}
                  aria-label="Close modal"
                  className="w-11 h-11 rounded-full flex items-center justify-center cursor-pointer"
                  style={{ backgroundColor: theme.bgSubtle, color: theme.inkPrimary }}
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleSaveCircle} className="flex flex-col gap-3.5">
                <div className="flex flex-col gap-1.5">
                  <label htmlFor="circle-title" className="font-semibold" style={{ fontSize: `${scaled(13)}px`, color: theme.inkPrimary }}>
                    Circle Title
                  </label>
                  <input
                    id="circle-title"
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="e.g., Sunday Figma Auto-Layout Crit"
                    className="sb-input px-3.5"
                    style={{ fontSize: `${scaled(14)}px` }}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="circle-category" className="font-semibold" style={{ fontSize: `${scaled(13)}px`, color: theme.inkPrimary }}>
                      Category
                    </label>
                    <select
                      id="circle-category"
                      value={formCategory}
                      onChange={(e) => setFormCategory(e.target.value)}
                      className="sb-input px-3"
                      style={{ fontSize: `${scaled(14)}px` }}
                    >
                      {CIRCLE_CATEGORIES.filter((c) => c !== 'All').map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="circle-max-seats" className="font-semibold" style={{ fontSize: `${scaled(13)}px`, color: theme.inkPrimary }}>
                      Max Seats (2–20)
                    </label>
                    <input
                      id="circle-max-seats"
                      type="number"
                      min={Math.max(2, editingCircle?.seatsTaken ?? 2)}
                      max={20}
                      value={maxSeats}
                      onChange={(e) => setMaxSeats(Math.max(2, Math.min(20, Number(e.target.value) || 6)))}
                      className="sb-input px-3.5"
                      style={{ fontSize: `${scaled(14)}px` }}
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="circle-desc" className="font-semibold" style={{ fontSize: `${scaled(13)}px`, color: theme.inkPrimary }}>
                    What will the group do?
                  </label>
                  <textarea
                    id="circle-desc"
                    required
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe the session format, skill level, and what attendees should bring..."
                    className="sb-input px-3.5"
                    style={{ fontSize: `${scaled(14)}px` }}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="circle-schedule" className="font-semibold" style={{ fontSize: `${scaled(13)}px`, color: theme.inkPrimary }}>
                      Date &amp; Time
                    </label>
                    <input
                      id="circle-schedule"
                      type="datetime-local"
                      required
                      value={scheduledLocal}
                      onChange={(e) => setScheduledLocal(e.target.value)}
                      className="sb-input px-3"
                      style={{ fontSize: `${scaled(13.5)}px` }}
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="circle-duration" className="font-semibold" style={{ fontSize: `${scaled(13)}px`, color: theme.inkPrimary }}>
                      Duration &amp; Format
                    </label>
                    <div className="flex items-center gap-2">
                      <select
                        id="circle-duration"
                        aria-label="Duration in minutes"
                        value={durationMins}
                        onChange={(e) => setDurationMins(Number(e.target.value))}
                        className="sb-input px-2.5 flex-1"
                        style={{ fontSize: `${scaled(13.5)}px` }}
                      >
                        {DURATION_OPTIONS.map((m) => (
                          <option key={m} value={m}>
                            {m} min
                          </option>
                        ))}
                      </select>
                      <select
                        aria-label="Session format"
                        value={mode}
                        onChange={(e) => setMode(e.target.value as SessionMode)}
                        className="sb-input px-2.5 flex-1"
                        style={{ fontSize: `${scaled(13.5)}px` }}
                      >
                        <option value="ONLINE">Online</option>
                        <option value="IN_PERSON">In-Person</option>
                        <option value="BOTH">Online &amp; In-Person</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="font-semibold" style={{ fontSize: `${scaled(13)}px`, color: theme.inkPrimary }}>
                    Inclusive &amp; Accessibility Options
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {CIRCLE_ACCESSIBILITY_OPTIONS.map((tag) => {
                      const active = accessibilityTags.includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          aria-pressed={active}
                          onClick={() => toggleAccessibilityTag(tag)}
                          className="min-h-[40px] px-3.5 rounded-full font-semibold cursor-pointer transition-colors"
                          style={{
                            backgroundColor: active ? theme.brandPrimary : theme.bgSubtle,
                            color: active ? theme.brandPrimaryInk : theme.inkPrimary,
                            border: isHC ? `2px solid ${theme.borderHairline}` : 'none',
                            fontSize: `${scaled(12.5)}px`,
                          }}
                        >
                          {tag}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-2">
                  <AppButton
                    type="button"
                    variant="secondary"
                    onClick={() => setEditorOpen(false)}
                    disabled={saving}
                  >
                    Cancel
                  </AppButton>
                  <AppButton type="submit" disabled={saving}>
                    {saving
                      ? 'Saving...'
                      : editingCircle
                        ? 'Save Changes'
                        : 'Publish Circle'}
                  </AppButton>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
      </Portal>
    </div>
  );
}
