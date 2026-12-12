import { useCallback, useEffect, useRef } from 'react';
import { useToast } from '../context/ToastContext';

const UNDO_MS = 5000;

interface Pending {
  timer: number;
  commit: () => Promise<void>;
}

/**
 * Undo for actions that can't be reversed on the server: show "<message> · Undo" and only
 * send the request when the toast times out. Leaving the screen or closing the page sends
 * it straight away, so a confirmed action is never lost.
 */
export function useDeferredCommit() {
  const { showToast } = useToast();
  const pending = useRef<Pending | null>(null);

  const flush = useCallback(() => {
    const p = pending.current;
    if (!p) return;
    window.clearTimeout(p.timer);
    pending.current = null;
    void p.commit();
  }, []);

  useEffect(() => {
    window.addEventListener('pagehide', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      flush();
    };
  }, [flush]);

  return useCallback(
    (message: string, commit: () => Promise<void>, onUndo?: () => void) => {
      flush(); // one pending action at a time; an earlier one is sent now
      const entry: Pending = { commit, timer: 0 };
      entry.timer = window.setTimeout(() => {
        if (pending.current !== entry) return;
        pending.current = null;
        void commit();
      }, UNDO_MS);
      pending.current = entry;
      showToast(message, 'success', {
        actionLabel: 'Undo',
        duration: UNDO_MS,
        onAction: () => {
          if (pending.current !== entry) return;
          window.clearTimeout(entry.timer);
          pending.current = null;
          onUndo?.();
        },
      });
    },
    [flush, showToast],
  );
}
