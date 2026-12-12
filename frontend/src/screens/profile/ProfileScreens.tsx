import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Accessibility,
  HelpCircle,
  Languages,
  Bell,
  Bookmark,
  Captions,
  Check,
  ChevronRight,
  CircleMinus,
  Coins,
  Contrast,
  Edit3,
  Globe,
  Lock,
  LogOut,
  Moon,
  Plus,
  Repeat2,
  Shield,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Star,
  Sun,
  Trash2,
  Users,
  UserX,
  WifiOff,
} from 'lucide-react';
import { safetyApi, skillsApi, usersApi } from '../../api/endpoints';
import { ApiError, isSimulatedOffline, setSimulatedOffline } from '../../api/client';
import { NotificationsRowsSkeleton } from '../../components/PageSkeletons';
import {
  AppButton,
  AppText,
  Avatar,
  EmptyState,
  IOSSwitch,
  OfflineBanner,
  LargeTitleHeader,
  NavTextButton,
  TopBar,
} from '../../components/Primitives';
import { SkillCard } from '../../components/SkillCard';
import { HowSwapsWorkSheet } from '../../components/HowSwapsWorkSheet';
import { useConfirm } from '../../components/confirm';
import { useAccessibility } from '../../context/AccessibilityContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  ACCESSIBILITY_OPTIONS as DEFAULT_A11Y_PREFS,
  LANGUAGES as APP_LANGUAGES,
} from '../../constants/catalog';
import type { AppearancePreference } from '../../context/AccessibilityContext';
import type {
  BlockedUser,
  CreditSummary,
  SkillListing,
  TextScale,
} from '../../types/api';
import { formatRelativeTime } from '../../utils/logic';

/* -------------------------------------------------------------------------- */
/* Screen 21: Saved Skills                                                    */
/* -------------------------------------------------------------------------- */
export function SavedSkillsScreen({
  onBack,
  onSelectSkill,
  onExplore,
}: {
  onBack: () => void;
  onSelectSkill: (skill: SkillListing) => void;
  onExplore: () => void;
}) {
  const { theme } = useAccessibility();
  const { showToast } = useToast();
  const [saved, setSaved] = useState<SkillListing[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadSaved = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const list = await skillsApi.getMyBookmarks();
      setSaved(list);
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : 'Unable to load saved skills.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSaved();
  }, [loadSaved]);

  const handleToggleBookmark = async (skillId: string) => {
    try {
      await skillsApi.toggleBookmark(skillId);
      setSaved((prev) => prev.filter((s) => s.id !== skillId));
      showToast('Removed from saved skills', 'info');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to update bookmark.', 'error');
    }
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: theme.bgCanvas }}>
      <TopBar title="Saved Skills" onBack={onBack} />
      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-6 py-5 flex flex-col gap-4">
        {loadError && <OfflineBanner message={loadError} onRetry={() => void loadSaved()} />}
        {loading ? (
          <div className="sb-card p-6 h-44 animate-pulse" />
        ) : saved.length === 0 ? (
          <EmptyState icon={Bookmark}
            title="No saved skills yet"
            description="Bookmark skills from Explore so you can revisit mentors and propose a swap anytime."
            actionLabel="Explore skills"
            onAction={onExplore}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {saved.map((skill) => (
              <SkillCard
                key={skill.id}
                skill={skill}
                onSelect={onSelectSkill}
                showBookmark
                onToggleBookmark={handleToggleBookmark}
              />
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Screen 22: My Profile                                                      */
/* -------------------------------------------------------------------------- */
export function MyProfileScreen({
  onOpenOfferSkill,
  onOpenEditProfile,
  onOpenSavedSkills,
  onOpenCommunityCircles,
  onOpenCredits,
  onOpenAccessibility,
  onOpenLearningPreferences,
  onOpenNotifications,
  onOpenSafety,
  onSignOut,
}: {
  onOpenOfferSkill: () => void;
  onOpenEditProfile: () => void;
  onOpenSavedSkills: () => void;
  onOpenCommunityCircles: () => void;
  onOpenCredits: () => void;
  onOpenAccessibility: () => void;
  onOpenLearningPreferences: () => void;
  onOpenNotifications: () => void;
  onOpenSafety: () => void;
  onSignOut: () => void;
}) {
  const { user, refreshMe } = useAuth();
  const { theme, scaled, settings, appearance } = useAccessibility();
  const isHC = settings.highContrast;
  const isDark = appearance === 'dark';
  const [helpOpen, setHelpOpen] = useState(false);

  useEffect(() => {
    void refreshMe();
  }, [refreshMe]);

  if (!user) return null;

  const menuRows = [
    {
      label: 'Edit Profile',
      sub: 'Skills, bio, languages and listings',
      icon: Edit3,
      bg: '#E6F5F3',
      fg: '#0A6C67',
      onClick: onOpenEditProfile,
    },
    {
      label: 'Saved Skills',
      sub: 'Skills you bookmarked',
      icon: Bookmark,
      bg: '#E6F5F3',
      fg: '#0A6C67',
      onClick: onOpenSavedSkills,
    },
    {
      label: 'Community Circles',
      sub: 'Groups you joined or host',
      icon: Users,
      bg: '#E6F5F3',
      fg: '#0A6C67',
      onClick: onOpenCommunityCircles,
    },
    {
      label: 'Display & Accessibility',
      sub: 'Appearance, text size and motion',
      icon: Accessibility,
      bg: '#E6F5F3',
      fg: '#0A6C67',
      onClick: onOpenAccessibility,
    },
    {
      label: 'Learning Preferences',
      sub: 'Language and communication support',
      icon: Languages,
      bg: '#E6F5F3',
      fg: '#0A6C67',
      onClick: onOpenLearningPreferences,
    },
    {
      label: 'How Swaps Work',
      sub: 'Swaps, credits and verified members',
      icon: HelpCircle,
      bg: '#E6F5F3',
      fg: '#0A6C67',
      onClick: () => setHelpOpen(true),
    },
    {
      label: 'Notifications',
      sub: 'Session alerts and updates',
      icon: Bell,
      bg: '#E6F5F3',
      fg: '#0A6C67',
      onClick: onOpenNotifications,
    },
    {
      label: 'Safety & Blocked Users',
      sub: 'Reports, blocks and guidelines',
      icon: Shield,
      bg: '#ECEEF2',
      fg: '#0F172A',
      onClick: onOpenSafety,
    },
  ];

  return (
    <div className="flex flex-col flex-1" style={{ backgroundColor: theme.bgCanvas }}>
      <LargeTitleHeader
        title="Profile"
        trailing={
          <NavTextButton onClick={onOpenOfferSkill} ariaLabel="Offer a skill">
            Offer skill
          </NavTextButton>
        }
      />

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-5 flex flex-col gap-5">
        <section className="sb-card p-5 flex flex-col gap-4">
          <div className="flex items-center gap-4">
            <Avatar src={user.avatarUrl} name={user.fullName} size={68} />
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <AppText variant="sectionHeader" as="h2">
                  {user.fullName}
                </AppText>
                {user.verified && (
                  <ShieldCheck size={19} style={{ color: theme.brandPrimary }} aria-label="Verified member" />
                )}
              </div>
              <AppText variant="caption" muted>
                {user.city} · {user.languages.join(', ')}
              </AppText>
            </div>
          </div>

          <AppText variant="body">{user.bio}</AppText>

          <div
            className="grid grid-cols-3 gap-2 pt-3 text-center"
            style={{ borderTop: `${theme.borderWidth}px solid ${theme.borderHairline}` }}
          >
            <div>
              <div className="font-editorial font-semibold tabular-nums" style={{ fontSize: `${scaled(22)}px` }}>
                {user.stats.taughtCount}
              </div>
              <AppText variant="caption" muted>
                Taught
              </AppText>
            </div>
            <div>
              <div className="font-editorial font-semibold tabular-nums" style={{ fontSize: `${scaled(22)}px` }}>
                {user.stats.learnedCount}
              </div>
              <AppText variant="caption" muted>
                Learned
              </AppText>
            </div>
            <div>
              <div className="font-editorial font-semibold tabular-nums" style={{ fontSize: `${scaled(22)}px` }}>
                {user.stats.rating > 0 ? (
                      <span className="inline-flex items-center gap-1">
                        {user.stats.rating.toFixed(1)}
                        <Star size={18} fill="currentColor" strokeWidth={0} aria-label="stars" />
                      </span>
                    ) : (
                      '–'
                    )}
              </div>
              <AppText variant="caption" muted>
                {user.stats.rating > 0 ? 'Rating' : 'No rating'}
              </AppText>
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-2">
            <div>
              <div className="flex items-center justify-between gap-2">
                <AppText variant="caption" muted>
                  Skills I teach
                </AppText>
                <NavTextButton onClick={onOpenEditProfile} ariaLabel="Edit your skills">
                  Edit
                </NavTextButton>
              </div>
              {user.teachSkills.length === 0 && (
                <AppText variant="caption" muted>
                  None yet. Add one so people can propose swaps.
                </AppText>
              )}
              <div className="flex flex-wrap gap-1.5 mt-1">
                {user.teachSkills.map((s) => (
                  <span
                    key={s}
                    className="px-3 py-1 rounded-full font-medium"
                    style={{
                      backgroundColor: theme.brandPrimarySoft,
                      color: theme.brandPrimary,
                      fontSize: `${scaled(12)}px`,
                      border: isHC ? '2px solid #000000' : 'none',
                    }}
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <AppText variant="caption" muted>
                Skills I want to learn
              </AppText>
              {user.learnSkills.length === 0 && (
                <AppText variant="caption" muted>
                  None yet. Add goals to get better suggestions.
                </AppText>
              )}
              <div className="flex flex-wrap gap-1.5 mt-1">
                {user.learnSkills.map((s) => (
                  <span
                    key={s}
                    className="px-3 py-1 rounded-full font-medium"
                    style={{
                      backgroundColor: isHC ? '#FFFFFF' : theme.bgSubtle,
                      color: theme.inkPrimary,
                      fontSize: `${scaled(12)}px`,
                      border: isHC ? '2px solid #000000' : 'none',
                    }}
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Credits as a quiet Settings-style row; the Wallet-style card lives on the Credits screen */}
        <section className="sb-card overflow-hidden">
          <button
            type="button"
            onClick={onOpenCredits}
            aria-label={`Skill Credits, ${user.availableCredits} available. Badges and history`}
            className="sb-pressable w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left min-h-[64px] cursor-pointer"
          >
            <div className="flex items-center gap-3.5 min-w-0">
              <div
                className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: isHC ? '#FFFFFF' : isDark ? theme.bgSubtle : '#E6F5F3',
                  color: isHC ? '#000000' : isDark ? theme.brandPrimary : '#0A6C67',
                  border: isHC ? `2px solid ${theme.borderHairline}` : 'none',
                }}
              >
                <Coins size={20} aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="font-semibold" style={{ fontSize: `${scaled(15)}px`, color: theme.inkPrimary }}>
                  Skill Credits
                </div>
                <div style={{ fontSize: `${scaled(13)}px`, color: theme.inkSecondary }}>Badges and history</div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="tabular-nums" style={{ fontSize: `${scaled(17)}px`, color: theme.inkSecondary }}>
                {user.availableCredits}
              </span>
              <ChevronRight size={20} style={{ color: theme.inkSecondary }} aria-hidden="true" />
            </div>
          </button>
        </section>

        {/* iOS-Settings-Style Grouped Menu */}
        <section className="sb-card overflow-hidden flex flex-col">
          {menuRows.map((row, idx) => {
            const Icon = row.icon;
            return (
              <button
                key={row.label}
                type="button"
                onClick={row.onClick}
                className="sb-pressable w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left min-h-[64px] cursor-pointer transition-colors"
                style={{
                  borderTop: idx > 0 ? `${theme.borderWidth}px solid ${theme.borderHairline}` : undefined,
                }}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: isHC ? '#FFFFFF' : isDark ? theme.bgSubtle : row.bg,
                      color: isHC ? '#000000' : isDark ? theme.brandPrimary : row.fg,
                      border: isHC ? `2px solid ${theme.borderHairline}` : 'none',
                    }}
                  >
                    <Icon size={20} aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-semibold" style={{ fontSize: `${scaled(15)}px`, color: theme.inkPrimary }}>
                      {row.label}
                    </div>
                    <div style={{ fontSize: `${scaled(13)}px`, color: theme.inkSecondary }}>
                      {row.sub}
                    </div>
                  </div>
                </div>
                <ChevronRight size={20} style={{ color: theme.inkSecondary }} className="shrink-0" aria-hidden="true" />
              </button>
            );
          })}
        </section>

        <HowSwapsWorkSheet open={helpOpen} onClose={() => setHelpOpen(false)} />

        <button
          type="button"
          onClick={onSignOut}
          className="sb-card sb-pressable w-full min-h-[52px] px-4 flex items-center justify-center gap-2 font-semibold cursor-pointer"
          style={{ color: theme.statusDanger, fontSize: `${scaled(16)}px` }}
        >
          <LogOut size={18} aria-hidden="true" />
          <span>Sign Out</span>
        </button>
      </main>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Screen 23: Edit Profile & Manage My Listings                               */
/* -------------------------------------------------------------------------- */
/** Downscale a picked photo to a small square JPEG data URL so it fits in the profile record. */
function photoToAvatarDataUrl(file: File, size = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const side = Math.min(img.naturalWidth, img.naturalHeight);
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        reject(new Error('Canvas unavailable'));
        return;
      }
      ctx.drawImage(
        img,
        (img.naturalWidth - side) / 2,
        (img.naturalHeight - side) / 2,
        side,
        side,
        0,
        0,
        size,
        size,
      );
      URL.revokeObjectURL(url);
      resolve(canvas.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Unreadable image'));
    };
    img.src = url;
  });
}

const BIO_LIMIT = 160;

export function EditProfileScreen({
  onBack,
  onOpenOfferSkill,
}: {
  onBack: () => void;
  onOpenOfferSkill: () => void;
}) {
  const { user, updateUserLocal } = useAuth();
  const { theme, scaled, settings } = useAccessibility();
  const { showToast } = useToast();
  const confirm = useConfirm();
  const hc = settings.highContrast;
  const fileRef = useRef<HTMLInputElement>(null);

  const initial = useMemo(
    () => ({
      fullName: user?.fullName ?? '',
      city: user?.city ?? '',
      bio: user?.bio ?? '',
      avatarUrl: user?.avatarUrl ?? '',
      languages: user?.languages?.length ? user.languages : ['English'],
      teachSkills: user?.teachSkills ?? [],
      learnSkills: user?.learnSkills ?? [],
    }),
    // Snapshot once: later saves update the user, not the baseline of this visit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const [fullName, setFullName] = useState(initial.fullName);
  const [city, setCity] = useState(initial.city);
  const [bio, setBio] = useState(initial.bio);
  const [avatarUrl, setAvatarUrl] = useState(initial.avatarUrl);
  const [languages, setLanguages] = useState<string[]>(initial.languages);
  // What you teach and want to learn drive every match, so they stay editable after onboarding
  const [teachSkills, setTeachSkills] = useState<string[]>(initial.teachSkills);
  const [learnSkills, setLearnSkills] = useState<string[]>(initial.learnSkills);
  const [myListings, setMyListings] = useState<SkillListing[]>([]);
  const [saving, setSaving] = useState(false);

  // Languages from the catalog plus any custom ones already on the profile.
  const languageOptions = useMemo(
    () => [...APP_LANGUAGES, ...initial.languages.filter((l) => !(APP_LANGUAGES as readonly string[]).includes(l))],
    [initial.languages],
  );

  const dirty =
    fullName.trim() !== initial.fullName ||
    city.trim() !== initial.city ||
    bio.trim() !== initial.bio ||
    avatarUrl !== initial.avatarUrl ||
    languages.slice().sort().join('|') !== initial.languages.slice().sort().join('|') ||
    teachSkills.join('|') !== initial.teachSkills.join('|') ||
    learnSkills.join('|') !== initial.learnSkills.join('|');
  const canSave = dirty && fullName.trim().length > 0 && languages.length > 0 && !saving;

  const loadData = useCallback(async () => {
    try {
      const res = await usersApi.getMe();
      setMyListings(res.skillListings);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to load your listings.', 'error');
    }
  }, [showToast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleCancel = async () => {
    if (dirty) {
      const ok = await confirm({
        header: 'Discard your changes?',
        confirmLabel: 'Discard changes',
        cancelLabel: 'Keep editing',
        destructive: true,
      });
      if (!ok) return;
    }
    onBack();
  };

  // While there are unsaved edits, an edge swipe or the Android back button must
  // not leave silently: disable the outlet swipe and route back through Cancel.
  const rootRef = useRef<HTMLDivElement>(null);
  const cancelRef = useRef<() => void>(() => {});
  cancelRef.current = () => void handleCancel();
  useEffect(() => {
    if (!dirty) return;
    const outlet = rootRef.current?.closest('ion-router-outlet') as (HTMLElement & { swipeGesture?: boolean }) | null;
    const prevSwipe = outlet?.swipeGesture;
    if (outlet) outlet.swipeGesture = false;
    const onBackButton = (ev: Event) =>
      (ev as CustomEvent<{ register: (priority: number, handler: () => void) => void }>).detail.register(100, () => cancelRef.current());
    document.addEventListener('ionBackButton', onBackButton);
    return () => {
      if (outlet) outlet.swipeGesture = prevSwipe ?? true;
      document.removeEventListener('ionBackButton', onBackButton);
    };
  }, [dirty]);

  const handleDone = async () => {
    if (!canSave) return;
    setSaving(true);
    try {
      const res = await usersApi.updateMe({
        fullName: fullName.trim(),
        city: city.trim(),
        bio: bio.trim(),
        languages,
        teachSkills,
        learnSkills,
        ...(avatarUrl !== initial.avatarUrl ? { avatarUrl } : {}),
      });
      updateUserLocal(res.user);
      showToast('Profile saved', 'success');
      onBack();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to save profile.', 'error');
      setSaving(false);
    }
  };

  const handlePickPhoto = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setAvatarUrl(await photoToAvatarDataUrl(file));
    } catch {
      showToast('That photo could not be read. Try another one.', 'error');
    }
  };

  const toggleLanguage = (lang: string) =>
    setLanguages((prev) => (prev.includes(lang) ? prev.filter((l) => l !== lang) : [...prev, lang]));

  const handleToggleActive = async (listing: SkillListing) => {
    try {
      const updated = await skillsApi.update(listing.id, { isActive: !listing.isActive });
      setMyListings((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      showToast(updated.isActive ? 'Listing is back in Explore' : 'Listing paused', 'info');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to update listing.', 'error');
    }
  };

  const handleDelete = async (listing: SkillListing) => {
    const ok = await confirm({
      header: `Delete “${listing.title}”?`,
      message: 'Listings with past sessions are paused instead, to keep your history.',
      confirmLabel: 'Delete listing',
      destructive: true,
    });
    if (!ok) return;
    try {
      const res = (await skillsApi.remove(listing.id)) as {
        deleted?: boolean;
        archived?: boolean;
        message?: string;
      };
      if (res?.archived) {
        setMyListings((prev) =>
          prev.map((item) => (item.id === listing.id ? { ...item, isActive: false } : item)),
        );
        showToast(res.message ?? 'Listing paused to preserve session history.', 'info');
      } else {
        setMyListings((prev) => prev.filter((item) => item.id !== listing.id));
        showToast('Listing deleted', 'info');
      }
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to delete listing.', 'error');
    }
  };

  const separator = `${hc ? 2 : 0.5}px solid ${hc ? '#000000' : theme.borderHairline}`;
  const group: React.CSSProperties = {
    backgroundColor: theme.bgSurface,
    border: hc ? '2px solid #000000' : 'none',
  };
  const body = `${scaled(17)}px`;
  const sectionLabel = (text: string, trailing?: React.ReactNode) => (
    <div className="flex items-center justify-between px-4 min-h-[28px]">
      <h2
        className="uppercase"
        style={{ fontSize: `${Math.min(scaled(13), 17)}px`, color: theme.inkSecondary, letterSpacing: '0.02em' }}
      >
        {text}
      </h2>
      {trailing}
    </div>
  );
  const footnote = (text: string) => (
    <p className="px-4" style={{ fontSize: `${scaled(13)}px`, color: theme.inkSecondary }}>
      {text}
    </p>
  );

  // An inset-grouped list of skills: remove with the minus button, add from the last row (Return adds)
  const skillSection = (
    id: string,
    title: string,
    items: string[],
    setItems: React.Dispatch<React.SetStateAction<string[]>>,
    placeholder: string,
    note: string,
  ) => (
    <section className="flex flex-col gap-2" aria-labelledby={`${id}-title`}>
      <div id={`${id}-title`}>{sectionLabel(title)}</div>
      <ul className="rounded-2xl overflow-hidden" style={group}>
        {items.map((skill, i) => (
          <li key={skill} className="pl-2 flex items-center gap-1" style={{ borderTop: i === 0 ? 'none' : separator }}>
            <button
              type="button"
              onClick={() => setItems((prev) => prev.filter((x) => x !== skill))}
              aria-label={`Remove ${skill}`}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer"
              style={{ color: theme.statusDanger }}
            >
              <CircleMinus size={22} fill={hc ? 'none' : 'currentColor'} color={hc ? '#000000' : '#FFFFFF'} strokeWidth={hc ? 2 : 2.25} aria-hidden="true" />
            </button>
            <span className="flex-1 min-w-0 pr-4 py-2.5" style={{ fontSize: body, color: theme.inkPrimary }}>
              {skill}
            </span>
          </li>
        ))}
        <li className="pl-4 flex items-center gap-3" style={{ borderTop: items.length ? separator : 'none' }}>
          <Plus size={20} aria-hidden="true" style={{ color: hc ? '#000000' : theme.brandPrimary }} className="shrink-0" />
          <input
            id={id}
            aria-label={`Add to ${title.toLowerCase()}`}
            placeholder={items.length ? 'Add another' : placeholder}
            enterKeyHint="done"
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return;
              e.preventDefault();
              const value = e.currentTarget.value.trim().replace(/\s+/g, ' ');
              if (!value) return;
              setItems((prev) => (prev.some((x) => x.toLowerCase() === value.toLowerCase()) ? prev : [...prev, value]));
              e.currentTarget.value = '';
            }}
            onBlur={(e) => {
              const value = e.currentTarget.value.trim().replace(/\s+/g, ' ');
              if (!value) return;
              setItems((prev) => (prev.some((x) => x.toLowerCase() === value.toLowerCase()) ? prev : [...prev, value]));
              e.currentTarget.value = '';
            }}
            maxLength={60}
            className="flex-1 min-w-0 min-h-[44px] pr-4 bg-transparent outline-none"
            style={{ fontSize: body, color: theme.inkPrimary }}
          />
        </li>
      </ul>
      {footnote(note)}
    </section>
  );
  const fieldRow = (
    id: string,
    label: string,
    value: string,
    onChange: (v: string) => void,
    opts: { first?: boolean; placeholder?: string; autoComplete?: string } = {},
  ) => (
    <div
      className="flex items-center gap-3 pl-4"
      style={{ borderTop: opts.first ? 'none' : undefined }}
    >
      <label
        htmlFor={id}
        className="shrink-0 w-24"
        style={{ fontSize: body, color: theme.inkPrimary }}
      >
        {label}
      </label>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={opts.placeholder}
        autoComplete={opts.autoComplete}
        className="flex-1 min-w-0 min-h-[44px] py-2.5 pr-4 bg-transparent outline-none"
        style={{
          fontSize: body,
          color: theme.inkPrimary,
          borderTop: opts.first ? 'none' : separator,
        }}
      />
    </div>
  );

  return (
    <div ref={rootRef} className="min-h-screen flex flex-col" style={{ backgroundColor: theme.bgCanvas }}>
      <TopBar
        title="Edit Profile"
        leftAction={<NavTextButton onClick={() => void handleCancel()}>Cancel</NavTextButton>}
        rightAction={
          <span style={{ opacity: canSave ? 1 : 0.4 }}>
            <NavTextButton onClick={() => void handleDone()} emphasized ariaLabel={saving ? 'Saving' : 'Done'}>
              {saving ? 'Saving…' : 'Done'}
            </NavTextButton>
          </span>
        }
      />
      <main className="flex-1 w-full max-w-2xl mx-auto px-4 sm:px-6 py-5 flex flex-col gap-7">
        {/* Photo */}
        <div className="flex flex-col items-center gap-1">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="sb-pressable rounded-full cursor-pointer"
            aria-label="Change profile photo"
          >
            <Avatar src={avatarUrl || undefined} name={fullName || 'You'} size={96} />
          </button>
          <NavTextButton onClick={() => fileRef.current?.click()}>
            {avatarUrl ? 'Edit Photo' : 'Add Photo'}
          </NavTextButton>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => void handlePickPhoto(e)}
          />
        </div>

        {/* Name & city */}
        <section className="flex flex-col gap-2">
          <div className="rounded-2xl overflow-hidden" style={group}>
            {fieldRow('edit-name', 'Name', fullName, setFullName, { first: true, autoComplete: 'name' })}
            {fieldRow('edit-city', 'City', city, setCity, { placeholder: 'Optional', autoComplete: 'address-level2' })}
          </div>
        </section>

        {/* Bio */}
        <section className="flex flex-col gap-2">
          {sectionLabel('About')}
          <div className="rounded-2xl overflow-hidden" style={group}>
            <label htmlFor="edit-bio" className="sr-only">
              Bio
            </label>
            <textarea
              id="edit-bio"
              rows={3}
              maxLength={BIO_LIMIT}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="What you teach, what you want to learn"
              className="w-full px-4 py-3 bg-transparent outline-none resize-none"
              style={{ fontSize: body, color: theme.inkPrimary }}
            />
          </div>
          {footnote(`${BIO_LIMIT - bio.length} characters left`)}
        </section>

        {skillSection('edit-teach', 'Skills I teach', teachSkills, setTeachSkills, 'e.g. Python, guitar, baking', 'Shown on your profile. Others can propose a swap for these.')}
        {skillSection('edit-learn', 'Skills I want to learn', learnSkills, setLearnSkills, 'e.g. Figma, Urdu calligraphy', 'Explore uses these to suggest skills and swaps for you.')}

        {/* Languages */}
        <section className="flex flex-col gap-2">
          {sectionLabel('Languages you speak')}
          <ul className="rounded-2xl overflow-hidden" style={group}>
            {languageOptions.map((lang, i) => {
              const on = languages.includes(lang);
              return (
                <li key={lang} className="pl-4">
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={on}
                    onClick={() => toggleLanguage(lang)}
                    className="w-full min-h-[44px] pr-4 flex items-center justify-between gap-3 text-left cursor-pointer"
                    style={{ borderTop: i === 0 ? 'none' : separator }}
                  >
                    <span style={{ fontSize: body, color: theme.inkPrimary }}>{lang}</span>
                    {on && (
                      <Check
                        size={20}
                        strokeWidth={2.5}
                        aria-hidden="true"
                        style={{ color: hc ? '#0B4642' : theme.brandPrimary }}
                      />
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
          {footnote(
            languages.length === 0
              ? 'Choose at least one language.'
              : 'Learners can filter mentors by language.',
          )}
        </section>

        {/* Listings */}
        <section className="flex flex-col gap-2">
          {sectionLabel(
            `My listings${myListings.length ? ` (${myListings.length})` : ''}`,
            <NavTextButton onClick={onOpenOfferSkill} ariaLabel="Add a listing">
              <span className="inline-flex items-center gap-1">
                <Plus size={18} aria-hidden="true" /> Add
              </span>
            </NavTextButton>,
          )}
          {myListings.length === 0 ? (
            <EmptyState icon={Sparkles}
              title="You haven't offered a skill yet"
              description="Share a practical skill you enjoy to start earning credits and helping neighbors."
              actionLabel="Offer a skill"
              onAction={onOpenOfferSkill}
            />
          ) : (
            <>
              <ul className="rounded-2xl overflow-hidden" style={group}>
                {myListings.map((listing, i) => (
                  <li key={listing.id} className="pl-4">
                    <div
                      className="min-h-[60px] py-2.5 pr-2 flex items-center gap-2"
                      style={{ borderTop: i === 0 ? 'none' : separator }}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="truncate" style={{ fontSize: body, color: theme.inkPrimary }}>
                          {listing.title}
                        </div>
                        <div style={{ fontSize: `${scaled(13)}px`, color: theme.inkSecondary }}>
                          {listing.isActive ? 'Shown in Explore' : 'Paused'} · {listing.durationMins} min
                        </div>
                      </div>
                      <IOSSwitch
                        checked={listing.isActive}
                        onChange={() => void handleToggleActive(listing)}
                        ariaLabel={`Show ${listing.title} in Explore`}
                      />
                      <button
                        type="button"
                        aria-label={`Delete ${listing.title}`}
                        onClick={() => void handleDelete(listing)}
                        className="sb-pressable min-w-[44px] min-h-[44px] flex items-center justify-center rounded-full cursor-pointer"
                        style={{ color: theme.statusDanger }}
                      >
                        <Trash2 size={19} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
              {footnote('Paused listings stay on your profile but are hidden from Explore and Search.')}
            </>
          )}
        </section>
      </main>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Screen 24: Accessibility & Display Settings (Live Preview Card)            */
/* -------------------------------------------------------------------------- */
const TEXT_SCALES: { value: TextScale; label: string; sample: string }[] = [
  { value: 1.0, label: 'Default', sample: 'Aa' },
  { value: 1.2, label: 'Large', sample: 'Aa' },
  { value: 1.4, label: 'Larger', sample: 'Aa' },
];

export function LearningPreferencesScreen({ onBack }: { onBack: () => void }) {
  const { settings, theme, scaled, updateSettings } = useAccessibility();
  const togglePref = (pref: string) => {
    const exists = settings.defaultCommPrefs.includes(pref);
    const next = exists
      ? settings.defaultCommPrefs.filter((p) => p !== pref)
      : [...settings.defaultCommPrefs, pref];
    void updateSettings({ defaultCommPrefs: next });
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: theme.bgCanvas }}>
      <TopBar title="Learning Preferences" onBack={onBack} />
      <main className="flex-1 w-full max-w-2xl mx-auto px-4 sm:px-6 py-5 pb-12 flex flex-col gap-5">
        <p className="px-1" style={{ fontSize: `${scaled(15)}px`, color: theme.inkSecondary }}>
          Used to suggest mentors and to tell them how you like to learn.
        </p>
        {/* Language & Communication Support (Native Pills, No Browser <select>) */}
        <section className="sb-card p-5 flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <AppText variant="cardTitle" as="h2">
              Languages you learn in
            </AppText>
            <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Preferred learning language">
              {APP_LANGUAGES.map((lang) => {
                const selected = settings.appLanguage === lang;
                return (
                  <button
                    key={lang}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => void updateSettings({ appLanguage: lang })}
                    className="sb-pressable inline-flex items-center gap-1.5 min-h-[44px] px-4 rounded-full font-semibold cursor-pointer"
                    style={{
                      backgroundColor: selected ? theme.brandPrimary : theme.bgCanvas,
                      color: selected ? theme.brandPrimaryInk : theme.inkPrimary,
                      border: `${theme.borderWidth}px solid ${selected ? theme.brandPrimary : theme.borderHairline}`,
                      fontSize: `${scaled(13)}px`,
                    }}
                  >
                    {selected && <Check size={14} aria-hidden="true" />}
                    <span>{lang}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div
            className="pt-4 flex flex-col gap-2"
            style={{ borderTop: `${theme.borderWidth}px solid ${theme.borderHairline}` }}
          >
            <AppText variant="cardTitle" as="h3">
              How you like sessions to run
            </AppText>
            <div className="flex flex-wrap gap-2">
              {DEFAULT_A11Y_PREFS.map((pref) => {
                const selected = settings.defaultCommPrefs.includes(pref);
                return (
                  <button
                    key={pref}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => togglePref(pref)}
                    className="sb-pressable inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-full font-medium cursor-pointer"
                    style={{
                      backgroundColor: selected ? theme.brandPrimary : theme.bgCanvas,
                      color: selected ? theme.brandPrimaryInk : theme.inkPrimary,
                      border: `${theme.borderWidth}px solid ${selected ? theme.brandPrimary : theme.borderHairline}`,
                      fontSize: `${scaled(13)}px`,
                    }}
                  >
                    {selected && <Check size={14} aria-hidden="true" />}
                    <span>{pref}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

      </main>
    </div>
  );
}

export function AccessibilitySettingsScreen({ onBack }: { onBack: () => void }) {
  const { settings, appearancePref, setAppearancePreference, theme, scaled, updateSettings } =
    useAccessibility();
  const { showToast } = useToast();
  const [offlineSim, setOfflineSim] = useState(isSimulatedOffline());

  const appearanceOptions: {
    mode: AppearancePreference;
    label: string;
    desc: string;
    icon: React.ComponentType<{ size?: number }>;
    previewBg: string;
    previewCard: string;
    previewAccent: string;
    previewInk: string;
  }[] = [
    {
      mode: 'system',
      label: 'Automatic',
      desc: 'Matches your device',
      icon: Smartphone,
      previewBg: 'linear-gradient(90deg, #F5F6F8 50%, #0D0F0E 50%)',
      previewCard: '#FFFFFF',
      previewAccent: '#0A6C67',
      previewInk: '#0F172A',
    },
    {
      mode: 'light',
      label: 'Light',
      desc: 'Always light',
      icon: Sun,
      previewBg: '#F5F6F8',
      previewCard: '#FFFFFF',
      previewAccent: '#0A6C67',
      previewInk: '#0F172A',
    },
    {
      mode: 'dark',
      label: 'Dark',
      desc: 'Always dark',
      icon: Moon,
      previewBg: '#0D0F0E',
      previewCard: '#161918',
      previewAccent: '#14B8A6',
      previewInk: '#F8FAFC',
    },
    {
      mode: 'high-contrast',
      label: 'High Contrast',
      desc: 'Strongest legibility',
      icon: Contrast,
      previewBg: '#FFFFFF',
      previewCard: '#FFFFFF',
      previewAccent: '#0B4642',
      previewInk: '#000000',
    },
  ];

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: theme.bgCanvas }}>
      <TopBar title="Display & Accessibility" onBack={onBack} />
      <main className="flex-1 w-full max-w-2xl mx-auto px-4 sm:px-6 py-5 pb-12 flex flex-col gap-5">
        {/* iOS-Style Visual Appearance Picker */}
        <section className="sb-card p-5 flex flex-col gap-3.5">
          <div>
            <AppText variant="cardTitle" as="h2">
              Appearance
            </AppText>
            <AppText variant="caption" muted>
              Automatic follows your device's dark mode and contrast settings.
            </AppText>
          </div>
          <div className="grid grid-cols-2 gap-2.5" role="radiogroup" aria-label="App appearance">
            {appearanceOptions.map((opt) => {
              const selected = appearancePref === opt.mode;
              const Icon = opt.icon;
              return (
                <button
                  key={opt.mode}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => {
                    void setAppearancePreference(opt.mode);
                  }}
                  className="sb-pressable flex flex-col items-center gap-2 p-2.5 rounded-2xl cursor-pointer text-center"
                  style={{
                    backgroundColor: selected ? theme.brandPrimarySoft : theme.bgCanvas,
                    border: `2px solid ${selected ? theme.brandPrimary : theme.borderHairline}`,
                  }}
                >
                  {/* Mini iOS Device Theme Preview */}
                  <div
                    className="w-full h-14 rounded-xl p-2 flex flex-col justify-between overflow-hidden"
                    style={{
                      background: opt.previewBg,
                      border: opt.mode === 'high-contrast' ? '2px solid #000000' : '1px solid rgba(128,128,128,0.2)',
                    }}
                  >
                    <div className="flex items-center justify-between" style={{ color: opt.previewInk }}>
                      <span className="w-7 h-1.5 rounded-full" style={{ backgroundColor: opt.previewAccent }} />
                      <Icon size={12} />
                    </div>
                    <div
                      className="w-full h-5 rounded-md"
                      style={{
                        backgroundColor: opt.previewCard,
                        border: opt.mode === 'high-contrast' ? '1.5px solid #000000' : '1px solid rgba(128,128,128,0.18)',
                      }}
                    />
                  </div>
                  <div className="flex flex-col items-center">
                    <span className="font-semibold leading-tight" style={{ fontSize: `${scaled(13)}px`, color: theme.inkPrimary }}>
                      {opt.label}
                    </span>
                    <span className="leading-tight" style={{ fontSize: `${scaled(12)}px`, color: theme.inkSecondary }}>
                      {opt.desc}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Typography & Motion Controls (Native iOS Switches) */}
        <section className="sb-card p-5 flex flex-col gap-4">
          <div className="flex flex-col gap-2.5">
            <AppText variant="cardTitle" as="h2">
              Text Size
            </AppText>
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Text size scale">
              {TEXT_SCALES.map((opt) => {
                const selected = settings.textScale === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => void updateSettings({ textScale: opt.value })}
                    className="sb-pressable min-h-[54px] px-2 py-2 rounded-xl font-semibold flex flex-col items-center justify-center gap-0.5 cursor-pointer"
                    style={{
                      backgroundColor: selected ? theme.brandPrimary : theme.bgCanvas,
                      color: selected ? theme.brandPrimaryInk : theme.inkPrimary,
                      border: `${theme.borderWidth}px solid ${selected ? theme.brandPrimary : theme.borderHairline}`,
                      fontSize: `${scaled(12.5)}px`,
                    }}
                  >
                    <span style={{ fontSize: `${Math.round(14 * opt.value)}px`, lineHeight: 1.1 }}>Aa</span>
                    <span className="opacity-90">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div
            className="pt-4 flex items-center justify-between gap-4"
            style={{ borderTop: `${theme.borderWidth}px solid ${theme.borderHairline}` }}
          >
            <div className="min-w-0">
              <AppText variant="cardTitle" as="h2">
                Reduce Motion
              </AppText>
              <AppText variant="caption" muted>
                Minimize screen slides, spring sheets, and splash animations.
              </AppText>
            </div>
            <IOSSwitch
              checked={settings.reduceMotion}
              onChange={(next) => void updateSettings({ reduceMotion: next })}
              ariaLabel="Toggle Reduce Motion"
            />
          </div>
        </section>

        {/* Developer-only: simulate offline to check the recovery banners */}
        {/* Enable with localStorage.setItem('skillbridge_dev_tools', '1') */}
        {window.localStorage.getItem('skillbridge_dev_tools') === '1' && (
        <section className="sb-card p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
              style={{ backgroundColor: theme.statusWarningBg, color: theme.statusWarning }}
            >
              <WifiOff size={18} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <AppText variant="cardTitle" as="h3">
                Offline Resilience Preview
              </AppText>
              <AppText variant="caption" muted>
                Simulate offline mode to test graceful recovery banners.
              </AppText>
            </div>
          </div>
          <IOSSwitch
            checked={offlineSim}
            onChange={(next) => {
              setSimulatedOffline(next);
              setOfflineSim(next);
              showToast(next ? 'Offline preview enabled' : 'Back online', 'info');
            }}
            ariaLabel="Toggle Offline Resilience Preview"
          />
        </section>
        )}
      </main>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Screen 25: Safety, Report & Blocked Users                                  */
/* -------------------------------------------------------------------------- */
const REPORT_REASONS = [
  'Harassment or disrespectful messages',
  'No-show or unreliable scheduling',
  'Off-platform payment solicitation',
  'Inappropriate or unsafe behavior',
  'Other safety concern',
];

export function SafetyCenterScreen({
  targetUserId,
  targetUserName,
  onBack,
}: {
  targetUserId?: string;
  targetUserName?: string;
  onBack: () => void;
}) {
  const { theme, scaled } = useAccessibility();
  const { showToast } = useToast();
  const [blocks, setBlocks] = useState<BlockedUser[]>([]);
  const [reason, setReason] = useState(REPORT_REASONS[0]);
  const [details, setDetails] = useState('');
  const [alsoBlock, setAlsoBlock] = useState(true);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const loadBlocks = useCallback(async () => {
    try {
      const list = await safetyApi.getBlocks();
      setBlocks(list);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to load blocked users.', 'error');
    }
  }, [showToast]);

  useEffect(() => {
    void loadBlocks();
  }, [loadBlocks]);

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetUserId) return;
    setSubmitting(true);
    try {
      await safetyApi.report({
        reportedUserId: targetUserId,
        reason,
        details: details.trim() || undefined,
        alsoBlock,
      });
      setSubmitted(true);
      showToast('Report submitted privately.', 'success');
      await loadBlocks();
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to submit report.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUnblock = async (uid: string) => {
    try {
      await safetyApi.unblockUser(uid);
      setBlocks((prev) => prev.filter((b) => b.id !== uid));
      showToast('Member unblocked.', 'info');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to unblock user.', 'error');
    }
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: theme.bgCanvas }}>
      <TopBar title="Safety & Privacy" onBack={onBack} />
      <main className="flex-1 w-full max-w-2xl mx-auto px-4 sm:px-6 py-5 flex flex-col gap-5">
        {targetUserId && (
          <form onSubmit={handleSubmitReport} className="sb-card p-5 flex flex-col gap-4">
            <AppText variant="sectionHeader" as="h2">
              Report {targetUserName ?? 'Member'}
            </AppText>
            <AppText variant="body" muted>
              Your report is private. Our community team reviews every concern promptly.
            </AppText>

            {submitted ? (
              <div
                role="status"
                className="p-4 rounded-xl font-semibold"
                style={{
                  backgroundColor: theme.statusSuccessBg,
                  color: theme.statusSuccess,
                  fontSize: `${scaled(14)}px`,
                }}
              >
                ✓ Report submitted privately. {alsoBlock ? `${targetUserName ?? 'User'} has also been blocked.` : ''}
              </div>
            ) : (
              <>
                <div className="flex flex-col gap-2" role="radiogroup" aria-label="Reason for report">
                  {REPORT_REASONS.map((r) => {
                    const selected = reason === r;
                    return (
                      <button
                        key={r}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        onClick={() => setReason(r)}
                        className="min-h-[48px] px-4 py-2.5 rounded-xl text-left font-medium cursor-pointer"
                        style={{
                          backgroundColor: selected ? theme.brandPrimarySoft : theme.bgSurface,
                          color: selected ? theme.brandPrimary : theme.inkPrimary,
                          border: `${theme.borderWidth}px solid ${selected ? theme.brandPrimary : theme.borderHairline}`,
                          fontSize: `${scaled(14)}px`,
                        }}
                      >
                        {r}
                      </button>
                    );
                  })}
                </div>

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="safety-details" className="font-semibold" style={{ fontSize: `${scaled(14)}px` }}>
                    Additional details (Optional)
                  </label>
                  <textarea
                    id="safety-details"
                    rows={3}
                    value={details}
                    onChange={(e) => setDetails(e.target.value)}
                    placeholder="Share context so we can take action…"
                    className="sb-input w-full px-4 py-3"
                    style={{ fontSize: `${scaled(14)}px` }}
                  />
                </div>

                <div className="flex items-center justify-between gap-3 py-1 min-h-[48px]">
                  <span style={{ fontSize: `${scaled(14)}px`, color: theme.inkPrimary }}>
                    Also block {targetUserName ?? 'this user'} from messaging or viewing my listings
                  </span>
                  <IOSSwitch
                    checked={alsoBlock}
                    onChange={setAlsoBlock}
                    ariaLabel={`Also block ${targetUserName ?? 'this user'}`}
                  />
                </div>

                <AppButton type="submit" variant="danger" fullWidth disabled={submitting}>
                  {submitting ? 'Submitting Report…' : 'Submit Private Report'}
                </AppButton>
              </>
            )}
          </form>
        )}

        <section className="sb-card p-5 flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <UserX size={20} style={{ color: theme.brandPrimary }} aria-hidden="true" />
            <AppText variant="sectionHeader" as="h2">
              Blocked Users ({blocks.length})
            </AppText>
          </div>

          {blocks.length === 0 ? (
            <AppText variant="body" muted>
              You have not blocked anyone. Blocked members cannot message you or appear in your Explore feed.
            </AppText>
          ) : (
            <div className="flex flex-col">
              {blocks.map((b, idx) => (
                <div
                  key={b.id}
                  className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                  style={{
                    borderTop:
                      idx > 0 ? `${theme.borderWidth}px solid ${theme.borderHairline}` : undefined,
                  }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar src={b.avatarUrl} name={b.fullName} size={40} />
                    <div className="min-w-0">
                      <div className="font-semibold truncate" style={{ fontSize: `${scaled(14)}px` }}>
                        {b.fullName}
                      </div>
                      <AppText variant="caption" muted>
                        Blocked {formatRelativeTime(b.blockedAt)}
                      </AppText>
                    </div>
                  </div>
                  <AppButton variant="secondary" onClick={() => void handleUnblock(b.id)}>
                    Unblock
                  </AppButton>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="sb-card p-5 flex flex-col gap-2.5">
          <AppText variant="sectionHeader" as="h2">
            Community Safety Tips
          </AppText>
          <ul className="list-disc pl-5 flex flex-col gap-1.5" style={{ fontSize: `${scaled(14)}px`, color: theme.inkSecondary }}>
            <li>Keep session planning inside SkillBridge chat until you feel comfortable.</li>
            <li>For in-person sessions, always meet in welcoming public spaces like libraries or cafes.</li>
            <li>SkillBridge is completely community-driven — never pay money for a session.</li>
          </ul>
        </section>
      </main>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Screen 31: Community Impact & Skill Credits                                */
/* -------------------------------------------------------------------------- */
export function SkillCreditsScreen({ onBack }: { onBack: () => void }) {
  // Credits granted at sign-up are not in the ledger; show them so the balance adds up
  const welcomeCredits = (sum: { availableCredits: number; totalEarned: number; totalSpent: number } | null) =>
    sum ? Math.max(0, sum.availableCredits - sum.totalEarned + sum.totalSpent) : 0;
  const { theme, scaled, settings } = useAccessibility();
  const hc = settings.highContrast;
  const [summary, setSummary] = useState<CreditSummary | null>(null);
  const startingCredits = welcomeCredits(summary);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadCredits = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await usersApi.getMyCredits();
      setSummary(data);
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : 'Unable to load skill credits.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadCredits();
  }, [loadCredits]);

  const badgeIcon = (icon: CreditSummary['badges'][number]['icon']) => {
    if (icon === 'swap') return Repeat2;
    if (icon === 'captions') return Captions;
    if (icon === 'star') return Star;
    return Globe;
  };

  const formatCreditDate = (raw: string) => {
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return raw;
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const groupedBorder = (i: number) =>
    i === 0 ? 'none' : `${hc ? 2 : 0.5}px solid ${hc ? '#000000' : theme.borderHairline}`;
  const sectionLabel = (text: string) => (
    <h2
      className="px-4 uppercase"
      style={{ fontSize: `${Math.min(scaled(13), 17)}px`, color: theme.inkSecondary, letterSpacing: '0.02em' }}
    >
      {text}
    </h2>
  );

  const earnedCount = summary?.badges.filter((b) => b.earned).length ?? 0;

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: theme.bgCanvas }}>
      <TopBar title="Skill Credits" onBack={onBack} />
      <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-5 flex flex-col gap-7">
        {loading ? (
          <div className="flex flex-col gap-4" aria-busy="true">
            <div className="sb-skeleton h-44 w-full rounded-3xl" />
            <NotificationsRowsSkeleton count={4} />
          </div>
        ) : !summary ? (
          <OfflineBanner
            message={loadError ?? 'Unable to load skill credits.'}
            onRetry={() => void loadCredits()}
          />
        ) : (
          <>
            {/* Wallet-style balance card */}
            <section
              className="relative overflow-hidden rounded-3xl p-5 flex flex-col gap-6"
              style={
                hc
                  ? { backgroundColor: '#FFFFFF', border: '2px solid #000000', color: '#000000' }
                  : {
                      background: 'linear-gradient(140deg, #0E7F79 0%, #0A6C67 45%, #074B48 100%)',
                      color: '#FFFFFF',
                      boxShadow: 'var(--sb-shadow-float)',
                    }
              }
              aria-label={`${summary.availableCredits} Skill Credits available`}
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="font-semibold" style={{ fontSize: `${Math.min(scaled(15), 19)}px` }}>
                    Skill Credits
                  </span>
                </div>
                <Coins size={22} aria-hidden="true" style={{ opacity: hc ? 1 : 0.85 }} />
              </div>
              <div>
                <div
                  className="font-semibold tabular-nums"
                  style={{ fontSize: `${scaled(48)}px`, lineHeight: 1, letterSpacing: '-0.02em' }}
                >
                  {summary.availableCredits}
                </div>
                <div className="mt-1.5" style={{ fontSize: `${scaled(13)}px`, opacity: hc ? 1 : 0.85 }}>
                  {summary.heldCredits
                    ? `available · ${summary.heldCredits} held for booked sessions`
                    : 'available · 1 credit per session'}
                </div>
              </div>
              <div
                className="grid grid-cols-3 pt-3"
                style={{ borderTop: hc ? '2px solid #000000' : '0.5px solid rgba(255,255,255,0.28)' }}
                aria-label={`${startingCredits} welcome, plus ${summary.totalEarned} earned, minus ${summary.totalSpent} spent`}
              >
                {[
                  { label: 'Welcome', value: `${startingCredits}` },
                  { label: 'Earned', value: `+${summary.totalEarned}` },
                  { label: 'Spent', value: `−${summary.totalSpent}` },
                ].map((s) => (
                  <div key={s.label}>
                    <div className="font-semibold tabular-nums" style={{ fontSize: `${scaled(17)}px` }}>
                      {s.value}
                    </div>
                    <div style={{ fontSize: `${scaled(12)}px`, opacity: hc ? 1 : 0.8 }}>{s.label}</div>
                  </div>
                ))}
              </div>
            </section>
            <p className="-mt-4 px-4" style={{ fontSize: `${scaled(13)}px`, color: theme.inkSecondary }}>
              Teach a session to earn a credit. Spend one to learn anything. No fees.
            </p>

            {/* Awards grid */}
            <section className="flex flex-col gap-2">
              <div className="flex items-baseline justify-between pr-4">
                {sectionLabel('Badges')}
                <span style={{ fontSize: `${Math.min(scaled(13), 17)}px`, color: theme.inkSecondary }}>
                  {earnedCount} of {summary.badges.length}
                </span>
              </div>
              <ul
                className="rounded-2xl grid grid-cols-2 gap-y-5 px-2 py-5"
                style={{ backgroundColor: theme.bgSurface, border: hc ? '2px solid #000000' : 'none' }}
              >
                {summary.badges.map((badge) => {
                  const Icon = badgeIcon(badge.icon);
                  const on = badge.earned;
                  return (
                    <li
                      key={badge.id}
                      className="flex flex-col items-center text-center gap-2 px-2"
                      aria-label={`${badge.title}, ${on ? 'earned' : 'locked'}. ${badge.description}`}
                    >
                      <div className="relative" aria-hidden="true">
                        <div
                          className="w-[72px] h-[72px] rounded-full flex items-center justify-center"
                          style={
                            on
                              ? hc
                                ? { backgroundColor: '#0B4642', color: '#FFFFFF', border: '2px solid #000000' }
                                : {
                                    background: 'linear-gradient(160deg, #17A89B 0%, #0A6C67 60%, #075551 100%)',
                                    color: '#FFFFFF',
                                    boxShadow: `inset 0 1.5px 0 rgba(255,255,255,0.35), inset 0 -2px 4px rgba(0,0,0,0.18), 0 0 0 3px ${theme.bgSurface}, 0 0 0 4.5px #0A6C67`,
                                  }
                              : {
                                  backgroundColor: theme.bgSubtle,
                                  color: theme.inkSecondary,
                                  border: hc ? '2px dashed #000000' : `1.5px dashed ${theme.borderHairline}`,
                                }
                          }
                        >
                          <Icon size={30} strokeWidth={on ? 2.25 : 1.75} />
                        </div>
                        {!on && (
                          <span
                            className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full flex items-center justify-center"
                            style={{
                              backgroundColor: hc ? '#000000' : theme.inkSecondary,
                              color: '#FFFFFF',
                              boxShadow: `0 0 0 2px ${theme.bgSurface}`,
                            }}
                          >
                            <Lock size={12} strokeWidth={2.5} />
                          </span>
                        )}
                      </div>
                      <div className="flex flex-col gap-0.5">
                        <span
                          className="font-semibold"
                          style={{ fontSize: `${scaled(15)}px`, color: on ? theme.inkPrimary : theme.inkSecondary }}
                        >
                          {badge.title}
                        </span>
                        <span style={{ fontSize: `${scaled(12)}px`, color: theme.inkSecondary, lineHeight: 1.35 }}>
                          {on
                            ? badge.earnedAt
                              ? `Earned ${formatCreditDate(badge.earnedAt)}`
                              : 'Earned'
                            : badge.description}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </section>

            {/* Ledger */}
            <section className="flex flex-col gap-2">
              {sectionLabel('History')}
              <ul
                className="rounded-2xl overflow-hidden"
                style={{ backgroundColor: theme.bgSurface, border: hc ? '2px solid #000000' : 'none' }}
              >
                {[
                  ...summary.history,
                  ...(startingCredits > 0
                    ? [{ id: 'welcome-grant', title: 'Welcome credits', date: '', delta: startingCredits }]
                    : []),
                ].map((item, idx) => (
                  <li
                    key={item.id}
                    className="px-4 py-3 flex items-center justify-between gap-3"
                    style={{ borderTop: groupedBorder(idx) }}
                  >
                    <div className="min-w-0">
                      <div style={{ fontSize: `${scaled(15)}px`, color: theme.inkPrimary }}>{item.title}</div>
                      <div style={{ fontSize: `${scaled(13)}px`, color: theme.inkSecondary }}>
                        {item.date ? formatCreditDate(item.date) : 'When you joined'}
                      </div>
                    </div>
                    <span
                      className="font-semibold tabular-nums shrink-0"
                      style={{
                        color: item.delta >= 0 ? theme.statusSuccess : theme.inkPrimary,
                        fontSize: `${scaled(15)}px`,
                      }}
                    >
                      {item.delta >= 0 ? `+${item.delta}` : `−${Math.abs(item.delta)}`}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
