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
  bgCanvas: '#FAF8F5',
  bgSurface: '#FFFFFF',
  bgSubtle: '#F2EFE9',
  borderHairline: '#E6E1D8',
  borderWidth: 1,
  inkPrimary: '#1C1917',
  inkSecondary: '#57534E',
  brandPrimary: '#115E59',
  brandPrimaryHover: '#0D4B47',
  brandPrimaryInk: '#FFFFFF',
  brandPrimarySoft: '#E6F4F1',
  brandAccent: '#C2593F',
  brandAccentSoft: '#FFEDE9',
  brandAccentInk: '#611201',
  statusSuccess: '#15803D',
  statusSuccessBg: '#DCFCE7',
  statusWarning: '#B45309',
  statusWarningBg: '#FEF3C7',
  statusDanger: '#B91C1C',
  statusDangerBg: '#FEE2E2',
};

export const DARK_THEME: ThemePalette = {
  mode: 'dark',
  bgCanvas: '#111312',
  bgSurface: '#1A1D1C',
  bgSubtle: '#242927',
  borderHairline: '#2E3432',
  borderWidth: 1,
  inkPrimary: '#F5F3EE',
  inkSecondary: '#A8A29E',
  brandPrimary: '#14B8A6',
  brandPrimaryHover: '#0D9488',
  brandPrimaryInk: '#06201E',
  brandPrimarySoft: '#132E2B',
  brandAccent: '#E07A5F',
  brandAccentSoft: '#351F19',
  brandAccentInk: '#FCD5C8',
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
  bgSubtle: '#F5F5F4',
  borderHairline: '#1C1917',
  borderWidth: 2,
  inkPrimary: '#000000',
  inkSecondary: '#1C1917',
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
  card: 16,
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
