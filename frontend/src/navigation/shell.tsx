import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useIonRouter } from '@ionic/react';
import { useLocation } from 'react-router-dom';
import { messagesApi, notificationsApi, sessionsApi } from '../api/endpoints';
import type { MainTab } from '../components/Primitives';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { sessionTodoCounts } from '../utils/logic';
import type { ExploreFiltersState } from '../screens/explore/ExploreScreens';

export const TAB_IDS: readonly MainTab[] = ['explore', 'sessions', 'messages', 'profile'];

export const tabRoot = (tab: MainTab) => `/tabs/${tab}`;

/** Pages that can be pushed inside any tab (keeping the tab bar) or at the root (from full-screen pages). */
export const SHARED_SUBROUTES = [
  'search',
  'requests',
  'circles',
  'notifications',
  'session/:sessionId',
  'saved',
  'edit-profile',
  'accessibility',
  'learning',
  'safety',
  'credits',
] as const;

export function tabFromPath(pathname: string): MainTab | null {
  const match = /^\/tabs\/(explore|sessions|messages|profile)(\/|$)/.exec(pathname);
  return match ? (match[1] as MainTab) : null;
}

/* ───────────── In-memory hand-off for objects passed between pages ───────────── */
const navCache = new Map<string, unknown>();
export function stashEntity(key: string, value: unknown) {
  navCache.set(key, value);
}
export function readEntity<T>(key: string): T | undefined {
  return navCache.get(key) as T | undefined;
}

/** Load an entity handed off by the previous page, or fetch it (deep link / reload). */
export function useHandedOffEntity<T>(key: string, fetcher: () => Promise<T>) {
  const [data, setData] = useState<T | undefined>(() => readEntity<T>(key));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const cached = readEntity<T>(key);
    if (cached) {
      setData(cached);
      return;
    }
    let cancelled = false;
    fetcher()
      .then((res) => {
        if (cancelled) return;
        stashEntity(key, res);
        setData(res);
      })
      .catch(() => {
        if (!cancelled) setError('Could not load this page. Check your connection and try again.');
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return { data, error };
}

/* ───────────── Navigation helpers (iOS push / pop semantics) ───────────── */
export function useNav() {
  const router = useIonRouter();
  const location = useLocation();
  const tab = tabFromPath(location.pathname);

  return useMemo(() => {
    const push = (path: string) => router.push(path, 'forward', 'push');
    return {
      tab,
      /** Push a full-screen page (no tab bar), e.g. /skill/123 */
      push,
      /** Push a page that lives inside the current tab's stack when possible. */
      pushShared: (rest: string) => push(tab ? `/tabs/${tab}/${rest}` : `/${rest}`),
      /** Replace the current page (no new history entry). */
      replace: (path: string) => router.push(path, 'forward', 'replace'),
      /** Reset the whole navigation to a fresh root. */
      root: (path: string) => router.push(path, 'root', 'replace'),
      /** Pop; falls back to a sensible parent on deep links / reloads. */
      back: (fallback?: string) => {
        if (router.canGoBack()) {
          router.goBack();
        } else {
          router.push(fallback ?? (tab ? tabRoot(tab) : tabRoot('explore')), 'back', 'replace');
        }
      },
    };
  }, [router, tab]);
}

/* ───────────── Shell state: badges, explore filters, auth gating ───────────── */
export const DEFAULT_FILTERS: ExploreFiltersState = {
  search: '',
  category: 'All',
  mode: '',
  level: '',
  language: '',
  accessibilityTag: '',
  sort: 'match',
};

interface ShellValue {
  unreadNotifications: number;
  unreadMessages: number;
  pendingSessions: number;
  setUnreadNotifications: (n: number) => void;
  refreshBadges: () => Promise<void>;
  filters: ExploreFiltersState;
  setFilters: (f: ExploreFiltersState) => void;
}

const ShellContext = createContext<ShellValue | null>(null);

export function ShellProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, user } = useAuth();
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [pendingSessions, setPendingSessions] = useState(0);
  const [filters, setFilters] = useState<ExploreFiltersState>(DEFAULT_FILTERS);

  const refreshBadges = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const [notifs, inbox, pending] = await Promise.all([
        notificationsApi.list(),
        messagesApi.getInbox(),
        sessionsApi.list(),
      ]);
      setUnreadNotifications(notifs.unreadCount);
      setUnreadMessages(inbox.reduce((sum, c) => sum + c.unreadCount, 0));
      // Same to-do rule as the Sessions screen: replies to give, wrap-ups, halves with no time
      setPendingSessions(sessionTodoCounts(pending, user?.id).total);
    } catch {
      // Offline or transient error — keep last badge counts
    }
  }, [isAuthenticated, user?.id]);

  useEffect(() => {
    if (isAuthenticated) {
      void refreshBadges();
    } else {
      setUnreadNotifications(0);
      setUnreadMessages(0);
      setPendingSessions(0);
    }
  }, [isAuthenticated, refreshBadges]);

  const value = useMemo(
    () => ({
      unreadNotifications,
      unreadMessages,
      pendingSessions,
      setUnreadNotifications,
      refreshBadges,
      filters,
      setFilters,
    }),
    [unreadNotifications, unreadMessages, pendingSessions, refreshBadges, filters],
  );

  return <ShellContext.Provider value={value}>{children}</ShellContext.Provider>;
}

export function useShell(): ShellValue {
  const ctx = useContext(ShellContext);
  if (!ctx) throw new Error('useShell must be used inside ShellProvider');
  return ctx;
}

/** Runs `action` when signed in; otherwise explains why and opens Sign In. */
export function useRequireAuth() {
  const { isAuthenticated } = useAuth();
  const { showToast } = useToast();
  const nav = useNav();
  return useCallback(
    (action: () => void, reason = 'Sign in to continue') => {
      if (!isAuthenticated) {
        showToast(reason, 'info');
        nav.push('/signin');
        return;
      }
      action();
    },
    [isAuthenticated, showToast, nav],
  );
}

/** Scrolls the visible page of the tab shell back to the top (tap on the active tab). */
export function scrollActiveTabToTop(smooth: boolean) {
  const content = document.querySelector(
    '.sb-tabs ion-router-outlet > .ion-page:not(.ion-page-hidden) ion-content',
  ) as (HTMLElement & { scrollToTop?: (ms?: number) => Promise<void> }) | null;
  void content?.scrollToTop?.(smooth ? 320 : 0);
}
