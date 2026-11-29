import type { TextScale } from '../types/api';

export interface ThemePalette {
  bgCanvas: string;
  bgSurface: string;
  bgSubtle: string;
  borderHairline: string;
  borderWidth: number;
  inkPrimary: string;
  inkSecondary: string;
  brandPrimary: string;
  brandPrimaryHover: string;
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
  bgCanvas: '#FAF8F5',
  bgSurface: '#FFFFFF',
  bgSubtle: '#F2EFE9',
  borderHairline: '#E6E1D8',
  borderWidth: 1,
  inkPrimary: '#1C1917',
  inkSecondary: '#57534E',
  brandPrimary: '#115E59',
  brandPrimaryHover: '#0D4B47',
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

export const HIGH_CONTRAST_THEME: ThemePalette = {
  bgCanvas: '#FFFFFF',
  bgSurface: '#FFFFFF',
  bgSubtle: '#F5F5F4',
  borderHairline: '#1C1917',
  borderWidth: 2,
  inkPrimary: '#000000',
  inkSecondary: '#1C1917',
  brandPrimary: '#0B4642',
  brandPrimaryHover: '#062D2A',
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
  card: 12,
  input: 12,
  pill: 999,
} as const;

export function getThemeTokens(highContrast: boolean): ThemePalette {
  return highContrast ? HIGH_CONTRAST_THEME : LIGHT_THEME;
}

export function scaleFontSize(basePx: number, textScale: TextScale): number {
  return Math.round(basePx * textScale);
}
