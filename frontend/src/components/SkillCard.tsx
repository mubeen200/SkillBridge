import React, { useState } from 'react';
import {
  Bookmark,
  Captions,
  Clock,
  Languages,
  MapPin,
  MessageCircle,
  ShieldCheck,
  Sparkles,
  Star,
  Video,
} from 'lucide-react';
import { useAccessibility } from '../context/AccessibilityContext';
import type { SkillListing } from '../types/api';
import type { SkillMatchInfo } from '../utils/matching';
import { formatLevelLabel, formatModeLabel } from '../utils/logic';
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
      {/* Editorial Studio Cover Banner */}
      {showCover && (
        <div className="relative w-full h-40 overflow-hidden bg-[#ECE7DE]">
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
                'linear-gradient(180deg, rgba(28,25,23,0.18) 0%, rgba(28,25,23,0) 45%, rgba(28,25,23,0.28) 100%)',
            }}
          />

          {/* Top-left Category & Duration pills */}
          <div className="absolute top-3 left-3 flex items-center gap-1.5">
            <span
              className="px-2.5 py-1 rounded-full font-semibold tracking-tight backdrop-blur-md"
              style={{
                backgroundColor:
                  theme.mode === 'dark' ? 'rgba(17,19,18,0.86)' : 'rgba(255,255,255,0.94)',
                color: theme.mode === 'dark' ? '#F5F3EE' : '#1C1917',
                border: theme.mode === 'dark' ? '1px solid rgba(255,255,255,0.16)' : 'none',
                fontSize: `${scaled(11.5)}px`,
              }}
            >
              {skill.category}
            </span>
            <span
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-semibold backdrop-blur-md"
              style={{
                backgroundColor: 'rgba(17,19,18,0.8)',
                color: '#F5F3EE',
                fontSize: `${scaled(11.5)}px`,
              }}
            >
              <Clock size={11} aria-hidden="true" />
              {skill.durationMins}m
            </span>
          </div>

          {/* Top-right Level or Bookmark */}
          <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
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
                className="sb-pressable w-10 h-10 rounded-full flex items-center justify-center cursor-pointer backdrop-blur-md"
                style={{
                  backgroundColor:
                    theme.mode === 'dark' ? 'rgba(17,19,18,0.86)' : 'rgba(255,255,255,0.94)',
                  color: theme.brandPrimary,
                  border: theme.mode === 'dark' ? '1px solid rgba(255,255,255,0.16)' : 'none',
                }}
              >
                <Bookmark
                  size={18}
                  fill={skill.isBookmarked ? theme.brandPrimary : 'none'}
                  aria-hidden="true"
                />
              </button>
            ) : (
              <span
                className="px-2.5 py-1 rounded-full font-semibold"
                style={{
                  backgroundColor:
                    skill.level === 'INTERMEDIATE'
                      ? theme.brandAccentSoft
                      : theme.brandPrimarySoft,
                  color:
                    skill.level === 'INTERMEDIATE'
                      ? theme.brandAccentInk
                      : theme.brandPrimary,
                  fontSize: `${scaled(11.5)}px`,
                }}
              >
                {formatLevelLabel(skill.level)}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Card Body */}
      <div className="p-4 flex flex-col gap-3">
        {match?.badgeLabel && (
          <div className="flex items-center gap-1.5">
            <span
              className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-semibold"
              style={{
                backgroundColor: isHC
                  ? '#FFFFFF'
                  : match.isMutualSwap
                    ? theme.brandAccentSoft
                    : theme.brandPrimarySoft,
                color: isHC
                  ? '#000000'
                  : match.isMutualSwap
                    ? theme.brandAccentInk
                    : theme.brandPrimary,
                border: isHC ? '2px solid #1C1917' : 'none',
                fontSize: `${scaled(11.5)}px`,
              }}
            >
              <Sparkles size={11} aria-hidden="true" />
              <span>{match.badgeLabel}</span>
            </span>
          </div>
        )}

        {/* Title Row (with level badge when cover is hidden in compact/HC mode) */}
        <div className="flex items-start justify-between gap-2">
          <AppText
            variant={isHC ? 'screenTitle' : 'sectionHeader'}
            as="h3"
            className="text-balance leading-snug"
          >
            {skill.title}
          </AppText>
          {!showCover && (
            <span
              className="px-2.5 py-1 rounded-full font-semibold shrink-0"
              style={{
                backgroundColor: isHC ? '#FFFFFF' : theme.brandPrimarySoft,
                color: isHC ? '#000000' : theme.brandPrimary,
                border: isHC ? '2px solid #1C1917' : 'none',
                fontSize: `${scaled(12)}px`,
              }}
            >
              {formatLevelLabel(skill.level)}
            </span>
          )}
        </div>

        {/* Mentor Identity Strip */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <Avatar src={skill.mentorAvatar} name={skill.mentorName} size={isHC ? 46 : 36} />
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-1 min-w-0">
                <span
                  className="font-semibold truncate"
                  style={{ color: theme.inkPrimary, fontSize: `${scaled(13.5)}px` }}
                >
                  {skill.mentorName}
                </span>
                {skill.mentorVerified && (
                  <ShieldCheck
                    size={14}
                    className="shrink-0"
                    style={{ color: isHC ? '#000000' : theme.brandPrimary }}
                    aria-label="Verified mentor"
                  />
                )}
              </div>
              <div
                className="flex items-center gap-1 tabular-nums"
                style={{ color: theme.inkSecondary, fontSize: `${scaled(12.5)}px` }}
              >
                <Star
                  size={13}
                  fill={isHC ? '#000000' : theme.brandAccent}
                  color={isHC ? '#000000' : theme.brandAccent}
                  aria-hidden="true"
                />
                <span className="font-semibold" style={{ color: theme.inkPrimary }}>
                  {skill.mentorRating > 0 ? skill.mentorRating.toFixed(1) : 'New'}
                </span>
                <span>· {skill.mentorSessionsCount} sessions</span>
              </div>
            </div>
          </div>

          {!showCover && showBookmark && onToggleBookmark && (
            <button
              type="button"
              aria-label={skill.isBookmarked ? 'Remove bookmark' : 'Bookmark skill'}
              onClick={(e) => {
                e.stopPropagation();
                onToggleBookmark(skill.id);
              }}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-lg cursor-pointer"
              style={{ color: theme.brandPrimary }}
            >
              <Bookmark size={20} fill={skill.isBookmarked ? theme.brandPrimary : 'none'} />
            </button>
          )}
        </div>

        {/* Meta & Inclusive Accessibility Strip */}
        <div
          className="flex flex-wrap items-center gap-1.5 pt-2.5"
          style={{ borderTop: `${theme.borderWidth}px solid ${theme.borderHairline}` }}
        >
          <span
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-medium"
            style={{
              backgroundColor: isHC ? '#FFFFFF' : theme.bgSubtle,
              color: isHC ? '#000000' : theme.inkPrimary,
              border: isHC ? '2px solid #1C1917' : 'none',
              fontSize: `${scaled(12)}px`,
            }}
          >
            {skill.mode === 'IN_PERSON' ? (
              <MapPin size={13} style={{ color: isHC ? '#000000' : theme.brandPrimary }} aria-hidden="true" />
            ) : (
              <Video size={13} style={{ color: isHC ? '#000000' : theme.brandPrimary }} aria-hidden="true" />
            )}
            {formatModeLabel(skill.mode)}
          </span>

          <span
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-medium"
            style={{
              backgroundColor: isHC ? '#FFFFFF' : theme.bgSubtle,
              color: isHC ? '#000000' : theme.inkPrimary,
              border: isHC ? '2px solid #1C1917' : 'none',
              fontSize: `${scaled(12)}px`,
            }}
          >
            <Languages size={13} style={{ color: isHC ? '#000000' : theme.brandPrimary }} aria-hidden="true" />
            {skill.languages.slice(0, 2).join(', ')}
          </span>

          {skill.accessibilityTags.slice(0, 1).map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-medium"
              style={{
                backgroundColor: isHC ? '#FFFFFF' : theme.brandPrimarySoft,
                color: isHC ? '#000000' : theme.brandPrimary,
                border: isHC ? '2px solid #1C1917' : 'none',
                fontSize: `${scaled(12)}px`,
              }}
            >
              {tag.toLowerCase().includes('caption') ? (
                <Captions size={13} aria-hidden="true" />
              ) : (
                <MessageCircle size={13} aria-hidden="true" />
              )}
              {tag}
            </span>
          ))}
        </div>
      </div>
    </article>
  );
}
