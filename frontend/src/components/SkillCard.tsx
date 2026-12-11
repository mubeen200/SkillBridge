import React, { useState } from 'react';
import {
  ArrowLeftRight,
  Bookmark,
  Captions,
  MessageCircle,
  ShieldCheck,
  Star,
  Target,
} from 'lucide-react';
import { useAccessibility } from '../context/AccessibilityContext';
import { useAuth } from '../context/AuthContext';
import type { SkillListing } from '../types/api';
import { computeSkillMatch, type SkillMatchInfo } from '../utils/matching';
import { formatModeLabel } from '../utils/logic';
import { AppText, Avatar } from './Primitives';

export function SkillCard({
  skill,
  match: matchProp,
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
  const { user } = useAuth();
  // Every screen shows the same match rule: compute it here unless the caller already did.
  const match = matchProp !== undefined ? matchProp : computeSkillMatch(skill, user, settings.defaultCommPrefs);
  const [imgError, setImgError] = useState(false);
  const isHC = settings.highContrast;
  const isDark = theme.mode === 'dark';
  const showCover = Boolean(skill.coverImage) && !imgError && !compact && !isHC;

  return (
    <article
      className="sb-card sb-card-interactive relative overflow-hidden flex flex-col"
      style={{
        backgroundColor: theme.bgSurface,
        border: `${theme.borderWidth}px solid ${theme.borderHairline}`,
      }}
    >
      {/* Sibling Bookmark Action (avoids nested interactive controls — WCAG 4.1.2) */}
      {showBookmark && onToggleBookmark && (
        <button
          type="button"
          aria-label={
            skill.isBookmarked
              ? `Remove ${skill.title} from saved skills`
              : `Save ${skill.title}`
          }
          aria-pressed={Boolean(skill.isBookmarked)}
          onClick={() => onToggleBookmark(skill.id)}
          className={`sb-pressable absolute z-10 w-11 h-11 rounded-full flex items-center justify-center cursor-pointer ${
            showCover ? 'top-2.5 right-2.5 backdrop-blur-md' : 'top-3 right-3'
          }`}
          style={{
            backgroundColor: showCover
              ? isDark
                ? 'rgba(13, 15, 14, 0.84)'
                : 'rgba(255, 255, 255, 0.92)'
              : theme.bgSubtle,
            color: theme.brandPrimary,
            border: isHC
              ? `2px solid ${theme.borderHairline}`
              : isDark
                ? '1px solid rgba(255,255,255,0.14)'
                : 'none',
          }}
        >
          <Bookmark
            size={18}
            fill={skill.isBookmarked ? theme.brandPrimary : 'none'}
            aria-hidden="true"
          />
        </button>
      )}

      <button
        type="button"
        onClick={() => onSelect(skill)}
        className="w-full text-left flex flex-col flex-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2"
      >
        {/* Photo-First Editorial Cover */}
        {showCover && (
          <div
            className="relative w-full h-36 overflow-hidden"
            style={{ backgroundColor: theme.bgSubtle }}
          >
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

            {/* Top-left tag: coral only for a true mutual swap, otherwise the category */}
            <div className="absolute top-3 left-3">
              {match?.isMutualSwap ? (
                <span
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-semibold"
                  style={{ backgroundColor: '#C8402F', color: '#FFFFFF', fontSize: `${scaled(12)}px` }}
                >
                  <ArrowLeftRight size={12} aria-hidden="true" />
                  <span>Mutual swap</span>
                </span>
              ) : (
                <span
                  className="sb-glass-photo px-2.5 py-1 rounded-full font-semibold tracking-tight"
                  style={{
                    color: isDark ? '#F8FAFC' : '#0F172A',
                    fontSize: `${scaled(12)}px`,
                  }}
                >
                  {skill.category}
                </span>
              )}
            </div>

            {/* Top-right Duration Tag (Liquid Glass Dark Badge when Bookmark is hidden) */}
            {!(showBookmark && onToggleBookmark) && (
              <div className="absolute top-3 right-3">
                <span
                  className="sb-glass-photo-dark px-2.5 py-1 rounded-full font-semibold"
                  style={{
                    color: '#FFFFFF',
                    fontSize: `${scaled(12)}px`,
                  }}
                >
                  {skill.durationMins} min
                </span>
              </div>
            )}
          </div>
        )}

        {/* Clean, Airy Typographic Body */}
        <div
          className={`p-4 flex flex-col gap-2 w-full ${
            !showCover && showBookmark && onToggleBookmark ? 'pr-14' : ''
          }`}
        >
          {/* High-Contrast / Compact Match Tag fallback */}
          {!showCover && match?.isMutualSwap && (
            <span
              className="self-start inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-semibold"
              style={{
                backgroundColor: isHC ? '#FFFFFF' : theme.brandAccentSoft,
                color: isHC ? '#000000' : theme.brandAccentInk,
                border: isHC ? `2px solid ${theme.borderHairline}` : 'none',
                fontSize: `${scaled(12)}px`,
              }}
            >
              <ArrowLeftRight size={12} aria-hidden="true" />
              <span>Mutual swap</span>
            </span>
          )}

          {/* Row 1: Title + Right-Aligned Star Rating */}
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
              {skill.mentorRating > 0 && skill.mentorSessionsCount >= 3 && (
                <Star
                  size={13}
                  fill={isHC ? '#000000' : theme.inkPrimary}
                  color={isHC ? '#000000' : theme.inkPrimary}
                  aria-hidden="true"
                />
              )}
              {skill.mentorRating > 0 && skill.mentorSessionsCount >= 3 ? skill.mentorRating.toFixed(1) : 'New'}
            </span>
          </div>

          {/* Row 2: Mentor Avatar + Single-Line Metadata */}
          <div className="flex items-center gap-2 min-w-0">
            <Avatar src={skill.mentorAvatar} name={skill.mentorName} size={26} />
            <div className="flex items-center gap-1 min-w-0 flex-1">
              {/* The name keeps priority; mode and languages truncate first at large text sizes */}
              <span
                className="font-medium truncate shrink-0 max-w-[60%]"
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
                className="truncate min-w-0"
                style={{ color: theme.inkSecondary, fontSize: `${scaled(13)}px` }}
              >
                · {formatModeLabel(skill.mode)} · {skill.languages.slice(0, 2).join(', ')}
              </span>
            </div>
          </div>

          {/* Why this card is here, in one quiet line (never a score) */}
          {match?.hint && (
            <p
              className="flex items-start gap-1.5 leading-snug"
              style={{
                color: match.isMutualSwap && !isHC ? theme.brandAccentInk : theme.inkSecondary,
                fontSize: `${scaled(13)}px`,
              }}
            >
              {match.canSwap ? (
                <ArrowLeftRight size={13} className="shrink-0 mt-[0.2em]" aria-hidden="true" />
              ) : (
                <Target size={13} className="shrink-0 mt-[0.2em]" aria-hidden="true" />
              )}
              <span>{match.hint}</span>
            </p>
          )}

          {/* Row 3: Single Subtle Inclusive Support Tag */}
          {skill.accessibilityTags.length > 0 && (
            <div className="flex items-center gap-1.5 pt-1">
              <span
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-medium"
                style={{
                  backgroundColor: isHC ? '#FFFFFF' : theme.brandPrimarySoft,
                  color: isHC ? '#000000' : theme.brandPrimary,
                  border: isHC ? `2px solid ${theme.borderHairline}` : 'none',
                  fontSize: `${scaled(12)}px`,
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
                <span style={{ color: theme.inkSecondary, fontSize: `${scaled(12)}px` }}>
                  +{skill.accessibilityTags.length - 1} more
                </span>
              )}
            </div>
          )}
        </div>
      </button>
    </article>
  );
}
