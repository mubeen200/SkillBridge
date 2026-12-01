import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Calendar,
  Check,
  Clock,
  Compass,
  MessageSquare,
  RefreshCw,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useAccessibility } from '../context/AccessibilityContext';
import type { SessionStatus } from '../types/api';
import { hapticLight, hapticSelection } from '../utils/haptics';
import { getStatusDisplay } from '../utils/logic';

export function SkillBridgeLogo({
  size = 44,
  animated = false,
}: {
  size?: number;
  animated?: boolean;
}) {
  const { theme, settings } = useAccessibility();
  const shouldAnimate = animated && !settings.reduceMotion;
  const leftFill = theme.brandPrimary;
  const rightFill = settings.highContrast ? '#000000' : theme.brandAccent;
  const sparkFill = settings.highContrast ? '#000000' : theme.inkPrimary;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="SkillBridge"
    >
      {/* Left arch: the skill you share */}
      <path
        id="sb-left"
        d="M8 51V24A15 15 0 0 1 32 12A15 15 0 0 0 26 24V53A2 2 0 0 1 24 55H12A4 4 0 0 1 8 51Z"
        fill={leftFill}
        className={shouldAnimate ? 'sb-pillar-left' : undefined}
      />

      {/* Right arch: the skill you seek */}
      <path
        id="sb-right"
        d="M56 51V24A15 15 0 0 0 32 12A15 15 0 0 1 38 24V53A2 2 0 0 0 40 55H52A4 4 0 0 0 56 51Z"
        fill={rightFill}
        className={shouldAnimate ? 'sb-pillar-right' : undefined}
      />

      {/* Keystone: the moment of exchange */}
      <circle
        id="sb-spark"
        cx="32"
        cy="12"
        r="3.5"
        fill={sparkFill}
        className={shouldAnimate ? 'sb-keystone-pop' : undefined}
      />
    </svg>
  );
}

type TextVariant = 'screenTitle' | 'sectionHeader' | 'cardTitle' | 'body' | 'caption';

const BASE_SIZES: Record<TextVariant, number> = {
  screenTitle: 24,
  sectionHeader: 18,
  cardTitle: 16,
  body: 15,
  caption: 13,
};

export function AppText({
  variant = 'body',
  as = 'p',
  muted = false,
  editorial = false,
  className = '',
  children,
  id,
}: {
  variant?: TextVariant;
  as?: 'h1' | 'h2' | 'h3' | 'p' | 'span' | 'label';
  muted?: boolean;
  editorial?: boolean;
  className?: string;
  children: React.ReactNode;
  id?: string;
}) {
  const { scaled, settings } = useAccessibility();
  const Tag = as;
  const fontSize = scaled(BASE_SIZES[variant]);
  const isHeading = variant === 'screenTitle' || variant === 'sectionHeader' || editorial;
  const fontWeight =
    variant === 'screenTitle' || settings.highContrast
      ? 700
      : variant === 'sectionHeader' || variant === 'cardTitle'
        ? 600
        : variant === 'caption'
          ? 500
          : 400;

  return (
    <Tag
      id={id}
      className={`${isHeading ? 'font-editorial' : 'font-ui'} ${className}`}
      style={{
        fontSize: `${fontSize}px`,
        lineHeight: variant === 'body' ? 1.45 : 1.3,
        fontWeight,
        color: muted ? 'var(--sb-ink-secondary)' : undefined,
      }}
    >
      {children}
    </Tag>
  );
}

type ButtonVariant = 'primary' | 'secondary' | 'terracotta' | 'danger' | 'ghost';

export function AppButton({
  children,
  variant = 'primary',
  fullWidth = false,
  size = 'md',
  className = '',
  disabled = false,
  type = 'button',
  onClick,
  ariaLabel,
  id,
}: {
  children: React.ReactNode;
  variant?: ButtonVariant;
  fullWidth?: boolean;
  size?: 'md' | 'lg';
  className?: string;
  disabled?: boolean;
  type?: 'button' | 'submit' | 'reset';
  onClick?: () => void;
  ariaLabel?: string;
  id?: string;
}) {
  const { settings, scaled, theme } = useAccessibility();
  const minHeight = settings.highContrast ? 54 : size === 'lg' ? 52 : 48;
  const radius = settings.highContrast ? '10px' : '9999px';

  let bg = theme.brandPrimary;
  let color = theme.brandPrimaryInk;
  let border = `${theme.borderWidth}px solid ${settings.highContrast ? '#1C1917' : theme.brandPrimary}`;

  if (variant === 'secondary') {
    bg = theme.bgSurface;
    color = settings.highContrast ? '#000000' : theme.brandPrimary;
    border = `${theme.borderWidth}px solid ${settings.highContrast ? '#1C1917' : theme.brandPrimary}`;
  } else if (variant === 'terracotta') {
    bg = theme.bgSurface;
    color = settings.highContrast ? '#000000' : theme.brandAccentInk;
    border = `${theme.borderWidth}px solid ${settings.highContrast ? '#1C1917' : theme.brandAccent}`;
  } else if (variant === 'danger') {
    bg = theme.statusDanger;
    color = '#FFFFFF';
    border = `${theme.borderWidth}px solid ${settings.highContrast ? '#000000' : theme.statusDanger}`;
  } else if (variant === 'ghost') {
    bg = 'transparent';
    color = theme.inkPrimary;
    border = '1px solid transparent';
  }

  return (
    <button
      id={id}
      type={type}
      disabled={disabled}
      onClick={() => {
        hapticLight();
        onClick?.();
      }}
      aria-label={ariaLabel}
      className={`sb-pressable inline-flex items-center justify-center gap-2 px-5 font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${
        fullWidth ? 'w-full' : ''
      } ${className}`}
      style={{
        minHeight: `${minHeight}px`,
        borderRadius: radius,
        backgroundColor: bg,
        color,
        border,
        boxShadow:
          !settings.highContrast && variant === 'primary'
            ? '0 4px 14px -3px rgba(17, 94, 89, 0.34)'
            : undefined,
        fontSize: `${scaled(size === 'lg' ? 15 : 14)}px`,
        lineHeight: 1.25,
      }}
    >
      {children}
    </button>
  );
}

export function IOSSwitch({
  checked,
  onChange,
  ariaLabel,
  disabled = false,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  ariaLabel: string;
  disabled?: boolean;
}) {
  const { theme, settings } = useAccessibility();
  const isHC = settings.highContrast;

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={() => {
        hapticSelection();
        onChange(!checked);
      }}
      className="relative inline-flex items-center shrink-0 w-[54px] h-[32px] rounded-full p-[3px] transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:opacity-50"
      style={{
        backgroundColor: checked ? theme.brandPrimary : theme.bgSubtle,
        border: isHC
          ? '2px solid #1C1917'
          : `1px solid ${checked ? theme.brandPrimary : theme.borderHairline}`,
      }}
    >
      <span
        aria-hidden="true"
        className="w-[24px] h-[24px] rounded-full transition-transform duration-200"
        style={{
          backgroundColor: '#FFFFFF',
          border: isHC ? '2px solid #1C1917' : 'none',
          boxShadow: isHC ? 'none' : '0 2px 5px rgba(0,0,0,0.22)',
          transform: checked ? 'translateX(22px)' : 'translateX(0px)',
          transitionTimingFunction: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
        }}
      />
    </button>
  );
}

export function StatusBadge({
  status,
  customLabel,
}: {
  status: SessionStatus;
  customLabel?: string;
}) {
  const { theme, scaled, settings } = useAccessibility();
  const display = getStatusDisplay(status, customLabel);

  const bg =
    display.tone === 'success'
      ? theme.statusSuccessBg
      : display.tone === 'warning'
        ? theme.statusWarningBg
        : theme.statusDangerBg;
  const fg =
    display.tone === 'success'
      ? theme.statusSuccess
      : display.tone === 'warning'
        ? theme.statusWarning
        : theme.statusDanger;

  const Icon =
    display.tone === 'success' ? Check : display.tone === 'warning' ? Clock : X;

  return (
    <span
      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-semibold"
      style={{
        backgroundColor: bg,
        color: settings.highContrast ? '#000000' : fg,
        border: `${theme.borderWidth}px solid ${settings.highContrast ? '#1C1917' : fg}`,
        fontSize: `${scaled(12)}px`,
      }}
    >
      <Icon size={14} strokeWidth={2.5} aria-hidden="true" />
      <span>{display.label}</span>
    </span>
  );
}

export function Avatar({
  src,
  name,
  size = 44,
}: {
  src?: string;
  name: string;
  size?: number;
}) {
  const { theme } = useAccessibility();
  const [failed, setFailed] = useState(false);

  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? '')
    .join('');

  if (!src || failed) {
    return (
      <div
        aria-label={name}
        className="rounded-full flex items-center justify-center font-semibold shrink-0 select-none"
        style={{
          width: `${size}px`,
          height: `${size}px`,
          backgroundColor: theme.brandPrimarySoft,
          color: theme.brandPrimary,
          border: `${theme.borderWidth}px solid ${theme.borderHairline}`,
          fontSize: `${Math.max(13, Math.round(size * 0.36))}px`,
        }}
      >
        {initials || 'SB'}
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={name}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="rounded-full object-cover shrink-0"
      style={{
        width: `${size}px`,
        height: `${size}px`,
        border: `${theme.borderWidth}px solid ${theme.borderHairline}`,
      }}
    />
  );
}

export function TopBar({
  title,
  onBack,
  backLabel = 'Back',
  rightAction,
}: {
  title: string;
  onBack?: () => void;
  backLabel?: string;
  rightAction?: React.ReactNode;
}) {
  const { theme, scaled } = useAccessibility();

  return (
    <header
      className="sb-header-glass sticky top-0 z-20 px-4 sm:px-6 py-2.5 flex items-center justify-between gap-2"
      style={{
        borderBottom: `${theme.borderWidth}px solid ${theme.borderHairline}`,
      }}
    >
      <div className="flex items-center gap-1 min-w-0">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            aria-label={backLabel}
            className="inline-flex items-center gap-1 min-w-[48px] min-h-[48px] -ml-2 px-2 rounded-lg font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2"
            style={{ color: theme.inkPrimary, fontSize: `${scaled(14)}px` }}
          >
            <ArrowLeft size={20} style={{ color: theme.brandPrimary }} aria-hidden="true" />
            <span className="hidden sm:inline">{backLabel}</span>
          </button>
        )}
        <h1
          className="font-editorial font-semibold truncate"
          style={{ fontSize: `${Math.min(24, scaled(20))}px`, color: theme.inkPrimary }}
        >
          {title}
        </h1>
      </div>
      {rightAction ? <div className="shrink-0">{rightAction}</div> : null}
    </header>
  );
}

export function OfflineBanner({
  message = "You're offline — showing saved data",
  onRetry,
  retrying = false,
}: {
  message?: string;
  onRetry: () => void;
  retrying?: boolean;
}) {
  const { theme, scaled } = useAccessibility();

  return (
    <div
      role="status"
      aria-live="polite"
      className="w-full px-4 py-2.5 flex items-center justify-between gap-3"
      style={{
        backgroundColor: theme.statusWarningBg,
        borderBottom: `${theme.borderWidth}px solid ${theme.statusWarning}`,
      }}
    >
      <div className="flex items-center gap-2 min-w-0">
        <AlertTriangle size={18} style={{ color: theme.statusWarning }} className="shrink-0" aria-hidden="true" />
        <span
          className="font-semibold"
          style={{ color: theme.statusWarning, fontSize: `${scaled(13)}px` }}
        >
          {message}
        </span>
      </div>
      <button
        type="button"
        onClick={onRetry}
        disabled={retrying}
        className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 rounded-full font-semibold shrink-0 cursor-pointer"
        style={{
          backgroundColor: theme.bgSurface,
          color: theme.statusWarning,
          border: `1.5px solid ${theme.statusWarning}`,
          fontSize: `${scaled(13)}px`,
        }}
      >
        <RefreshCw size={14} className={retrying ? 'animate-spin' : ''} aria-hidden="true" />
        <span>{retrying ? 'Retrying...' : 'Retry'}</span>
      </button>
    </div>
  );
}

export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  const { theme } = useAccessibility();

  return (
    <div className="py-12 px-6 flex flex-col items-center justify-center text-center gap-4">
      <div className="w-28 h-24 flex items-center justify-center" aria-hidden="true">
        <svg viewBox="0 0 120 96" fill="none" className="w-full h-full">
          <path
            d="M16 62C30 34 90 34 104 62"
            stroke={theme.brandPrimary}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <path
            d="M26 62C38 42 82 42 94 62"
            stroke={theme.brandAccent}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray="4 5"
          />
          <path
            d="M16 62V76M104 62V76"
            stroke={theme.brandPrimary}
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="44" cy="40" r="5" fill={theme.bgCanvas} stroke={theme.brandPrimary} strokeWidth="2.5" />
          <circle cx="76" cy="40" r="5" fill={theme.bgCanvas} stroke={theme.brandAccent} strokeWidth="2.5" />
          <circle cx="60" cy="24" r="4" fill={theme.brandAccent} />
          <path d="M8 76H112" stroke={theme.borderHairline} strokeWidth="2" strokeLinecap="round" />
        </svg>
      </div>
      <div className="max-w-xs flex flex-col gap-1.5">
        <AppText variant="sectionHeader" as="h2">
          {title}
        </AppText>
        <AppText variant="body" muted>
          {description}
        </AppText>
      </div>
      {actionLabel && onAction && (
        <AppButton onClick={onAction} size="lg">
          {actionLabel}
        </AppButton>
      )}
    </div>
  );
}

export type MainTab = 'explore' | 'sessions' | 'messages' | 'profile';

export function BottomTabBar({
  activeTab,
  onSelectTab,
  unreadMessages = 0,
  pendingSessions = 0,
}: {
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
  unreadMessages?: number;
  pendingSessions?: number;
}) {
  const { theme, settings, scaled } = useAccessibility();

  const tabs: { id: MainTab; label: string; icon: React.ComponentType<{ size?: number; strokeWidth?: number }>; badge?: number }[] = [
    { id: 'explore', label: 'Explore', icon: Compass },
    { id: 'sessions', label: 'Sessions', icon: Calendar, badge: pendingSessions },
    { id: 'messages', label: 'Messages', icon: MessageSquare, badge: unreadMessages },
    { id: 'profile', label: 'Profile', icon: UserIcon },
  ];

  return (
    <nav
      aria-label="Main navigation"
      className="sticky bottom-0 z-30 w-full px-2 pt-1.5 pb-safe backdrop-blur-xl"
      style={{
        backgroundColor: settings.highContrast
          ? '#FFFFFF'
          : 'color-mix(in srgb, var(--sb-surface) 90%, transparent)',
        borderTop: `${theme.borderWidth}px solid ${theme.borderHairline}`,
        boxShadow: 'var(--sb-shadow-nav)',
      }}
    >
      <div className="grid grid-cols-4 gap-1 max-w-3xl mx-auto">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                hapticLight();
                if (isActive) {
                  window.scrollTo({
                    top: 0,
                    behavior: settings.reduceMotion ? 'auto' : 'smooth',
                  });
                } else {
                  onSelectTab(tab.id);
                }
              }}
              aria-current={isActive ? 'page' : undefined}
              aria-label={tab.label}
              className="sb-pressable relative flex flex-col items-center justify-center gap-1 min-h-[56px] py-1 px-1 rounded-xl font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2"
              style={{
                backgroundColor:
                  settings.highContrast && isActive
                    ? theme.brandPrimary
                    : settings.highContrast
                      ? '#FFFFFF'
                      : 'transparent',
                color:
                  settings.highContrast && isActive
                    ? '#FFFFFF'
                    : settings.highContrast
                      ? '#000000'
                      : isActive
                        ? theme.brandPrimary
                        : theme.inkSecondary,
                border: settings.highContrast ? '2px solid #1C1917' : '1px solid transparent',
              }}
            >
              <div
                className="relative flex items-center justify-center px-3.5 py-1 rounded-full transition-colors"
                style={{
                  backgroundColor:
                    !settings.highContrast && isActive ? theme.brandPrimarySoft : 'transparent',
                }}
              >
                <Icon size={20} strokeWidth={isActive ? 2.4 : 1.9} />
                {tab.badge && tab.badge > 0 ? (
                  <span
                    className="absolute -top-1 right-0.5 min-w-[17px] h-[17px] px-1 rounded-full flex items-center justify-center text-[10px] font-bold tabular-nums"
                    style={{
                      backgroundColor: theme.brandAccent,
                      color: '#FFFFFF',
                    }}
                  >
                    {tab.badge}
                  </span>
                ) : null}
              </div>
              <span
                className="leading-tight truncate max-w-full"
                style={{
                  fontSize: `${Math.min(13.5, scaled(11.5))}px`,
                  fontWeight: isActive ? 700 : 500,
                }}
              >
                {tab.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export function SkillCardSkeleton() {
  return (
    <div className="sb-card overflow-hidden">
      <div className="sb-skeleton w-full h-40 rounded-none" />
      <div className="p-4 flex flex-col gap-3">
        <div className="sb-skeleton h-5 w-3/4" />
        <div className="flex items-center gap-2.5">
          <div className="sb-skeleton w-9 h-9 rounded-full" />
          <div className="flex-1 flex flex-col gap-1.5">
            <div className="sb-skeleton h-3.5 w-1/3" />
            <div className="sb-skeleton h-3 w-1/4" />
          </div>
        </div>
        <div className="flex gap-2 pt-2">
          <div className="sb-skeleton h-6 w-20 rounded-full" />
          <div className="sb-skeleton h-6 w-24 rounded-full" />
        </div>
      </div>
    </div>
  );
}
