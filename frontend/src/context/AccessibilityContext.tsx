import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { usersApi } from '../api/endpoints';
import { getAuthToken } from '../api/client';
import { getThemeTokens, scaleFontSize, type ThemePalette } from '../theme/tokens';
import type { AccessibilitySettings, TextScale } from '../types/api';

const STORAGE_KEY = 'skillbridge_accessibility_prefs_v1';

const DEFAULT_SETTINGS: AccessibilitySettings = {
  highContrast: false,
  textScale: 1.0,
  reduceMotion: false,
  appLanguage: 'English',
  defaultCommPrefs: ['Captioned Video', 'Text-Chat Friendly'],
};

interface AccessibilityContextValue {
  settings: AccessibilitySettings;
  theme: ThemePalette;
  scaled: (basePx: number) => number;
  updateSettings: (patch: Partial<AccessibilitySettings>) => Promise<void>;
  hydrateFromServer: (serverSettings?: AccessibilitySettings) => void;
}

const AccessibilityContext = createContext<AccessibilityContextValue | null>(null);

function loadStoredSettings(): AccessibilitySettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AccessibilitySettings>;
    return {
      highContrast: Boolean(parsed.highContrast),
      textScale: parsed.textScale === 1.2 || parsed.textScale === 1.4 ? parsed.textScale : 1.0,
      reduceMotion: Boolean(parsed.reduceMotion),
      appLanguage: typeof parsed.appLanguage === 'string' ? parsed.appLanguage : 'English',
      defaultCommPrefs: Array.isArray(parsed.defaultCommPrefs)
        ? parsed.defaultCommPrefs
        : DEFAULT_SETTINGS.defaultCommPrefs,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function AccessibilityProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<AccessibilitySettings>(() =>
    typeof window !== 'undefined' ? loadStoredSettings() : DEFAULT_SETTINGS,
  );

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('hc-mode', settings.highContrast);
    root.classList.toggle('reduce-motion', settings.reduceMotion);
    root.style.setProperty('--sb-text-scale', String(settings.textScale));
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      // Ignore storage quota errors
    }
  }, [settings]);

  const hydrateFromServer = useCallback((serverSettings?: AccessibilitySettings) => {
    if (!serverSettings) return;
    setSettings((prev) => ({
      ...prev,
      ...serverSettings,
      textScale:
        serverSettings.textScale === 1.2 || serverSettings.textScale === 1.4
          ? serverSettings.textScale
          : 1.0,
    }));
  }, []);

  const updateSettings = useCallback(async (patch: Partial<AccessibilitySettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
    if (getAuthToken()) {
      try {
        await usersApi.updateAccessibility(patch);
      } catch {
        // Keep local preference active even if offline
      }
    }
  }, []);

  const theme = useMemo(() => getThemeTokens(settings.highContrast), [settings.highContrast]);

  const scaled = useCallback(
    (basePx: number) => scaleFontSize(basePx, settings.textScale as TextScale),
    [settings.textScale],
  );

  const value = useMemo(
    () => ({ settings, theme, scaled, updateSettings, hydrateFromServer }),
    [settings, theme, scaled, updateSettings, hydrateFromServer],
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
