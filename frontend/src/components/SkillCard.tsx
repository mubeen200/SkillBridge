import React from 'react';
import {
  ArrowRight,
  Bookmark,
  Captions,
  Languages,
  MapPin,
  MessageCircle,
  Star,
  Video,
} from 'lucide-react';
import { useAccessibility } from '../context/AccessibilityContext';
import type { SkillListing } from '../types/api';
import { formatLevelLabel, formatModeLabel } from '../utils/logic';
import { AppButton, AppText, Avatar } from './Primitives';

export function SkillCard({
  skill,
  onSelect,
  onToggleBookmark,
  showBookmark = false,
  compact = false,
}: {
  skill: SkillListing;
  onSelect: (skill: SkillListing) => void;
  onToggleBookmark?: (skillId: string) => void;
  showBookmark?: boolean;
  compact?: boolean;
}) {
  const { theme, settings, scaled } = useAccessibility();
  const isHC = settings.highContrast;

  return (
    <article
      className="sb-card p-4 flex flex-col gap-3 transition-colors"
      style={{
        backgroundColor: theme.bgSurface,
        border: `${theme.borderWidth}px solid ${theme.borderHairline}`,
      }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <Avatar src={skill.mentorAvatar} name={skill.mentorName} size={isHC ? 52 : 44} />
          <div className="flex flex-col min-w-0">
            <span
              className="font-semibold truncate"
              style={{ color: theme.inkPrimary, fontSize: `${scaled(14)}px` }}
            >
              {skill.mentorName}
            </span>
            <div
              className="flex items-center gap-1 tabular-nums"
              style={{ color: theme.inkSecondary, fontSize: `${scaled(13)}px` }}
            >
              <Star
                size={14}
                fill={isHC ? '#000000' : theme.brandAccent}
                color={isHC ? '#000000' : theme.brandAccent}
                aria-hidden="true"
              />
              <span>
                {skill.mentorRating.toFixed(1)} · {skill.mentorSessionsCount} sessions
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {!showBookmark && (
            <span
              className="px-2.5 py-1 rounded-full font-semibold"
              style={{
                backgroundColor: isHC
                  ? '#FFFFFF'
                  : skill.level === 'INTERMEDIATE'
                    ? theme.brandAccentSoft
                    : theme.brandPrimarySoft,
                color: isHC
                  ? '#000000'
                  : skill.level === 'INTERMEDIATE'
                    ? theme.brandAccentInk
                    : theme.brandPrimary,
                border: isHC ? '2px solid #1C1917' : '1px solid transparent',
                fontSize: `${scaled(12)}px`,
              }}
            >
              {formatLevelLabel(skill.level)}
            </span>
          )}

          {showBookmark && onToggleBookmark && (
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
              className="min-w-[48px] min-h-[48px] -mr-2 -mt-2 flex items-center justify-center rounded-lg cursor-pointer"
              style={{ color: theme.brandPrimary }}
            >
              <Bookmark
                size={21}
                fill={skill.isBookmarked ? theme.brandPrimary : 'none'}
                aria-hidden="true"
              />
            </button>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={() => onSelect(skill)}
        className="text-left focus-visible:outline-none focus-visible:ring-2 rounded-md cursor-pointer"
      >
        <AppText variant={isHC ? 'screenTitle' : 'sectionHeader'} as="h3" className="text-balance">
          {skill.title}
        </AppText>
      </button>

      <div
        className="flex flex-wrap items-center gap-x-4 gap-y-2 pt-2.5"
        style={{ borderTop: `${theme.borderWidth}px solid ${theme.borderHairline}` }}
      >
        <span
          className={`inline-flex items-center gap-1.5 font-medium ${
            isHC ? 'px-2.5 py-1 rounded-md border-2 border-[#1C1917]' : ''
          }`}
          style={{ color: isHC ? '#000000' : theme.inkSecondary, fontSize: `${scaled(13)}px` }}
        >
          {skill.mode === 'IN_PERSON' ? (
            <MapPin size={15} style={{ color: isHC ? '#000000' : theme.brandPrimary }} aria-hidden="true" />
          ) : (
            <Video size={15} style={{ color: isHC ? '#000000' : theme.brandPrimary }} aria-hidden="true" />
          )}
          <span>{formatModeLabel(skill.mode)}</span>
        </span>

        <span
          className={`inline-flex items-center gap-1.5 font-medium ${
            isHC ? 'px-2.5 py-1 rounded-md border-2 border-[#1C1917]' : ''
          }`}
          style={{ color: isHC ? '#000000' : theme.inkSecondary, fontSize: `${scaled(13)}px` }}
        >
          <Languages size={15} style={{ color: isHC ? '#000000' : theme.brandPrimary }} aria-hidden="true" />
          <span>{skill.languages.join(' / ')}</span>
        </span>

        {skill.accessibilityTags[0] && (
          <span
            className={`inline-flex items-center gap-1.5 font-medium ${
              isHC ? 'px-2.5 py-1 rounded-md border-2 border-[#1C1917]' : ''
            }`}
            style={{ color: isHC ? '#000000' : theme.inkSecondary, fontSize: `${scaled(13)}px` }}
          >
            {skill.accessibilityTags[0].toLowerCase().includes('caption') ? (
              <Captions size={15} style={{ color: isHC ? '#000000' : theme.brandPrimary }} aria-hidden="true" />
            ) : (
              <MessageCircle size={15} style={{ color: isHC ? '#000000' : theme.brandPrimary }} aria-hidden="true" />
            )}
            <span>{skill.accessibilityTags[0]}</span>
          </span>
        )}
      </div>

      {!compact && (
        <div className="pt-1">
          <AppButton
            variant={isHC ? 'primary' : 'secondary'}
            fullWidth
            onClick={() => onSelect(skill)}
            ariaLabel={`View details for ${skill.title}`}
          >
            <span>View Skill Details</span>
            <ArrowRight size={17} aria-hidden="true" />
          </AppButton>
        </div>
      )}
    </article>
  );
}
