import React, { useState } from 'react';
import {
  Bookmark,
  Captions,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Star,
} from 'lucide-react';
import { useAccessibility } from '../context/AccessibilityContext';
import type { SkillListing } from '../types/api';
import type { SkillMatchInfo } from '../utils/matching';
import { formatModeLabel } from '../utils/logic';
import { AppText, Avatar } from './Primitives';

export function SkillCard({
  skill,
  match,
  onSelect,
  onToggleBookmark,
  showBookmark = false,
  compact = false,
}: {
  skill: SkillListing;
  match?: SkillMatchInfo | null;
  onSelect: (skill: SkillListing) => void;
  onToggleBookmark?: (skillId: string) => void;
  showBookmark?: boolean;
  compact?: boolean;
}) {
  const { theme, settings, scaled } = useAccessibility();
  const [imgError, setImgError] = useState(false);
  const isHC = settings.highContrast;
  const isDark = theme.mode === 'dark';
  const showCover = Boolean(skill.coverImage) && !imgError && !compact && !isHC;

  return (
    <article
      onClick={() => onSelect(skill)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(skill);
        }
      }}
      className="sb-card sb-card-interactive overflow-hidden flex flex-col cursor-pointer focus-visible:outline-none focus-visible:ring-2"
      style={{
        backgroundColor: theme.bgSurface,
        border: `${theme.borderWidth}px solid ${theme.borderHairline}`,
      }}
    >
      {/* Photo-First Editorial Cover (Airbnb listing proportions) */}
      {showCover && (
        <div className="relative w-full h-44 overflow-hidden bg-[#E5E7EB] dark:bg-[#202523]">
          <img
            src={skill.coverImage}
            alt={`${skill.title} cover`}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="w-full h-full object-cover"
          />
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              background:
                'linear-gradient(180deg, rgba(15,23,42,0.16) 0%, rgba(15,23,42,0) 45%, rgba(15,23,42,0.28) 100%)',
            }}
          />

          {/* Top-left Single Clean Tag (Mutual Swap if matched, else Category) */}
          <div className="absolute top-3 left-3">
            {match?.badgeLabel ? (
              <span
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-semibold backdrop-blur-md"
                style={{
                  backgroundColor: match.isMutualSwap
                    ? 'rgba(228, 87, 69, 0.92)'
                    : isDark
                      ? 'rgba(17, 19, 18, 0.86)'
                      : 'rgba(255, 255, 255, 0.94)',
                  color: match.isMutualSwap
                    ? '#FFFFFF'
                    : isDark
                      ? '#F8FAFC'
                      : '#0F172A',
                  fontSize: `${scaled(11.5)}px`,
                }}
              >
                <Sparkles size={11} aria-hidden="true" />
                <span>{match.badgeLabel}</span>
              </span>
            ) : (
              <span
                className="px-2.5 py-1 rounded-full font-semibold tracking-tight backdrop-blur-md"
                style={{
                  backgroundColor: isDark ? 'rgba(17,19,18,0.86)' : 'rgba(255,255,255,0.92)',
                  color: isDark ? '#F8FAFC' : '#0F172A',
                  border: isDark ? '1px solid rgba(255,255,255,0.14)' : 'none',
                  fontSize: `${scaled(11.5)}px`,
                }}
              >
                {skill.category}
              </span>
            )}
          </div>

          {/* Top-right Bookmark (when enabled) or clean duration tag */}
          <div className="absolute top-2.5 right-2.5">
            {showBookmark && onToggleBookmark ? (
              <button
                type="button"
                aria-label={
                  skill.isBookmarked
                    ? `Remove ${skill.title} from saved skills`
                    : `Save ${skill.title}`
                }
                aria-pressed={Boolean(skill.isBookmarked)}
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleBookmark(skill.id);
                }}
                className="sb-pressable w-9 h-9 rounded-full flex items-center justify-center cursor-pointer backdrop-blur-md"
                style={{
                  backgroundColor: isDark ? 'rgba(17,19,18,0.84)' : 'rgba(255,255,255,0.92)',
                  color: theme.brandPrimary,
                  border: isDark ? '1px solid rgba(255,255,255,0.14)' : 'none',
                }}
              >
                <Bookmark
                  size={17}
                  fill={skill.isBookmarked ? theme.brandPrimary : 'none'}
                  aria-hidden="true"
                />
              </button>
            ) : (
              <span
                className="px-2.5 py-1 rounded-full font-semibold backdrop-blur-md"
                style={{
                  backgroundColor: 'rgba(15, 23, 42, 0.72)',
                  color: '#FFFFFF',
                  fontSize: `${scaled(11)}px`,
                }}
              >
                {skill.durationMins} min
              </span>
            )}
          </div>
        </div>
      )}

      {/* Clean, Airy Typographic Body (Zero Box/Pill Clutter) */}
      <div className="p-4 flex flex-col gap-2">
        {/* High-Contrast / Compact Match Tag fallback */}
        {!showCover && match?.badgeLabel && (
          <span
            className="self-start inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-semibold"
            style={{
              backgroundColor: isHC ? '#FFFFFF' : theme.brandAccentSoft,
              color: isHC ? '#000000' : theme.brandAccentInk,
              border: isHC ? '2px solid #000000' : 'none',
              fontSize: `${scaled(11.5)}px`,
            }}
          >
            <Sparkles size={11} aria-hidden="true" />
            <span>{match.badgeLabel}</span>
          </span>
        )}

        {/* Row 1: Title + Right-Aligned Star Rating (Airbnb Pattern) */}
        <div className="flex items-start justify-between gap-3">
          <AppText
            variant={isHC ? 'screenTitle' : 'cardTitle'}
            as="h3"
            className="font-bold leading-snug text-balance"
          >
            {skill.title}
          </AppText>
          <span
            className="inline-flex items-center gap-1 font-semibold shrink-0 tabular-nums pt-0.5"
            style={{ color: theme.inkPrimary, fontSize: `${scaled(13.5)}px` }}
          >
            <Star
              size={13}
              fill={isHC ? '#000000' : theme.inkPrimary}
              color={isHC ? '#000000' : theme.inkPrimary}
              aria-hidden="true"
            />
            {skill.mentorRating > 0 ? skill.mentorRating.toFixed(1) : 'New'}
          </span>
        </div>

        {/* Row 2: Mentor Avatar + Crisp Single-Line Metadata */}
        <div className="flex items-center gap-2 min-w-0">
          <Avatar src={skill.mentorAvatar} name={skill.mentorName} size={26} />
          <div className="flex items-center gap-1 min-w-0 flex-1">
            <span
              className="font-medium truncate"
              style={{ color: theme.inkSecondary, fontSize: `${scaled(13)}px` }}
            >
              {skill.mentorName}
            </span>
            {skill.mentorVerified && (
              <ShieldCheck
                size={13}
                className="shrink-0"
                style={{ color: isHC ? '#000000' : theme.brandPrimary }}
                aria-label="Verified mentor"
              />
            )}
            <span
              className="truncate"
              style={{ color: theme.inkSecondary, fontSize: `${scaled(13)}px` }}
            >
              · {formatModeLabel(skill.mode)} · {skill.languages.slice(0, 2).join(', ')}
            </span>
          </div>
          {!showCover && showBookmark && onToggleBookmark && (
            <button
              type="button"
              aria-label={skill.isBookmarked ? 'Remove bookmark' : 'Bookmark skill'}
              onClick={(e) => {
                e.stopPropagation();
                onToggleBookmark(skill.id);
              }}
              className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-lg cursor-pointer shrink-0"
              style={{ color: theme.brandPrimary }}
            >
              <Bookmark size={18} fill={skill.isBookmarked ? theme.brandPrimary : 'none'} />
            </button>
          )}
        </div>

        {/* Row 3: Single Subtle Inclusive Support Tag */}
        {skill.accessibilityTags.length > 0 && (
          <div className="flex items-center gap-1.5 pt-1">
            <span
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-medium"
              style={{
                backgroundColor: isHC ? '#FFFFFF' : theme.brandPrimarySoft,
                color: isHC ? '#000000' : theme.brandPrimary,
                border: isHC ? '2px solid #000000' : 'none',
                fontSize: `${scaled(11.5)}px`,
              }}
            >
              {skill.accessibilityTags[0].toLowerCase().includes('caption') ? (
                <Captions size={12} aria-hidden="true" />
              ) : (
                <MessageCircle size={12} aria-hidden="true" />
              )}
              {skill.accessibilityTags[0]}
            </span>
            {skill.accessibilityTags.length > 1 && (
              <span style={{ color: theme.inkSecondary, fontSize: `${scaled(11.5)}px` }}>
                +{skill.accessibilityTags.length - 1} more
              </span>
            )}
          </div>
        )}
      </div>
    </article>
  );
}
