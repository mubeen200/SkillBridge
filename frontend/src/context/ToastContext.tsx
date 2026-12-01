import React, { createContext, useCallback, useContext, useState } from 'react';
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

  const showToast = useCallback((message: string, tone: ToastTone = 'success') => {
    const id = Date.now();
    if (tone === 'success') hapticSuccess();
    setToast({ id, message, tone });
    window.setTimeout(() => {
      setToast((curr) => (curr?.id === id ? null : curr));
    }, 2800);
  }, []);

  const Icon =
    toast?.tone === 'error' ? AlertCircle : toast?.tone === 'info' ? Info : CheckCircle2;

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
              backgroundColor: settings.highContrast ? '#000000' : '#1C1917',
              color: '#FFFFFF',
              border: settings.highContrast ? '2px solid #FFFFFF' : '1px solid rgba(255,255,255,0.12)',
              boxShadow: 'var(--sb-shadow-float)',
              fontSize: `${scaled(13)}px`,
            }}
          >
            <Icon
              size={18}
              className="shrink-0"
              style={{
                color:
                  toast.tone === 'error'
                    ? '#FCA5A5'
                    : toast.tone === 'info'
                      ? '#99F6E4'
                      : '#86EFAC',
              }}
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
