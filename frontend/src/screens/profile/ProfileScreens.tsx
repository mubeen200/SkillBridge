import React, { useCallback, useEffect, useState } from 'react';
import {
  Accessibility,
  Bell,
  Bookmark,
  Captions,
  Check,
  ChevronRight,
  Coins,
  Lock,
  Contrast,
  Edit3,
  Globe,
  LogOut,
  Moon,
  Plus,
  Repeat2,
  Shield,
  ShieldCheck,
  Star,
  Smartphone,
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
  NavIconButton,
  StatusBadge,
  TopBar,
} from '../../components/Primitives';
import { SkillCard } from '../../components/SkillCard';
import { useAccessibility } from '../../context/AccessibilityContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  ACCESSIBILITY_OPTIONS as DEFAULT_A11Y_PREFS,
  LANGUAGES as APP_LANGUAGES,
} from '../../constants/catalog';
import type { AppearancePreference } from '../../context/AccessibilityContext';
import type {
  AppearanceMode,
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
          <EmptyState
            title="No saved skills yet"
            description="Bookmark skills from Explore so you can revisit mentors and propose a swap anytime."
            actionLabel="Explore Skills"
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
  onOpenNotifications: () => void;
  onOpenSafety: () => void;
  onSignOut: () => void;
}) {
  const { user, refreshMe } = useAuth();
  const { theme, scaled, settings, appearance, setAppearance } = useAccessibility();
  const isHC = settings.highContrast;
  const isDark = appearance === 'dark';

  useEffect(() => {
    void refreshMe();
  }, [refreshMe]);

  if (!user) return null;

  const menuRows = [
    {
      label: 'Edit Profile & Manage My Listings',
      sub: 'Update bio, languages, and active skills',
      icon: Edit3,
      bg: '#E6F5F3',
      fg: '#0A6C67',
      onClick: onOpenEditProfile,
    },
    {
      label: 'Saved Skills',
      sub: 'Your bookmarked mentors & sessions',
      icon: Bookmark,
      bg: '#FEF0EE',
      fg: '#E45745',
      onClick: onOpenSavedSkills,
    },
    {
      label: 'My Community Circles',
      sub: 'View joined groups, host or edit circles',
      icon: Users,
      bg: '#E6F5F3',
      fg: '#0A6C67',
      onClick: onOpenCommunityCircles,
    },
    {
      label: 'Accessibility & Display',
      sub: 'Light, Dark & High-Contrast · Text Size · Motion',
      icon: Accessibility,
      bg: '#E0F2FE',
      fg: '#0369A1',
      onClick: onOpenAccessibility,
    },
    {
      label: 'Notifications',
      sub: 'Session alerts and community updates',
      icon: Bell,
      bg: '#FEF3C7',
      fg: '#B45309',
      onClick: onOpenNotifications,
    },
    {
      label: 'Safety, Report & Blocked Users',
      sub: 'Privacy controls and community guidelines',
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
          <NavIconButton onClick={onOpenOfferSkill} ariaLabel="Offer a skill">
            <Plus size={24} strokeWidth={2.2} aria-hidden="true" />
          </NavIconButton>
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
                {user.stats.reviewCount > 0 ? `${user.stats.rating.toFixed(1)}★` : '–'}
              </div>
              <AppText variant="caption" muted>
                {user.stats.reviewCount > 0 ? 'Rating' : 'No ratings yet'}
              </AppText>
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-2">
            <div>
              <AppText variant="caption" muted>
                Skills I Teach
              </AppText>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {user.teachSkills.map((s) => (
                  <span
                    key={s}
                    className="px-3 py-1 rounded-full font-medium"
                    style={{
                      backgroundColor: theme.brandPrimarySoft,
                      color: theme.brandPrimary,
                      fontSize: `${scaled(12)}px`,
                    }}
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>
            <div>
              <AppText variant="caption" muted>
                Skills I Want to Learn
              </AppText>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {user.learnSkills.map((s) => (
                  <span
                    key={s}
                    className="px-3 py-1 rounded-full font-medium"
                    style={{
                      backgroundColor: theme.bgSubtle,
                      color: theme.inkPrimary,
                      fontSize: `${scaled(12)}px`,
                    }}
                  >
                    {s}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Skill Credits Wallet Pass Card */}
        <button
          type="button"
          onClick={onOpenCredits}
          className="sb-card sb-card-interactive p-5 flex items-center justify-between gap-4 text-left cursor-pointer"
          style={{
            backgroundColor: isHC ? '#FFFFFF' : isDark ? '#112C29' : theme.brandPrimary,
            color: isHC ? '#000000' : '#FFFFFF',
            border: isHC
              ? `2px solid ${theme.borderHairline}`
              : isDark
                ? '1px solid rgba(20, 184, 166, 0.35)'
                : `1px solid ${theme.brandPrimaryHover}`,
          }}
        >
          <div className="flex items-center gap-3.5 min-w-0">
            <div
              className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: isHC ? theme.brandPrimarySoft : 'rgba(255,255,255,0.16)',
                color: isHC ? '#000000' : '#FFFFFF',
              }}
            >
              <Coins size={24} aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <div
                className="font-semibold uppercase tracking-wider opacity-85"
                style={{ fontSize: `${scaled(12)}px` }}
              >
                Skill Credits Balance
              </div>
              <div
                className="font-editorial font-bold leading-tight tabular-nums"
                style={{ fontSize: `${scaled(22)}px` }}
              >
                {user.availableCredits} Credits Available
              </div>
              <div className="opacity-85 truncate mt-0.5" style={{ fontSize: `${scaled(12.5)}px` }}>
                View community impact &amp; earned badges
              </div>
            </div>
          </div>
          <ChevronRight size={22} className="shrink-0 opacity-90" aria-hidden="true" />
        </button>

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
                    <div className="truncate" style={{ fontSize: `${scaled(13)}px`, color: theme.inkSecondary }}>
                      {row.sub}
                    </div>
                  </div>
                </div>
                <ChevronRight size={20} style={{ color: theme.inkSecondary }} className="shrink-0" aria-hidden="true" />
              </button>
            );
          })}
        </section>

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
export function EditProfileScreen({
  onBack,
  onOpenOfferSkill,
}: {
  onBack: () => void;
  onOpenOfferSkill: () => void;
}) {
  const { user, updateUserLocal } = useAuth();
  const { theme, scaled } = useAccessibility();

  const [fullName, setFullName] = useState(user?.fullName ?? '');
  const [city, setCity] = useState(user?.city ?? '');
  const { showToast } = useToast();
  const [bio, setBio] = useState(user?.bio ?? '');
  const [languagesText, setLanguagesText] = useState(user?.languages.join(', ') ?? 'English');
  const [myListings, setMyListings] = useState<SkillListing[]>([]);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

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

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    try {
      const langs = languagesText
        .split(',')
        .map((l) => l.trim())
        .filter(Boolean);
      const res = await usersApi.updateMe({
        fullName: fullName.trim(),
        city: city.trim(),
        bio: bio.trim(),
        languages: langs.length ? langs : ['English'],
      });
      updateUserLocal(res.user);
      setSavedNotice(true);
      showToast('Profile saved!', 'success');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to save profile.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (listing: SkillListing) => {
    try {
      const updated = await skillsApi.update(listing.id, { isActive: !listing.isActive });
      setMyListings((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      showToast(updated.isActive ? 'Listing resumed in Explore' : 'Listing paused', 'info');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to update listing.', 'error');
    }
  };

  const handleDelete = async (listingId: string) => {
    try {
      const res = (await skillsApi.remove(listingId)) as {
        deleted?: boolean;
        archived?: boolean;
        message?: string;
      };
      setConfirmDeleteId(null);
      if (res?.archived) {
        setMyListings((prev) =>
          prev.map((item) => (item.id === listingId ? { ...item, isActive: false } : item)),
        );
        showToast(res.message ?? 'Listing paused to preserve session history.', 'info');
      } else {
        setMyListings((prev) => prev.filter((item) => item.id !== listingId));
        showToast('Skill listing deleted.', 'info');
      }
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to delete listing.', 'error');
    }
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: theme.bgCanvas }}>
      <TopBar title="Edit Profile & Listings" onBack={onBack} />
      <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-5 flex flex-col gap-6">
        <form onSubmit={handleSaveProfile} className="sb-card p-5 flex flex-col gap-4">
          <AppText variant="sectionHeader" as="h2">
            Personal Details
          </AppText>
          {savedNotice && (
            <div
              role="status"
              className="px-4 py-2.5 rounded-lg font-semibold"
              style={{
                backgroundColor: theme.statusSuccessBg,
                color: theme.statusSuccess,
                fontSize: `${scaled(13)}px`,
              }}
            >
              ✓ Profile changes saved
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="edit-name" className="font-semibold" style={{ fontSize: `${scaled(14)}px` }}>
                Full Name
              </label>
              <input
                id="edit-name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="sb-input w-full px-4"
                style={{ fontSize: `${scaled(15)}px` }}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="edit-city" className="font-semibold" style={{ fontSize: `${scaled(14)}px` }}>
                City
              </label>
              <input
                id="edit-city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="sb-input w-full px-4"
                style={{ fontSize: `${scaled(15)}px` }}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="edit-langs" className="font-semibold" style={{ fontSize: `${scaled(14)}px` }}>
              Spoken Languages (comma-separated)
            </label>
            <input
              id="edit-langs"
              value={languagesText}
              onChange={(e) => setLanguagesText(e.target.value)}
              className="sb-input w-full px-4"
              style={{ fontSize: `${scaled(15)}px` }}
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="edit-bio" className="font-semibold" style={{ fontSize: `${scaled(14)}px` }}>
              Short Bio
            </label>
            <textarea
              id="edit-bio"
              rows={3}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              className="sb-input w-full px-4 py-3"
              style={{ fontSize: `${scaled(14)}px` }}
            />
          </div>

          <AppButton type="submit" fullWidth disabled={saving}>
            {saving ? 'Saving Changes…' : 'Save Profile'}
          </AppButton>
        </form>

        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <AppText variant="sectionHeader" as="h2">
              My Skill Listings ({myListings.length})
            </AppText>
            <AppButton variant="secondary" onClick={onOpenOfferSkill}>
              <Plus size={16} aria-hidden="true" />
              <span>Add Listing</span>
            </AppButton>
          </div>

          {myListings.length === 0 ? (
            <EmptyState
              title="You haven't offered a skill yet"
              description="Share a practical skill you enjoy to start earning credits and helping neighbors."
              actionLabel="Offer a Skill"
              onAction={onOpenOfferSkill}
            />
          ) : (
            <div className="flex flex-col gap-3">
              {myListings.map((listing) => (
                <div
                  key={listing.id}
                  className="sb-card p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <AppText variant="cardTitle" as="h3">
                      {listing.title}
                    </AppText>
                    <AppText variant="caption" muted>
                      {listing.category} · {listing.durationMins} min ·{' '}
                      {listing.isActive ? 'Active in Explore' : 'Paused'}
                    </AppText>
                  </div>

                  <div className="flex items-center gap-3 shrink-0 flex-wrap">
                    <div className="flex items-center gap-2">
                      <span
                        className="inline-flex items-center gap-1 font-semibold"
                        style={{
                          fontSize: `${scaled(12.5)}px`,
                          color: listing.isActive ? theme.statusSuccess : theme.inkSecondary,
                        }}
                      >
                        {listing.isActive ? (
                          <Check size={14} strokeWidth={2.5} aria-hidden="true" />
                        ) : (
                          <span aria-hidden="true">⏸</span>
                        )}
                        <span>{listing.isActive ? 'Active' : 'Paused'}</span>
                      </span>
                      <IOSSwitch
                        checked={listing.isActive}
                        onChange={() => void handleToggleActive(listing)}
                        ariaLabel={`Toggle ${listing.title} active status`}
                      />
                    </div>
                    {confirmDeleteId === listing.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => void handleDelete(listing.id)}
                          className="min-h-[44px] px-3 rounded-xl font-semibold cursor-pointer"
                          style={{
                            backgroundColor: theme.statusDanger,
                            color: '#FFFFFF',
                            fontSize: `${scaled(12.5)}px`,
                          }}
                        >
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[44px] px-3 rounded-xl font-semibold cursor-pointer"
                          style={{
                            backgroundColor: theme.bgSubtle,
                            color: theme.inkPrimary,
                            fontSize: `${scaled(12.5)}px`,
                          }}
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        aria-label={`Delete ${listing.title}`}
                        onClick={() => setConfirmDeleteId(listing.id)}
                        className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl cursor-pointer"
                        style={{
                          color: theme.statusDanger,
                          border: `${theme.borderWidth}px solid ${theme.borderHairline}`,
                        }}
                      >
                        <Trash2 size={18} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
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
  { value: 1.0, label: 'Standard (1.0x)', sample: 'Aa' },
  { value: 1.2, label: 'Large (1.2x)', sample: 'Aa' },
  { value: 1.4, label: 'Extra Large (1.4x)', sample: 'Aa' },
];

export function AccessibilitySettingsScreen({ onBack }: { onBack: () => void }) {
  const { settings, appearance, appearancePref, setAppearancePreference, theme, scaled, updateSettings } =
    useAccessibility();
  const { showToast } = useToast();
  const [offlineSim, setOfflineSim] = useState(isSimulatedOffline());

  const togglePref = (pref: string) => {
    const exists = settings.defaultCommPrefs.includes(pref);
    const next = exists
      ? settings.defaultCommPrefs.filter((p) => p !== pref)
      : [...settings.defaultCommPrefs, pref];
    void updateSettings({ defaultCommPrefs: next });
  };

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
      desc: 'Matches your iPhone',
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
        {/* Live Preview Card */}
        <section className="sb-card p-5 flex flex-col gap-3" aria-label="Live display preview">
          <div className="hidden">
            <StatusBadge
              status="ACCEPTED"
              customLabel={
                appearance === 'high-contrast'
                  ? 'WCAG AAA'
                  : appearance === 'dark'
                    ? 'Warm Obsidian'
                    : 'iOS Porcelain'
              }
            />
          </div>
          <AppText variant="sectionHeader" as="h2">
            Conversational Arabic for Beginners
          </AppText>
          <AppText variant="body" muted>
            See how SkillBridge typography, surfaces, borders, and contrast adapt live across all screens.
          </AppText>

        </section>

        {/* iOS-Style Visual Appearance Picker */}
        <section className="sb-card p-5 flex flex-col gap-3.5">
          <div>
            <AppText variant="cardTitle" as="h2">
              Appearance
            </AppText>
            <AppText variant="caption" muted>
              Automatic follows your iPhone's Dark Mode and Increase Contrast settings.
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
                    <span className="opacity-90">{opt.value.toFixed(1)}x</span>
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

        {/* Language & Communication Support (Native Pills, No Browser <select>) */}
        <section className="sb-card p-5 flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <AppText variant="cardTitle" as="h2">
              Preferred Learning &amp; Mentor Language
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
              Default Session Communication Support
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

        {/* Tucked-in Offline Resilience Demo Toggle (moved out of Sessions navbar) */}
        {import.meta.env.DEV && (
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
                  available · 1 credit per session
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
