import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Info, AlertCircle } from 'lucide-react';
import { useAccessibility } from './AccessibilityContext';
import { hapticSuccess } from '../utils/haptics';

type ToastTone = 'success' | 'info' | 'error';

export interface ToastOptions {
  /** A single inline action, e.g. Undo. */
  actionLabel?: string;
  onAction?: () => void;
  /** How long the toast stays, in ms (default 3000). */
  duration?: number;
}

interface ToastItem extends ToastOptions {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastContextValue {
  showToast: (message: string, tone?: ToastTone, options?: ToastOptions) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastItem | null>(null);
  const { theme, scaled, settings } = useAccessibility();
  const nextIdRef = useRef(1);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((message: string, tone: ToastTone = 'success', options: ToastOptions = {}) => {
    const id = nextIdRef.current++;
    if (tone === 'success') hapticSuccess();
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    setToast({ id, message, tone, ...options });
    timerRef.current = window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
      timerRef.current = null;
    }, options.duration ?? 3000);
  }, []);

  const runAction = () => {
    const action = toast?.onAction;
    if (timerRef.current !== null) window.clearTimeout(timerRef.current);
    timerRef.current = null;
    setToast(null);
    action?.();
  };

  const Icon =
    toast?.tone === 'error' ? AlertCircle : toast?.tone === 'info' ? Info : CheckCircle2;

  const isHC = settings.highContrast;
  const fg = isHC ? '#FFFFFF' : theme.inkPrimary;
  const iconColor =
    toast?.tone === 'error'
      ? isHC
        ? '#FCA5A5'
        : theme.statusDanger
      : toast?.tone === 'info'
        ? isHC
          ? '#99F6E4'
          : theme.brandPrimary
        : isHC
          ? '#86EFAC'
          : theme.statusSuccess;

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed left-1/2 -translate-x-1/2 bottom-24 z-50 w-[calc(100%-2rem)] max-w-sm pointer-events-none"
        >
          <div
            className={`relative flex items-center gap-2.5 px-4 py-3 rounded-2xl font-semibold ${
              isHC ? '' : 'sb-glass-popover'
            }`}
            style={{
              backgroundColor: isHC ? '#000000' : undefined,
              color: fg,
              border: isHC ? '2px solid #FFFFFF' : undefined,
              boxShadow: isHC ? 'none' : undefined,
              fontSize: `${scaled(13)}px`,
            }}
          >
            <Icon
              size={18}
              className="shrink-0"
              style={{ color: iconColor }}
              aria-hidden="true"
            />
            <span className="leading-snug flex-1 min-w-0">{toast.message}</span>
            {toast.actionLabel && (
              <button
                type="button"
                onClick={runAction}
                className="pointer-events-auto shrink-0 min-h-[44px] -my-2 px-2 font-semibold cursor-pointer"
                style={{ color: isHC ? '#99F6E4' : theme.brandPrimary, fontSize: `${Math.min(scaled(15), 19)}px` }}
              >
                {toast.actionLabel}
              </button>
            )}
          </div>
        </div>
      )}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
