import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { CheckCircle2, Info, AlertCircle } from 'lucide-react';
import { useAccessibility } from './AccessibilityContext';
import { hapticSuccess } from '../utils/haptics';

type ToastTone = 'success' | 'info' | 'error';

interface ToastItem {
  id: number;
  message: string;
  tone: ToastTone;
}

interface ToastContextValue {
  showToast: (message: string, tone?: ToastTone) => void;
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

  const showToast = useCallback((message: string, tone: ToastTone = 'success') => {
    const id = nextIdRef.current++;
    if (tone === 'success') hapticSuccess();
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    setToast({ id, message, tone });
    timerRef.current = window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
      timerRef.current = null;
    }, 3000);
  }, []);

  const Icon =
    toast?.tone === 'error' ? AlertCircle : toast?.tone === 'info' ? Info : CheckCircle2;

  const isDark = theme.mode === 'dark';
  const bg = settings.highContrast ? '#000000' : isDark ? '#F8FAFC' : '#0F172A';
  const fg = settings.highContrast ? '#FFFFFF' : isDark ? '#0F172A' : '#FFFFFF';
  const iconColor =
    toast?.tone === 'error'
      ? isDark && !settings.highContrast
        ? '#DC2626'
        : '#FCA5A5'
      : toast?.tone === 'info'
        ? isDark && !settings.highContrast
          ? '#0A6C67'
          : '#99F6E4'
        : isDark && !settings.highContrast
          ? '#15803D'
          : '#86EFAC';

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
            className="flex items-center gap-2.5 px-4 py-3 rounded-2xl font-semibold"
            style={{
              backgroundColor: bg,
              color: fg,
              border: settings.highContrast
                ? '2px solid #FFFFFF'
                : isDark
                  ? '1px solid rgba(15, 23, 42, 0.14)'
                  : '1px solid rgba(255, 255, 255, 0.12)',
              boxShadow: 'var(--sb-shadow-float)',
              fontSize: `${scaled(13)}px`,
            }}
          >
            <Icon
              size={18}
              className="shrink-0"
              style={{ color: iconColor }}
              aria-hidden="true"
            />
            <span className="leading-snug">{toast.message}</span>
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
