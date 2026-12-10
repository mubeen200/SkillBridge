import type { AppearanceMode, TextScale } from '../types/api';

export interface ThemePalette {
  mode: AppearanceMode;
  bgCanvas: string;
  bgSurface: string;
  bgSubtle: string;
  borderHairline: string;
  borderWidth: number;
  inkPrimary: string;
  inkSecondary: string;
  brandPrimary: string;
  brandPrimaryHover: string;
  brandPrimaryInk: string;
  brandPrimarySoft: string;
  brandAccent: string;
  brandAccentSoft: string;
  brandAccentInk: string;
  statusSuccess: string;
  statusSuccessBg: string;
  statusWarning: string;
  statusWarningBg: string;
  statusDanger: string;
  statusDangerBg: string;
}

export const LIGHT_THEME: ThemePalette = {
  mode: 'light',
  bgCanvas: '#F5F6F8',
  bgSurface: '#FFFFFF',
  bgSubtle: '#ECEEF2',
  borderHairline: 'rgba(15, 23, 42, 0.08)',
  borderWidth: 1,
  inkPrimary: '#0F172A',
  inkSecondary: '#5B6779',
  brandPrimary: '#0A6C67',
  brandPrimaryHover: '#085652',
  brandPrimaryInk: '#FFFFFF',
  brandPrimarySoft: '#E6F5F3',
  brandAccent: '#E45745',
  brandAccentSoft: '#FEF0EE',
  brandAccentInk: '#9F2B1D',
  statusSuccess: '#15803D',
  statusSuccessBg: '#DCFCE7',
  statusWarning: '#B45309',
  statusWarningBg: '#FEF3C7',
  statusDanger: '#DC2626',
  statusDangerBg: '#FEE2E2',
};

export const DARK_THEME: ThemePalette = {
  mode: 'dark',
  bgCanvas: '#0D0F0E',
  bgSurface: '#161918',
  bgSubtle: '#202523',
  borderHairline: 'rgba(255, 255, 255, 0.09)',
  borderWidth: 1,
  inkPrimary: '#F8FAFC',
  inkSecondary: '#94A3B8',
  brandPrimary: '#14B8A6',
  brandPrimaryHover: '#0D9488',
  brandPrimaryInk: '#041C1A',
  brandPrimarySoft: '#112C29',
  brandAccent: '#F06A57',
  brandAccentSoft: '#331A16',
  brandAccentInk: '#FFD4CD',
  statusSuccess: '#4ADE80',
  statusSuccessBg: '#122B1D',
  statusWarning: '#FBBF24',
  statusWarningBg: '#2E2210',
  statusDanger: '#F87171',
  statusDangerBg: '#331618',
};

export const HIGH_CONTRAST_THEME: ThemePalette = {
  mode: 'high-contrast',
  bgCanvas: '#FFFFFF',
  bgSurface: '#FFFFFF',
  bgSubtle: '#F4F4F5',
  borderHairline: '#000000',
  borderWidth: 2,
  inkPrimary: '#000000',
  inkSecondary: '#18181B',
  brandPrimary: '#0B4642',
  brandPrimaryHover: '#062D2A',
  brandPrimaryInk: '#FFFFFF',
  brandPrimarySoft: '#E6F4F1',
  brandAccent: '#9A3412',
  brandAccentSoft: '#FFEDE9',
  brandAccentInk: '#000000',
  statusSuccess: '#0F5132',
  statusSuccessBg: '#DCFCE7',
  statusWarning: '#78350F',
  statusWarningBg: '#FEF3C7',
  statusDanger: '#991B1B',
  statusDangerBg: '#FEE2E2',
};

export const TYPOGRAPHY_BASE = {
  screenTitle: 24,
  sectionHeader: 18,
  cardTitle: 16,
  body: 15,
  caption: 13,
} as const;

export const RADII = {
  card: 20,
  input: 14,
  pill: 999,
} as const;

export function getThemeTokens(appearance: AppearanceMode | boolean): ThemePalette {
  if (appearance === true || appearance === 'high-contrast') return HIGH_CONTRAST_THEME;
  if (appearance === 'dark') return DARK_THEME;
  return LIGHT_THEME;
}

export function scaleFontSize(basePx: number, textScale: TextScale): number {
  return Math.round(basePx * textScale);
}
