import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { useAccessibility } from '../context/AccessibilityContext';

export type SwipeAction = {
  label: string;
  icon?: React.ReactNode;
  tone: 'primary' | 'neutral' | 'destructive';
  onSelect: () => void;
};

type Side = 'leading' | 'trailing' | null;

const OPEN_EVENT = 'sb-swipe-open';
const ACTION_WIDTH = 76;

/**
 * iOS-style swipe actions on a list row or card. Drag left for trailing actions and right for
 * leading ones; a long swipe right runs the first leading action (like Mail's Read/Unread).
 * Vertical drags scroll as usual. One row is open at a time, and a tap anywhere else closes it.
 *
 * Swipes are a shortcut only: every action must also be reachable from the row's own screen,
 * because screen readers and keyboards can't swipe. The buttons are hidden from both while closed.
 */
export function SwipeRow({
  leading = [],
  trailing = [],
  fullSwipeLeading = false,
  className = '',
  style,
  children,
}: {
  leading?: SwipeAction[];
  trailing?: SwipeAction[];
  fullSwipeLeading?: boolean;
  className?: string;
  style?: React.CSSProperties;
  children: React.ReactNode;
}) {
  const { theme, scaled, settings } = useAccessibility();
  const id = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const leadRef = useRef<HTMLDivElement>(null);
  const trailRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState<Side>(null);
  const offset = useRef(0);
  const drag = useRef<{
    x: number;
    y: number;
    from: number;
    axis: 'h' | 'v' | null;
    lastX: number;
    lastT: number;
    velocity: number;
    pointerId: number;
  } | null>(null);
  const suppressClick = useRef(false);

  const reduceMotion =
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const panelWidth = (side: 'leading' | 'trailing') =>
    (side === 'leading' ? leadRef.current : trailRef.current)?.offsetWidth ??
    (side === 'leading' ? leading.length : trailing.length) * ACTION_WIDTH;

  const paint = useCallback(
    (x: number, animate: boolean) => {
      offset.current = x;
      const el = contentRef.current;
      if (el) {
        el.style.transition = animate && !reduceMotion ? 'transform 280ms cubic-bezier(0.25, 1, 0.5, 1)' : 'none';
        el.style.transform = x ? `translate3d(${x}px, 0, 0)` : '';
      }
      // Only the panel on the exposed side is visible, so nothing bleeds past rounded corners
      if (leadRef.current) leadRef.current.style.visibility = x > 0 ? 'visible' : 'hidden';
      if (trailRef.current) trailRef.current.style.visibility = x < 0 ? 'visible' : 'hidden';
    },
    [reduceMotion],
  );

  const settle = useCallback(
    (side: Side) => {
      setOpen(side);
      paint(side === 'leading' ? panelWidth('leading') : side === 'trailing' ? -panelWidth('trailing') : 0, true);
      if (side) window.dispatchEvent(new CustomEvent(OPEN_EVENT, { detail: id }));
    },
    // panelWidth reads refs only
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [paint, id],
  );

  // One open row at a time; a tap outside closes this one
  useEffect(() => {
    if (!open) return;
    const onOther = (e: Event) => {
      if ((e as CustomEvent<string>).detail !== id) settle(null);
    };
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) settle(null);
    };
    window.addEventListener(OPEN_EVENT, onOther);
    document.addEventListener('pointerdown', onDown, true);
    return () => {
      window.removeEventListener(OPEN_EVENT, onOther);
      document.removeEventListener('pointerdown', onDown, true);
    };
  }, [open, id, settle]);

  const onPointerDown = (e: React.PointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    suppressClick.current = false;
    drag.current = {
      x: e.clientX,
      y: e.clientY,
      from: offset.current,
      axis: null,
      lastX: e.clientX,
      lastT: e.timeStamp,
      velocity: 0,
      pointerId: e.pointerId,
    };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.pointerId !== e.pointerId) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.axis) {
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
        d.axis = 'h';
        contentRef.current?.setPointerCapture(e.pointerId);
      } else if (Math.abs(dy) > 8) {
        d.axis = 'v';
      }
      return;
    }
    if (d.axis !== 'h') return;
    const dt = Math.max(1, e.timeStamp - d.lastT);
    d.velocity = (e.clientX - d.lastX) / dt;
    d.lastX = e.clientX;
    d.lastT = e.timeStamp;

    let x = d.from + dx;
    if (!leading.length) x = Math.min(0, x);
    if (!trailing.length) x = Math.max(0, x);
    const rowWidth = rootRef.current?.offsetWidth ?? 360;
    if (x < 0) {
      const max = panelWidth('trailing');
      if (-x > max) x = -(max + (-x - max) * 0.3); // rubber band
    } else if (x > 0) {
      const max = fullSwipeLeading ? rowWidth : panelWidth('leading');
      if (x > max) x = max + (x - max) * 0.3;
    }
    paint(x, false);
  };

  const onPointerEnd = (e: React.PointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.pointerId !== e.pointerId || d.axis !== 'h') return;
    suppressClick.current = true;
    const x = offset.current;
    const rowWidth = rootRef.current?.offsetWidth ?? 360;
    if (x > 0) {
      if (fullSwipeLeading && leading[0] && x > rowWidth * 0.5) {
        settle(null);
        leading[0].onSelect();
        return;
      }
      settle(x > panelWidth('leading') / 2 || d.velocity > 0.5 ? 'leading' : null);
    } else if (x < 0) {
      settle(-x > panelWidth('trailing') / 2 || d.velocity < -0.5 ? 'trailing' : null);
    } else {
      settle(null);
    }
  };

  // A drag, or a tap on an open row, must not also open the row
  const onClickCapture = (e: React.MouseEvent) => {
    if (suppressClick.current || offset.current !== 0) {
      e.preventDefault();
      e.stopPropagation();
      suppressClick.current = false;
      if (offset.current !== 0) settle(null);
    }
  };

  const toneStyle = (tone: SwipeAction['tone']): React.CSSProperties => {
    if (settings.highContrast) {
      return tone === 'primary'
        ? { backgroundColor: theme.brandPrimary, color: '#FFFFFF' }
        : tone === 'destructive'
          ? { backgroundColor: '#B3261E', color: '#FFFFFF' }
          : { backgroundColor: '#000000', color: '#FFFFFF' };
    }
    if (tone === 'primary') return { backgroundColor: theme.brandPrimary, color: theme.brandPrimaryInk };
    if (tone === 'destructive') return { backgroundColor: '#D92D20', color: '#FFFFFF' };
    return { backgroundColor: theme.mode === 'dark' ? '#48505C' : '#5B6779', color: '#FFFFFF' };
  };

  const renderPanel = (side: 'leading' | 'trailing', actions: SwipeAction[]) =>
    actions.length ? (
      <div
        ref={side === 'leading' ? leadRef : trailRef}
        className={`absolute inset-y-0 flex ${side === 'leading' ? 'left-0' : 'right-0'}`}
        style={{ visibility: 'hidden' }}
        aria-hidden={open !== side}
        inert={open !== side ? true : undefined}
      >
        {actions.map((a, i) => (
          <button
            key={a.label}
            type="button"
            tabIndex={open === side ? 0 : -1}
            onClick={() => {
              settle(null);
              a.onSelect();
            }}
            className="h-full flex flex-col items-center justify-center gap-1 px-2 font-semibold cursor-pointer"
            style={{
              minWidth: ACTION_WIDTH,
              fontSize: `${Math.min(scaled(13), 16)}px`,
              borderLeft: settings.highContrast && i > 0 ? '2px solid #FFFFFF' : undefined,
              ...toneStyle(a.tone),
            }}
          >
            {a.icon}
            <span>{a.label}</span>
          </button>
        ))}
      </div>
    ) : null;

  return (
    <div ref={rootRef} className={`relative overflow-hidden ${className}`} style={style}>
      {renderPanel('leading', leading)}
      {renderPanel('trailing', trailing)}
      <div
        ref={contentRef}
        className="relative"
        style={{ backgroundColor: theme.bgSurface, touchAction: 'pan-y' }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onClickCapture={onClickCapture}
      >
        {children}
      </div>
    </div>
  );
}
