import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { StatusBar, Style } from '@capacitor/status-bar';
import type { AppearanceMode } from '../types/api';

function isReduceMotionActive(): boolean {
  if (typeof document === 'undefined') return false;
  return document.documentElement.classList.contains('reduce-motion');
}

export function hapticLight(): void {
  if (isReduceMotionActive()) return;
  if (Capacitor.isNativePlatform()) {
    void Haptics.impact({ style: ImpactStyle.Light }).catch(() => undefined);
  } else if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    navigator.vibrate(8);
  }
}

export function hapticSelection(): void {
  if (isReduceMotionActive()) return;
  if (Capacitor.isNativePlatform()) {
    void Haptics.selectionChanged().catch(() => undefined);
  } else if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    navigator.vibrate(10);
  }
}

export function hapticSuccess(): void {
  if (isReduceMotionActive()) return;
  if (Capacitor.isNativePlatform()) {
    void Haptics.notification({ type: NotificationType.Success }).catch(() => undefined);
  } else if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    navigator.vibrate([10, 30, 14]);
  }
}

export function hapticWarning(): void {
  if (isReduceMotionActive()) return;
  if (Capacitor.isNativePlatform()) {
    void Haptics.notification({ type: NotificationType.Warning }).catch(() => undefined);
  } else if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    navigator.vibrate([14, 40, 14]);
  }
}

export function syncNativeStatusBar(appearance: AppearanceMode): void {
  if (!Capacitor.isNativePlatform()) return;
  const isDark = appearance === 'dark';
  void StatusBar.setStyle({ style: isDark ? Style.Dark : Style.Light }).catch(() => undefined);
  if (Capacitor.getPlatform() === 'android') {
    const bg = isDark ? '#0D0F0E' : appearance === 'high-contrast' ? '#FFFFFF' : '#F5F6F8';
    void StatusBar.setBackgroundColor({ color: bg }).catch(() => undefined);
  }
}
