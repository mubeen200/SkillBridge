import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { usersApi } from '../api/endpoints';
import { getAuthToken } from '../api/client';
import { getThemeTokens, scaleFontSize, type ThemePalette } from '../theme/tokens';
import type { AccessibilitySettings, AppearanceMode, TextScale } from '../types/api';
import { syncNativeStatusBar } from '../utils/haptics';

const STORAGE_KEY = 'skillbridge_accessibility_prefs_v2';
const APPEARANCE_PREF_KEY = 'skillbridge_appearance_pref_v1';

/** 'system' follows iOS Light/Dark and Increase Contrast; the rest are explicit overrides. */
export type AppearancePreference = 'system' | AppearanceMode;

function loadAppearancePref(): AppearancePreference {
  try {
    const raw = window.localStorage.getItem(APPEARANCE_PREF_KEY);
    if (raw === 'light' || raw === 'dark' || raw === 'high-contrast' || raw === 'system') return raw;
  } catch {
    // ignore
  }
  return 'system';
}

function readSystemAppearance(): AppearanceMode {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return 'light';
  if (window.matchMedia('(prefers-contrast: more)').matches) return 'high-contrast';
  if (window.matchMedia('(prefers-color-scheme: dark)').matches) return 'dark';
  return 'light';
}

/**
 * iOS Dynamic Type: WebKit exposes the user's preferred body size through the
 * -apple-system-body font. 17pt is the default; scale everything relative to it.
 */
function readSystemTextScale(): number {
  if (typeof document === 'undefined' || typeof CSS === 'undefined' || !CSS.supports('font', '-apple-system-body')) {
    return 1;
  }
  const probe = document.createElement('span');
  probe.style.font = '-apple-system-body';
  probe.style.position = 'absolute';
  probe.style.visibility = 'hidden';
  probe.textContent = 'A';
  document.body.appendChild(probe);
  const px = parseFloat(window.getComputedStyle(probe).fontSize);
  probe.remove();
  if (!px || Number.isNaN(px)) return 1;
  return Math.min(1.6, Math.max(0.85, px / 17));
}

const DEFAULT_SETTINGS: AccessibilitySettings = {
  appearance: 'light',
  highContrast: false,
  textScale: 1.0,
  reduceMotion: false,
  appLanguage: 'English',
  defaultCommPrefs: ['Captioned Video', 'Text-Chat Friendly'],
};

interface AccessibilityContextValue {
  settings: AccessibilitySettings;
  appearance: AppearanceMode;
  appearancePref: AppearancePreference;
  setAppearancePreference: (pref: AppearancePreference) => Promise<void>;
  theme: ThemePalette;
  scaled: (basePx: number) => number;
  updateSettings: (patch: Partial<AccessibilitySettings>) => Promise<void>;
  setAppearance: (mode: AppearanceMode) => Promise<void>;
  hydrateFromServer: (serverSettings?: AccessibilitySettings) => void;
}

const AccessibilityContext = createContext<AccessibilityContextValue | null>(null);

function resolveAppearance(parsed: Partial<AccessibilitySettings>): AppearanceMode {
  if (parsed.highContrast) return 'high-contrast';
  if (parsed.appearance === 'dark' || parsed.appearance === 'high-contrast' || parsed.appearance === 'light') {
    return parsed.appearance;
  }
  return 'light';
}

function loadStoredSettings(): AccessibilitySettings {
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { ...DEFAULT_SETTINGS, reduceMotion: prefersReducedMotion };
    }
    const parsed = JSON.parse(raw) as Partial<AccessibilitySettings>;
    const appearance = resolveAppearance(parsed);
    return {
      appearance,
      highContrast: appearance === 'high-contrast',
      textScale: parsed.textScale === 1.2 || parsed.textScale === 1.4 ? parsed.textScale : 1.0,
      reduceMotion:
        typeof parsed.reduceMotion === 'boolean' ? parsed.reduceMotion : prefersReducedMotion,
      appLanguage: typeof parsed.appLanguage === 'string' ? parsed.appLanguage : 'English',
      defaultCommPrefs: Array.isArray(parsed.defaultCommPrefs)
        ? parsed.defaultCommPrefs
        : DEFAULT_SETTINGS.defaultCommPrefs,
    };
  } catch {
    return { ...DEFAULT_SETTINGS, reduceMotion: prefersReducedMotion };
  }
}

export function AccessibilityProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<AccessibilitySettings>(() =>
    typeof window !== 'undefined' ? loadStoredSettings() : DEFAULT_SETTINGS,
  );

  const [appearancePref, setAppearancePref] = useState<AppearancePreference>(() =>
    typeof window !== 'undefined' ? loadAppearancePref() : 'system',
  );
  const [systemAppearance, setSystemAppearance] = useState<AppearanceMode>(readSystemAppearance);
  const [systemTextScale, setSystemTextScale] = useState(1);

  // Follow iOS appearance + Increase Contrast live
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const queries = ['(prefers-color-scheme: dark)', '(prefers-contrast: more)'].map((q) => window.matchMedia(q));
    const update = () => setSystemAppearance(readSystemAppearance());
    queries.forEach((mq) => mq.addEventListener?.('change', update));
    return () => queries.forEach((mq) => mq.removeEventListener?.('change', update));
  }, []);

  // Dynamic Type changes are made in Settings, so re-read when the app returns to the foreground
  useEffect(() => {
    const update = () => setSystemTextScale(readSystemTextScale());
    update();
    const onVisible = () => {
      if (document.visibilityState === 'visible') update();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, []);

  const appearance: AppearanceMode =
    appearancePref === 'system'
      ? systemAppearance
      : settings.highContrast
        ? 'high-contrast'
        : settings.appearance === 'dark'
          ? 'dark'
          : 'light';

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('hc-mode', appearance === 'high-contrast');
    root.classList.toggle('dark-mode', appearance === 'dark');
    root.classList.toggle('reduce-motion', settings.reduceMotion);
    root.style.setProperty('--sb-text-scale', String(settings.textScale));
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute(
        'content',
        appearance === 'dark' ? '#0D0F0E' : appearance === 'high-contrast' ? '#FFFFFF' : '#F5F6F8',
      );
    }
    syncNativeStatusBar(appearance);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...settings, appearance }));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings, appearance]);

  const hydrateFromServer = useCallback((serverSettings?: AccessibilitySettings) => {
    if (!serverSettings) return;
    setSettings((prev) => {
      const nextAppearance: AppearanceMode = serverSettings.highContrast
        ? 'high-contrast'
        : prev.appearance === 'dark'
          ? 'dark'
          : 'light';
      return {
        ...prev,
        ...serverSettings,
        appearance: nextAppearance,
        textScale:
          serverSettings.textScale === 1.2 || serverSettings.textScale === 1.4
            ? serverSettings.textScale
            : 1.0,
      };
    });
  }, []);

  const updateSettings = useCallback(async (patch: Partial<AccessibilitySettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      if (patch.appearance !== undefined) {
        next.appearance = patch.appearance;
        next.highContrast = patch.appearance === 'high-contrast';
      } else if (patch.highContrast !== undefined) {
        next.appearance = patch.highContrast
          ? 'high-contrast'
          : prev.appearance === 'dark'
            ? 'dark'
            : 'light';
      }
      return next;
    });
    if (getAuthToken()) {
      try {
        const { appearance: _localOnly, ...serverPatch } = patch;
        if (patch.appearance !== undefined) {
          serverPatch.highContrast = patch.appearance === 'high-contrast';
        }
        if (Object.keys(serverPatch).length > 0) {
          await usersApi.updateAccessibility(serverPatch);
        }
      } catch {
        // Keep local preference active even if offline
      }
    }
  }, []);

  const setAppearance = useCallback(
    async (mode: AppearanceMode) => {
      setAppearancePref(mode);
      try {
        window.localStorage.setItem(APPEARANCE_PREF_KEY, mode);
      } catch {
        // ignore
      }
      await updateSettings({ appearance: mode, highContrast: mode === 'high-contrast' });
    },
    [updateSettings],
  );

  const setAppearancePreference = useCallback(
    async (pref: AppearancePreference) => {
      if (pref !== 'system') {
        await setAppearance(pref);
        return;
      }
      setAppearancePref('system');
      try {
        window.localStorage.setItem(APPEARANCE_PREF_KEY, 'system');
      } catch {
        // ignore
      }
      // Automatic is not an explicit High Contrast choice: clear the stored flag so the
      // server and other devices match what the user sees.
      await updateSettings({ highContrast: false });
    },
    [setAppearance, updateSettings],
  );

  const theme = useMemo(() => getThemeTokens(appearance), [appearance]);

  const scaled = useCallback(
    (basePx: number) => Math.round(scaleFontSize(basePx, settings.textScale as TextScale) * systemTextScale),
    [settings.textScale, systemTextScale],
  );

  const value = useMemo(
    () => ({
      // Components read settings.highContrast; keep it in sync with the effective appearance
      settings: { ...settings, highContrast: appearance === 'high-contrast' },
      appearance,
      appearancePref,
      setAppearancePreference,
      theme,
      scaled,
      updateSettings,
      setAppearance,
      hydrateFromServer,
    }),
    [settings, appearance, appearancePref, setAppearancePreference, theme, scaled, updateSettings, setAppearance, hydrateFromServer],
  );

  return (
    <AccessibilityContext.Provider value={value}>{children}</AccessibilityContext.Provider>
  );
}

export function useAccessibility(): AccessibilityContextValue {
  const ctx = useContext(AccessibilityContext);
  if (!ctx) throw new Error('useAccessibility must be used inside AccessibilityProvider');
  return ctx;
}
