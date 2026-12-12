import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';
import { AlertTriangle, Check, ChevronLeft, Clock, RefreshCw, Search, X, type LucideIcon } from 'lucide-react';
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
  // HC: the right half is outlined so the two halves of the bridge stay distinct
  const rightFill = settings.highContrast ? '#FFFFFF' : theme.brandAccent;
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
        stroke={settings.highContrast ? '#000000' : undefined}
        strokeWidth={settings.highContrast ? 2 : undefined}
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
  let border = `${theme.borderWidth}px solid ${settings.highContrast ? theme.borderHairline : theme.brandPrimary}`;

  if (variant === 'secondary') {
    bg = theme.bgSurface;
    color = settings.highContrast ? '#000000' : theme.brandPrimary;
    border = `${theme.borderWidth}px solid ${settings.highContrast ? theme.borderHairline : theme.brandPrimary}`;
  } else if (variant === 'terracotta') {
    bg = theme.bgSurface;
    color = settings.highContrast ? '#000000' : theme.brandAccentInk;
    border = `${theme.borderWidth}px solid ${settings.highContrast ? theme.borderHairline : theme.brandAccent}`;
  } else if (variant === 'danger') {
    bg = theme.statusDanger;
    color = '#FFFFFF';
    border = `${theme.borderWidth}px solid ${settings.highContrast ? theme.borderHairline : theme.statusDanger}`;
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
        if (variant === 'primary') hapticLight();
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
            ? '0 4px 14px -3px rgba(10, 108, 103, 0.32)'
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
      className="relative inline-flex items-center justify-center shrink-0 min-w-[54px] min-h-[44px] cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 rounded-full disabled:opacity-50"
    >
      <span
        aria-hidden="true"
        className="relative inline-flex items-center w-[54px] h-[32px] rounded-full p-[3px] transition-colors duration-200"
        style={{
          backgroundColor: checked ? theme.brandPrimary : theme.bgSubtle,
          border: isHC
            ? `2px solid ${theme.borderHairline}`
            : `1px solid ${checked ? theme.brandPrimary : theme.borderHairline}`,
        }}
      >
        <span
          className="w-[24px] h-[24px] rounded-full transition-transform duration-200"
          style={{
            backgroundColor: '#FFFFFF',
            border: isHC ? `2px solid ${theme.borderHairline}` : 'none',
            boxShadow: isHC ? 'none' : '0 2px 5px rgba(0,0,0,0.22)',
            transform: checked ? 'translateX(22px)' : 'translateX(0px)',
            transitionTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
          }}
        />
      </span>
    </button>
  );
}

export function StatusBadge({
  status,
  customLabel,
  tone,
}: {
  status: SessionStatus;
  customLabel?: string;
  /** Overrides the colour when the label is contextual (e.g. "Needs wrap-up"). */
  tone?: 'success' | 'warning' | 'danger';
}) {
  const { theme, scaled, settings } = useAccessibility();
  const base = getStatusDisplay(status, customLabel);
  const display = tone ? { ...base, tone } : base;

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
        border: `${theme.borderWidth}px solid ${settings.highContrast ? theme.borderHairline : fg}`,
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

  useEffect(() => {
    setFailed(false);
  }, [src]);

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

/**
 * Tracks the iOS "scroll edge": false while content sits at rest under the nav bar,
 * true once the sentinel (placed right below the bar / large title) scrolls under it.
 * Drives the compact-title fade and the transparent → material bar background.
 */
export function useScrollEdge(attachKey?: unknown) {
  const barRef = useRef<HTMLDivElement | null>(null);
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [barHeight, setBarHeight] = useState(44);

  useEffect(() => {
    const bar = barRef.current;
    const sentinel = sentinelRef.current;
    if (!bar || !sentinel || typeof IntersectionObserver === 'undefined') return;
    let io: IntersectionObserver | null = null;
    let lastHeight = -1;

    const setup = () => {
      const h = Math.round(bar.getBoundingClientRect().height);
      if (h <= 0 || h === lastHeight) return;
      lastHeight = h;
      setBarHeight(h);
      io?.disconnect();
      io = new IntersectionObserver(
        ([entry]) => {
          if (!entry) return;
          setCollapsed(!entry.isIntersecting && entry.boundingClientRect.top < h + 1);
        },
        { rootMargin: `-${h}px 0px 0px 0px`, threshold: 0 },
      );
      io.observe(sentinel);
    };

    setup();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(setup) : null;
    ro?.observe(bar);
    return () => {
      io?.disconnect();
      ro?.disconnect();
    };
  }, [attachKey]);

  return { barRef, sentinelRef, collapsed, barHeight };
}

/** iOS navigation-bar back button: chevron + label, tinted, no capsule. */
export function NavBackButton({
  onBack,
  label = 'Back',
  iconOnly = false,
}: {
  onBack: () => void;
  label?: string;
  iconOnly?: boolean;
}) {
  const { theme, scaled, settings } = useAccessibility();
  return (
    <button
      type="button"
      onClick={() => {
        hapticLight();
        onBack();
      }}
      aria-label={label === 'Back' ? 'Back' : `Back to ${label}`}
      className="sb-pressable inline-flex items-center -ml-2 pr-2 min-h-[44px] min-w-[44px] cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2"
      style={{
        color: settings.highContrast ? '#0B4642' : theme.brandPrimary,
        fontSize: `${Math.min(scaled(17), 21)}px`,
        fontWeight: settings.highContrast ? 700 : 400,
      }}
    >
      <ChevronLeft size={30} strokeWidth={2.2} aria-hidden="true" className="-mr-0.5" />
      {!iconOnly && <span className="truncate max-w-[96px]">{label}</span>}
    </button>
  );
}

/** iOS nav-bar text button (Cancel, Done, Skip…): tinted text, no capsule, never wraps. */
export function NavTextButton({
  onClick,
  children,
  emphasized = false,
  ariaLabel,
  disabled = false,
}: {
  onClick: () => void;
  children: React.ReactNode;
  emphasized?: boolean;
  ariaLabel?: string;
  disabled?: boolean;
}) {
  const { theme, scaled, settings } = useAccessibility();
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => {
        hapticLight();
        onClick();
      }}
      aria-label={ariaLabel}
      className="sb-pressable min-h-[44px] px-1 whitespace-nowrap cursor-pointer rounded-lg focus-visible:outline-none focus-visible:ring-2 disabled:opacity-40 disabled:cursor-default"
      style={{
        color: settings.highContrast ? '#0B4642' : theme.brandPrimary,
        fontSize: `${Math.min(scaled(17), 21)}px`,
        fontWeight: emphasized || settings.highContrast ? 600 : 400,
      }}
    >
      {children}
    </button>
  );
}

/** Round, plain icon button for nav bars (bell, +, share…). */
export function NavIconButton({
  onClick,
  ariaLabel,
  children,
  badge,
}: {
  onClick: () => void;
  ariaLabel: string;
  children: React.ReactNode;
  badge?: number;
}) {
  const { theme, settings } = useAccessibility();
  return (
    <button
      type="button"
      onClick={() => {
        hapticLight();
        onClick();
      }}
      aria-label={ariaLabel}
      className="sb-pressable relative w-11 h-11 rounded-full flex items-center justify-center cursor-pointer focus-visible:outline-none focus-visible:ring-2"
      style={{
        color: settings.highContrast ? '#000000' : theme.brandPrimary,
      }}
    >
      {children}
      {badge !== undefined && badge > 0 && (
        <span
          aria-hidden="true"
          className="absolute top-1 right-0.5 min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center text-[11px] font-bold tabular-nums"
          style={{ backgroundColor: settings.highContrast ? '#000000' : '#C8402F', color: '#FFFFFF' }}
        >
          {badge > 99 ? '99+' : badge}
        </span>
      )}
    </button>
  );
}

/**
 * Standard iOS inline navigation bar for pushed screens:
 * ‹ Back on the left, centred 17pt title, actions on the right.
 * Transparent at rest, material + hairline once content scrolls beneath it.
 */
export function TopBar({
  title,
  onBack,
  backLabel = 'Back',
  leftAction,
  rightAction,
}: {
  title: string;
  onBack?: () => void;
  backLabel?: string;
  /** Replaces the back button, e.g. a modal-style Cancel. */
  leftAction?: React.ReactNode;
  rightAction?: React.ReactNode;
}) {
  const { theme, scaled } = useAccessibility();
  const { barRef, sentinelRef, collapsed } = useScrollEdge();

  return (
    <>
      <header
        ref={barRef}
        data-collapsed={collapsed ? 'true' : 'false'}
        className="sb-nav-bar sb-nav-separator sticky top-0 z-20 pt-safe"
      >
        <div className="h-11 px-4 sm:px-6 grid items-center gap-2" style={{ gridTemplateColumns: '1fr auto 1fr' }}>
          <div className="flex items-center min-w-0">
            {leftAction ?? (onBack ? <NavBackButton onBack={onBack} label={backLabel} /> : null)}
          </div>
          <h1
            className="font-editorial font-semibold truncate text-center max-w-[58vw]"
            style={{ fontSize: `${Math.min(scaled(17), 21)}px`, color: theme.inkPrimary }}
          >
            {title}
          </h1>
          <div className="flex items-center justify-end gap-1 min-w-0">{rightAction}</div>
        </div>
      </header>
      <div ref={sentinelRef} aria-hidden="true" className="h-px -mb-px" />
    </>
  );
}

/**
 * iOS large-title header for tab roots (App Store / Settings pattern):
 * a 34pt title that scrolls away and hands off to a centred compact title in the bar.
 * `accessory` scrolls with the title (search field); `pinnedAccessory` sticks under the bar.
 */
export function LargeTitleHeader({
  title,
  compactTitle,
  subtitle,
  leading,
  trailing,
  accessory,
  pinnedAccessory,
  titleAdornment,
}: {
  title: string;
  compactTitle?: string;
  subtitle?: React.ReactNode;
  leading?: React.ReactNode;
  trailing?: React.ReactNode;
  accessory?: React.ReactNode;
  pinnedAccessory?: React.ReactNode;
  titleAdornment?: React.ReactNode;
}) {
  const { theme, scaled } = useAccessibility();
  const { barRef, sentinelRef, collapsed, barHeight } = useScrollEdge();
  const state = collapsed ? 'true' : 'false';

  return (
    <>
      <div
        ref={barRef}
        data-collapsed={state}
        className={`sb-nav-bar sticky top-0 z-20 pt-safe ${pinnedAccessory ? '' : 'sb-nav-separator'}`}
      >
        <div className="h-11 px-4 sm:px-6 grid items-center gap-2" style={{ gridTemplateColumns: '1fr auto 1fr' }}>
          <div className="flex items-center min-w-0">{leading}</div>
          <div
            className="sb-nav-compact-title font-editorial font-semibold truncate text-center max-w-[52vw]"
            style={{
              opacity: collapsed ? 1 : 0,
              fontSize: `${Math.min(scaled(17), 21)}px`,
              color: theme.inkPrimary,
            }}
            aria-hidden={!collapsed}
          >
            {compactTitle ?? title}
          </div>
          <div className="flex items-center justify-end gap-2 min-w-0">{trailing}</div>
        </div>
      </div>

      <div className="px-4 sm:px-6 pt-0.5 pb-2 w-full max-w-5xl mx-auto">
        <div className="flex items-center gap-2 min-w-0">
          <h1
            className="font-editorial font-bold truncate"
            style={{
              fontSize: `${Math.min(scaled(34), 42)}px`,
              lineHeight: 1.12,
              letterSpacing: '-0.01em',
              color: theme.inkPrimary,
            }}
          >
            {title}
          </h1>
          {titleAdornment}
        </div>
        {subtitle ? (
          <div className="mt-0.5" style={{ color: theme.inkSecondary, fontSize: `${scaled(15)}px` }}>
            {subtitle}
          </div>
        ) : null}
      </div>
      <div ref={sentinelRef} aria-hidden="true" className="h-px -mb-px" />

      {accessory ? <div className="px-4 sm:px-6 pb-3 w-full max-w-5xl mx-auto">{accessory}</div> : null}

      {pinnedAccessory ? (
        <div
          data-collapsed={state}
          className="sb-nav-bar sb-nav-separator sticky z-20"
          style={{ top: `${barHeight}px` }}
        >
          <div className="px-4 sm:px-6 w-full max-w-5xl mx-auto">{pinnedAccessory}</div>
        </div>
      ) : null}
    </>
  );
}

/** Renders overlays (sheets, dialogs) at the document root so they sit above the tab bar. */
export function Portal({ children }: { children: React.ReactNode }) {
  if (typeof document === 'undefined') return null;
  return createPortal(children, document.body);
}

export function OfflineBanner({
  message = 'You are offline. Reconnect, then try again.',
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
  icon: Icon,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  /** A symbol that says what is missing (iOS ContentUnavailableView style). Falls back to the bridge arch. */
  icon?: LucideIcon;
}) {
  const { theme, settings } = useAccessibility();

  return (
    <div className="py-12 px-6 flex flex-col items-center justify-center text-center gap-4">
      {Icon ? (
        <div
          className="w-[88px] h-[88px] rounded-full flex items-center justify-center"
          style={{
            backgroundColor: settings.highContrast ? '#FFFFFF' : theme.bgSubtle,
            border: settings.highContrast ? '2px solid #000000' : 'none',
            color: settings.highContrast ? '#000000' : theme.inkSecondary,
          }}
          aria-hidden="true"
        >
          <Icon size={40} strokeWidth={1.6} />
        </div>
      ) : (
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
      )}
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

/** The one search field (iOS UISearchBar): Explore, Search, Messages and Circles all use this look. */
export function SearchField({
  value,
  onChange,
  placeholder = 'Search',
  ariaLabel,
  autoFocus,
  onSubmit,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  ariaLabel: string;
  autoFocus?: boolean;
  /** Return key pressed with a non-empty value. */
  onSubmit?: (value: string) => void;
}) {
  const { theme, scaled, settings } = useAccessibility();
  return (
    <label
      className="sb-glass-pill flex items-center gap-2 pl-3 min-h-[40px] rounded-[10px] cursor-text"
      style={{ border: settings.highContrast ? '2px solid #000000' : undefined }}
    >
      <Search size={18} className="shrink-0" style={{ color: theme.inkSecondary }} aria-hidden="true" />
      <input
        type="search"
        autoFocus={autoFocus}
        aria-label={ariaLabel}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        enterKeyHint="search"
        onKeyDown={(e) => {
          if (e.key === 'Enter' && onSubmit && value.trim()) {
            e.preventDefault();
            onSubmit(value.trim());
            (e.target as HTMLInputElement).blur();
          }
        }}
        placeholder={placeholder}
        className="sb-search-input flex-1 min-w-0 bg-transparent outline-none"
        style={{ fontSize: `${Math.min(scaled(17), 21)}px`, color: theme.inkPrimary }}
      />
      {value ? (
        <button
          type="button"
          onClick={() => onChange('')}
          aria-label="Clear search"
          className="min-w-[40px] min-h-[40px] flex items-center justify-center cursor-pointer"
          style={{ color: theme.inkSecondary }}
        >
          <span
            className="w-[18px] h-[18px] rounded-full flex items-center justify-center"
            style={{ backgroundColor: theme.inkSecondary, color: theme.bgSurface, opacity: 0.85 }}
          >
            <X size={12} strokeWidth={3} aria-hidden="true" />
          </span>
        </button>
      ) : (
        <span className="w-2" aria-hidden="true" />
      )}
    </label>
  );
}

export type MainTab = 'explore' | 'sessions' | 'messages' | 'profile';

export interface SegmentedOption<T extends string> {
  id: T;
  label: string;
  badge?: number;
  /** What the badge counts, spoken after the label, e.g. "2 need you". */
  badgeLabel?: string;
}

/**
 * iOS segmented control: tap (or arrow keys) to select, sliding thumb.
 * Plain click handlers so VoiceOver / Switch Control / Voice Control all work.
 * (Name kept for existing call sites.)
 */
export function DraggableSegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
  variant = 'tabs',
}: {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (next: T) => void;
  ariaLabel: string;
  /** 'tabs' switches views (tablist); 'choice' is a form answer (radiogroup), so screen readers say what it is. */
  variant?: 'tabs' | 'choice';
}) {
  const { theme, settings, scaled } = useAccessibility();
  const isChoice = variant === 'choice';
  const activeIndex = Math.max(
    0,
    options.findIndex((o) => o.id === value),
  );
  const isHC = settings.highContrast;

  const select = (next: T) => {
    if (next === value) return;
    hapticSelection();
    onChange(next);
  };

  return (
    <div
      className="sb-glass-segment-track relative p-[2px] rounded-[10px] select-none"
      role={isChoice ? 'radiogroup' : 'tablist'}
      aria-label={ariaLabel}
    >
      <div
        className="relative grid items-center"
        style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
      >
        <motion.span
          aria-hidden="true"
          className="sb-glass-segment-thumb pointer-events-none absolute top-0 bottom-0 left-0 rounded-[8px]"
          style={{ width: `${100 / Math.max(1, options.length)}%` }}
          initial={false}
          animate={{ x: `${activeIndex * 100}%` }}
          transition={
            settings.reduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 500, damping: 40, mass: 0.8 }
          }
        />

        {options.map((opt, idx) => {
          const selected = value === opt.id;
          const showBadge = opt.badge !== undefined && opt.badge > 0;
          return (
            <button
              key={opt.id}
              type="button"
              role={isChoice ? 'radio' : 'tab'}
              aria-selected={isChoice ? undefined : selected}
              aria-checked={isChoice ? selected : undefined}
              aria-label={showBadge && opt.badgeLabel ? `${opt.label}, ${opt.badgeLabel}` : undefined}
              onClick={() => select(opt.id)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight') {
                  e.preventDefault();
                  const next = options[(idx + 1) % options.length];
                  if (next) select(next.id);
                } else if (e.key === 'ArrowLeft') {
                  e.preventDefault();
                  const prev = options[(idx - 1 + options.length) % options.length];
                  if (prev) select(prev.id);
                }
              }}
              className="relative z-10 min-h-[36px] px-2 py-1 rounded-[8px] flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2"
              style={{
                color: selected ? (isHC ? '#FFFFFF' : theme.inkPrimary) : isHC ? '#000000' : theme.inkPrimary,
                fontWeight: selected ? 600 : 500,
                // Grows with text size like UISegmentedControl, capped so it stays a control
                fontSize: `${Math.min(scaled(13), 19)}px`,
              }}
            >
              <span className="line-clamp-2 text-center leading-tight [overflow-wrap:normal] [word-break:normal]">{opt.label}</span>
              {showBadge && (
                <span
                  className="min-w-[18px] h-[18px] px-1 rounded-full inline-flex items-center justify-center text-[11px] font-semibold tabular-nums"
                  style={{
                    backgroundColor: selected ? (isHC ? '#FFFFFF' : theme.brandPrimary) : 'var(--sb-control-fill)',
                    color: selected ? (isHC ? '#0B4642' : theme.brandPrimaryInk) : theme.inkSecondary,
                  }}
                >
                  {opt.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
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

/**
 * Header above an inset-grouped list of rows (iOS footnote caps), optionally with a trailing
 * text action such as Clear. Headers for groups of content cards use bold sentence case instead.
 */
export function ListSectionHeader({
  id,
  children,
  trailing,
}: {
  id?: string;
  children: React.ReactNode;
  trailing?: React.ReactNode;
}) {
  const { theme, scaled } = useAccessibility();
  return (
    <div className="flex items-center justify-between px-4 min-h-[28px]">
      <h2
        id={id}
        className="uppercase"
        style={{ fontSize: `${Math.min(scaled(13), 17)}px`, color: theme.inkSecondary, letterSpacing: '0.02em' }}
      >
        {children}
      </h2>
      {trailing}
    </div>
  );
}
