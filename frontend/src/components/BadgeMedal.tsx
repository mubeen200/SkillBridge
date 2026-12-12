import { Captions, Globe, Lock, Repeat2, Star } from 'lucide-react';
import { useAccessibility } from '../context/AccessibilityContext';
import type { CommunityBadge } from '../types/api';

export function badgeIcon(icon: CommunityBadge['icon']) {
  if (icon === 'swap') return Repeat2;
  if (icon === 'captions') return Captions;
  if (icon === 'star') return Star;
  return Globe;
}

/**
 * The one badge medal: teal when earned, a dashed grey ring with a lock when not.
 * Skill Credits shows it large (72); Mentor Profile shows earned medals small (52).
 */
export function BadgeMedal({ badge, size = 72 }: { badge: Pick<CommunityBadge, 'icon' | 'earned'>; size?: number }) {
  const { theme, settings } = useAccessibility();
  const hc = settings.highContrast;
  const Icon = badgeIcon(badge.icon);
  const on = badge.earned;
  const ring = size >= 64 ? 3 : 2;
  return (
    <div className="relative shrink-0" aria-hidden="true">
      <div
        className="rounded-full flex items-center justify-center"
        style={{
          width: size,
          height: size,
          ...(on
            ? hc
              ? { backgroundColor: '#0B4642', color: '#FFFFFF', border: '2px solid #000000' }
              : {
                  background: 'linear-gradient(160deg, #17A89B 0%, #0A6C67 60%, #075551 100%)',
                  color: '#FFFFFF',
                  boxShadow: `inset 0 1.5px 0 rgba(255,255,255,0.35), inset 0 -2px 4px rgba(0,0,0,0.18), 0 0 0 ${ring}px ${theme.bgSurface}, 0 0 0 ${ring + 1.5}px #0A6C67`,
                }
            : {
                backgroundColor: theme.bgSubtle,
                color: theme.inkSecondary,
                border: hc ? '2px dashed #000000' : `1.5px dashed ${theme.borderHairline}`,
              }),
        }}
      >
        <Icon size={Math.round(size * 0.42)} strokeWidth={on ? 2.25 : 1.75} />
      </div>
      {!on && (
        <span
          className="absolute -bottom-0.5 -right-0.5 w-6 h-6 rounded-full flex items-center justify-center"
          style={{ backgroundColor: hc ? '#000000' : theme.inkSecondary, color: '#FFFFFF', boxShadow: `0 0 0 2px ${theme.bgSurface}` }}
        >
          <Lock size={12} strokeWidth={2.5} />
        </span>
      )}
    </div>
  );
}
