import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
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
            transitionTimingFunction: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
          }}
        />
      </span>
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
  const { theme, scaled, settings } = useAccessibility();
  const isHC = settings.highContrast;

  return (
    <header
      className="sb-header-glass sticky top-0 z-20 px-4 sm:px-6 py-2.5 flex items-center justify-between gap-2"
      style={{
        borderBottom: `${theme.borderWidth}px solid ${theme.borderHairline}`,
      }}
    >
      <div className="flex items-center gap-2.5 min-w-0">
        {onBack && (
          <button
            type="button"
            onClick={() => {
              hapticLight();
              onBack();
            }}
            aria-label={backLabel}
            className={`sb-pressable inline-flex items-center justify-center gap-1.5 min-w-[42px] h-[42px] sm:px-3.5 rounded-full font-semibold shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 ${
              isHC ? '' : 'sb-glass-pill'
            }`}
            style={{
              backgroundColor: isHC ? '#FFFFFF' : undefined,
              color: theme.inkPrimary,
              border: isHC ? '2px solid #000000' : undefined,
              fontSize: `${scaled(13.5)}px`,
            }}
          >
            <ArrowLeft size={19} strokeWidth={2.2} aria-hidden="true" />
            <span className="hidden sm:inline">{backLabel}</span>
          </button>
        )}
        <h1
          className="font-editorial font-semibold truncate"
          style={{ fontSize: `${scaled(20)}px`, color: theme.inkPrimary }}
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

const LIQUID_REFRACT_MAP_URI = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="360" height="72" viewBox="0 0 360 72">
    <defs>
      <linearGradient id="topRim" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="rgb(128,238,128)" stop-opacity="1"/>
        <stop offset="100%" stop-color="rgb(128,128,128)" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="botRim" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="rgb(128,128,128)" stop-opacity="0"/>
        <stop offset="100%" stop-color="rgb(128,18,128)" stop-opacity="1"/>
      </linearGradient>
      <linearGradient id="leftRim" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="rgb(232,128,128)" stop-opacity="1"/>
        <stop offset="100%" stop-color="rgb(128,128,128)" stop-opacity="0"/>
      </linearGradient>
      <linearGradient id="rightRim" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stop-color="rgb(128,128,128)" stop-opacity="0"/>
        <stop offset="100%" stop-color="rgb(24,128,128)" stop-opacity="1"/>
      </linearGradient>
    </defs>
    <rect width="360" height="72" fill="rgb(128,128,128)"/>
    <rect x="0" y="0" width="360" height="17" fill="url(#topRim)"/>
    <rect x="0" y="55" width="360" height="17" fill="url(#botRim)"/>
    <rect x="0" y="0" width="38" height="72" fill="url(#leftRim)"/>
    <rect x="322" y="0" width="38" height="72" fill="url(#rightRim)"/>
  </svg>`,
)}`;

function supportsChromiumBackdropSvgFilter(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent;
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (isIOS) return false;
  return 'chrome' in window && !/Firefox/i.test(ua);
}

export function BottomTabBar({
  activeTab,
  onSelectTab,
  onScrollToTop,
  unreadMessages = 0,
  pendingSessions = 0,
  userAvatar,
  userName,
}: {
  activeTab: MainTab;
  onSelectTab: (tab: MainTab) => void;
  onScrollToTop?: () => void;
  unreadMessages?: number;
  pendingSessions?: number;
  userAvatar?: string;
  userName?: string;
}) {
  const { theme, settings, scaled } = useAccessibility();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const lastHapticIdxRef = useRef<number>(-1);
  const pointerStartXRef = useRef<number>(0);
  const didDragRef = useRef<boolean>(false);
  const lastPointerCommitAtRef = useRef<number>(0);

  const [dragging, setDragging] = useState(false);
  const [dragPct, setDragPct] = useState<number>(0);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const tabs: {
    id: MainTab;
    label: string;
    icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
    badge?: number;
  }[] = [
    { id: 'explore', label: 'Explore', icon: Compass },
    { id: 'sessions', label: 'Sessions', icon: Calendar, badge: pendingSessions },
    { id: 'messages', label: 'Messages', icon: MessageSquare, badge: unreadMessages },
    { id: 'profile', label: userName ? 'You' : 'Profile', icon: UserIcon },
  ];

  const activeIndex = Math.max(0, tabs.findIndex((t) => t.id === activeTab));
  const currentVisualIdx = hoverIdx !== null ? hoverIdx : activeIndex;

  const computeFromClientX = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return { pct: activeIndex * 100, idx: activeIndex };
    const slotW = rect.width / tabs.length;
    const relX = clientX - rect.left;
    const clampedCenter = Math.max(slotW / 2, Math.min(rect.width - slotW / 2, relX));
    const leftPx = clampedCenter - slotW / 2;
    const pct = (leftPx / slotW) * 100;
    const idx = Math.max(0, Math.min(tabs.length - 1, Math.floor(relX / slotW)));
    return { pct, idx };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect) return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore WebKit synthetic pointer capture errors
    }
    pointerStartXRef.current = e.clientX;
    didDragRef.current = false;
    const { pct, idx } = computeFromClientX(e.clientX);
    setDragPct(pct);
    setHoverIdx(idx);
    lastHapticIdxRef.current = idx;
    setDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    if (Math.abs(e.clientX - pointerStartXRef.current) > 6) {
      didDragRef.current = true;
    }
    const { pct, idx } = computeFromClientX(e.clientX);
    setDragPct(pct);
    setHoverIdx(idx);
    if (idx !== lastHapticIdxRef.current) {
      lastHapticIdxRef.current = idx;
      hapticSelection();
    }
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>, commit: boolean) => {
    if (!dragging) return;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore WebKit pointer capture release errors
    }
    const { idx } = computeFromClientX(e.clientX);
    setDragging(false);
    setHoverIdx(null);

    if (commit) {
      lastPointerCommitAtRef.current = Date.now();
      const targetTab = tabs[idx]?.id ?? activeTab;
      hapticLight();
      if (targetTab === activeTab) {
        if (!didDragRef.current) {
          if (onScrollToTop) {
            onScrollToTop();
          } else {
            window.scrollTo({
              top: 0,
              behavior: settings.reduceMotion ? 'auto' : 'smooth',
            });
          }
        }
      } else {
        onSelectTab(targetTab);
      }
    }
  };

  const isHC = settings.highContrast;
  const isDark = theme.mode === 'dark';
  const useSvgRefraction = !isHC && !settings.reduceMotion && supportsChromiumBackdropSvgFilter();

  // Horizontal center (0–100%) of the active/dragged droplet for live specular rim glints
  const glintCenterPct = dragging
    ? ((dragPct / 100 + 0.5) / tabs.length) * 100
    : ((activeIndex + 0.5) / tabs.length) * 100;

  return (
    <div
      className="pointer-events-none px-4"
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: 0,
        zIndex: 35,
        transform: 'translate3d(0, 0, 0)',
        WebkitTransform: 'translate3d(0, 0, 0)',
        paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)',
      }}
    >
      {/* Progressive real curved-edge optical refraction SVG filter (used strictly on Chromium) */}
      {useSvgRefraction && (
        <svg
          aria-hidden="true"
          width="0"
          height="0"
          style={{ position: 'absolute', pointerEvents: 'none' }}
        >
          <defs>
            <filter
              id="sb-liquid-refract"
              x="0%"
              y="0%"
              width="100%"
              height="100%"
              colorInterpolationFilters="sRGB"
            >
              <feImage
                href={LIQUID_REFRACT_MAP_URI}
                result="refractMap"
                preserveAspectRatio="none"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="refractMap"
                scale="15"
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          </defs>
        </svg>
      )}

      <nav
        aria-label="Main navigation"
        className="sb-liquid-glass pointer-events-auto max-w-md mx-auto rounded-full p-1.5 select-none"
        style={
          useSvgRefraction
            ? {
                backdropFilter: isDark
                  ? 'url(#sb-liquid-refract) blur(2.5px) saturate(215%) brightness(1.1) contrast(1.06)'
                  : 'url(#sb-liquid-refract) blur(2.5px) saturate(200%) contrast(1.06) brightness(1.03)',
              }
            : undefined
        }
      >
        {/* Live finger-tracking specular rim highlights along top & bottom curved glass edges */}
        {!isHC && (
          <>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-0 h-[2px] rounded-full"
              style={{
                left: `calc(${glintCenterPct}% - 44px)`,
                width: '88px',
                zIndex: 3,
                background: isDark
                  ? 'linear-gradient(90deg, transparent, rgba(255,255,255,0.9), rgba(153,246,228,0.65), transparent)'
                  : 'linear-gradient(90deg, transparent, rgba(255,255,255,1), rgba(204,251,241,0.85), transparent)',
                opacity: dragging ? 1 : 0.72,
                transition: dragging ? 'opacity 100ms ease' : 'left 280ms cubic-bezier(0.22,1,0.36,1), opacity 180ms ease',
              }}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 h-[1.5px] rounded-full"
              style={{
                left: `calc(${glintCenterPct}% - 34px)`,
                width: '68px',
                zIndex: 3,
                background: isDark
                  ? 'linear-gradient(90deg, transparent, rgba(255,255,255,0.48), transparent)'
                  : 'linear-gradient(90deg, transparent, rgba(255,255,255,0.85), transparent)',
                opacity: dragging ? 0.95 : 0.55,
                transition: dragging ? 'opacity 100ms ease' : 'left 280ms cubic-bezier(0.22,1,0.36,1), opacity 180ms ease',
              }}
            />
          </>
        )}

        <div
          ref={trackRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={(e) => finishDrag(e, true)}
          onPointerCancel={(e) => finishDrag(e, false)}
          className="relative grid grid-cols-4 items-center touch-none cursor-grab active:cursor-grabbing"
          style={{
            touchAction: 'none',
            userSelect: 'none',
            WebkitUserSelect: 'none',
            WebkitTouchCallout: 'none',
          }}
        >
          {/* Draggable Optical Liquid Glass Lens */}
          <motion.div
            aria-hidden="true"
            className="sb-liquid-lens absolute top-0 bottom-0 rounded-full pointer-events-none"
            style={{ width: `${100 / tabs.length}%` }}
            animate={
              dragging
                ? {
                    x: `${dragPct}%`,
                    scaleX: settings.reduceMotion ? 1 : 1.1,
                    scaleY: settings.reduceMotion ? 1 : 1.06,
                  }
                : {
                    x: `${activeIndex * 100}%`,
                    scaleX: 1,
                    scaleY: 1,
                  }
            }
            transition={
              dragging
                ? { type: 'spring', stiffness: 760, damping: 44, mass: 0.4 }
                : settings.reduceMotion
                  ? { duration: 0 }
                  : { type: 'spring', stiffness: 420, damping: 30, mass: 0.7 }
            }
          />

          {tabs.map((tab, idx) => {
            const isHighlighted = currentVisualIdx === idx;
            const Icon = tab.icon;
            const isProfileAvatar = tab.id === 'profile' && Boolean(userAvatar);
            const iconScale = settings.reduceMotion
              ? 1
              : dragging && isHighlighted
                ? 1.16
                : isHighlighted
                  ? 1.07
                  : 1;

            return (
              <button
                key={tab.id}
                type="button"
                aria-current={activeTab === tab.id ? 'page' : undefined}
                aria-label={tab.label}
                onClick={() => {
                  // Avoid double-triggering right after pointer-drag commit while keeping
                  // VoiceOver, TalkBack, Switch Control, and synthetic clicks working.
                  if (Date.now() - lastPointerCommitAtRef.current < 350) return;
                  hapticLight();
                  if (tab.id === activeTab) {
                    if (onScrollToTop) {
                      onScrollToTop();
                    } else {
                      window.scrollTo({
                        top: 0,
                        behavior: settings.reduceMotion ? 'auto' : 'smooth',
                      });
                    }
                  } else {
                    onSelectTab(tab.id);
                  }
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    hapticLight();
                    onSelectTab(tab.id);
                  }
                }}
                className="relative z-10 flex flex-col items-center justify-center gap-0.5 min-h-[54px] py-1.5 px-1 rounded-full focus-visible:outline-none focus-visible:ring-2 cursor-pointer"
                style={{
                  color: isHC
                    ? isHighlighted
                      ? '#FFFFFF'
                      : '#000000'
                    : isHighlighted
                      ? isDark
                        ? '#FFFFFF'
                        : theme.brandPrimary
                      : isDark
                        ? 'rgba(248, 250, 252, 0.78)'
                        : 'rgba(15, 23, 42, 0.76)',
                }}
              >
                <motion.div
                  className="relative flex items-center justify-center"
                  animate={{ scale: iconScale }}
                  transition={
                    settings.reduceMotion
                      ? { duration: 0 }
                      : { type: 'spring', stiffness: 520, damping: 26 }
                  }
                >
                  {isProfileAvatar ? (
                    <img
                      src={userAvatar}
                      alt={userName ?? 'Profile'}
                      draggable={false}
                      referrerPolicy="no-referrer"
                      className="w-6 h-6 rounded-full object-cover pointer-events-none"
                      style={{
                        border: isHighlighted
                          ? `2px solid ${isDark ? '#14B8A6' : theme.brandPrimary}`
                          : '1.5px solid rgba(255,255,255,0.65)',
                      }}
                    />
                  ) : (
                    <Icon size={22} strokeWidth={isHighlighted ? 2.4 : 1.85} />
                  )}

                  {tab.badge && tab.badge > 0 ? (
                    <span
                      className="absolute -top-1 -right-2.5 min-w-[17px] h-[17px] px-1 rounded-full flex items-center justify-center text-[10px] font-bold tabular-nums"
                      style={{
                        backgroundColor: theme.brandAccent,
                        color: '#FFFFFF',
                      }}
                    >
                      {tab.badge}
                    </span>
                  ) : null}
                </motion.div>
                <span
                  className="leading-tight truncate max-w-full tracking-tight"
                  style={{
                    fontSize: `${scaled(11.5)}px`,
                    fontWeight: isHighlighted ? 700 : 600,
                    textShadow: isHC
                      ? 'none'
                      : isDark
                        ? '0 1px 4px rgba(0,0,0,0.65)'
                        : '0 1px 2px rgba(255,255,255,0.8)',
                  }}
                >
                  {tab.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}

export interface SegmentedOption<T extends string> {
  id: T;
  label: string;
  badge?: number;
}

export function DraggableSegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
}: {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (next: T) => void;
  ariaLabel: string;
}) {
  const { theme, settings, scaled } = useAccessibility();
  const trackRef = useRef<HTMLDivElement | null>(null);
  const lastHapticIdxRef = useRef<number>(-1);
  const [dragging, setDragging] = useState(false);
  const [dragPct, setDragPct] = useState(0);
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const activeIndex = Math.max(
    0,
    options.findIndex((o) => o.id === value),
  );
  const visualIdx = hoverIdx !== null ? hoverIdx : activeIndex;
  const isHC = settings.highContrast;

  const computeFromClientX = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || options.length === 0) {
      return { pct: activeIndex * 100, idx: activeIndex };
    }
    const slotW = rect.width / options.length;
    const relX = clientX - rect.left;
    const clampedCenter = Math.max(slotW / 2, Math.min(rect.width - slotW / 2, relX));
    const leftPx = clampedCenter - slotW / 2;
    const pct = (leftPx / slotW) * 100;
    const idx = Math.max(0, Math.min(options.length - 1, Math.floor(relX / slotW)));
    return { pct, idx };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore WebKit synthetic pointer capture errors
    }
    const { pct, idx } = computeFromClientX(e.clientX);
    setDragPct(pct);
    setHoverIdx(idx);
    lastHapticIdxRef.current = idx;
    setDragging(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging) return;
    const { pct, idx } = computeFromClientX(e.clientX);
    setDragPct(pct);
    setHoverIdx(idx);
    if (idx !== lastHapticIdxRef.current) {
      lastHapticIdxRef.current = idx;
      hapticSelection();
    }
  };

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>, commit: boolean) => {
    if (!dragging) return;
    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore WebKit pointer capture release errors
    }
    const { idx } = computeFromClientX(e.clientX);
    setDragging(false);
    setHoverIdx(null);
    if (commit) {
      const target = options[idx]?.id;
      if (target) {
        hapticLight();
        if (target !== value) onChange(target);
      }
    }
  };

  return (
    <div
      className="sb-glass-segment-track relative p-1 rounded-2xl select-none"
      role="tablist"
      aria-label={ariaLabel}
    >
      <div
        ref={trackRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={(e) => finishDrag(e, true)}
        onPointerCancel={(e) => finishDrag(e, false)}
        onContextMenu={(e) => e.preventDefault()}
        className="relative grid items-center touch-none cursor-grab active:cursor-grabbing"
        style={{
          gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))`,
          touchAction: 'none',
          userSelect: 'none',
          WebkitUserSelect: 'none',
          WebkitTouchCallout: 'none',
        }}
      >
        <motion.span
          aria-hidden="true"
          className="sb-glass-segment-thumb pointer-events-none absolute top-0 bottom-0 left-0 rounded-xl"
          style={{ width: `${100 / Math.max(1, options.length)}%` }}
          animate={
            dragging
              ? {
                  x: `${dragPct}%`,
                  scaleX: settings.reduceMotion ? 1 : 1.04,
                  scaleY: settings.reduceMotion ? 1 : 1.03,
                }
              : {
                  x: `${activeIndex * 100}%`,
                  scaleX: 1,
                  scaleY: 1,
                }
          }
          transition={
            dragging
              ? { type: 'spring', stiffness: 760, damping: 44, mass: 0.4 }
              : settings.reduceMotion
                ? { duration: 0 }
                : { type: 'spring', stiffness: 460, damping: 32, mass: 0.7 }
          }
        />

        {options.map((opt, idx) => {
          const highlighted = visualIdx === idx;
          return (
            <button
              key={opt.id}
              type="button"
              role="tab"
              aria-selected={value === opt.id}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  hapticLight();
                  onChange(opt.id);
                } else if (e.key === 'ArrowRight') {
                  e.preventDefault();
                  const next = options[(idx + 1) % options.length];
                  if (next) {
                    hapticSelection();
                    onChange(next.id);
                  }
                } else if (e.key === 'ArrowLeft') {
                  e.preventDefault();
                  const prev = options[(idx - 1 + options.length) % options.length];
                  if (prev) {
                    hapticSelection();
                    onChange(prev.id);
                  }
                }
              }}
              className="relative z-10 min-h-[44px] px-2 rounded-xl font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              style={{
                color: highlighted
                  ? isHC
                    ? '#FFFFFF'
                    : theme.inkPrimary
                  : theme.inkSecondary,
                fontSize: `${scaled(13)}px`,
              }}
            >
              <span className="truncate">{opt.label}</span>
              {opt.badge !== undefined && (
                <span
                  className="px-1.5 py-0.5 rounded-full text-[11px] font-bold tabular-nums"
                  style={{
                    backgroundColor: highlighted
                      ? isHC
                        ? 'rgba(255,255,255,0.22)'
                        : theme.brandPrimarySoft
                      : 'transparent',
                    color: highlighted
                      ? isHC
                        ? '#FFFFFF'
                        : theme.brandPrimary
                      : theme.inkSecondary,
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
