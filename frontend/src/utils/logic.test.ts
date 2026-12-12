import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateCreditBalance,
  filterSkills,
  formatLevelLabel,
  formatModeLabel,
  sessionTodoCounts,
  getStatusDisplay,
  isSafeUrl,
  validatePassword,
} from './logic';
import { scaleFontSize, getThemeTokens } from '../theme/tokens';
import type { SkillListing } from '../types/api';

const sampleSkills: SkillListing[] = [
  {
    id: 'sk-1',
    mentorId: 'u-amina',
    mentorName: 'Amina Tariq',
    mentorAvatar: '/src/assets/images/avatar_amina.jpg',
    mentorVerified: true,
    mentorRating: 4.9,
    mentorSessionsCount: 18,
    title: 'Intro to Figma Auto Layout',
    category: 'Design',
    level: 'BEGINNER',
    description: 'Learn responsive frames and components.',
    highlights: ['Auto Layout'],
    mode: 'ONLINE',
    durationMins: 45,
    languages: ['English', 'Urdu'],
    accessibilityTags: ['Captioned Video', 'Text-Chat Friendly'],
    availabilityDays: ['Mon', 'Wed', 'Sat'],
    availabilityTime: ['Evening'],
    isActive: true,
    createdAt: '2026-11-20T10:00:00Z',
  },
  {
    id: 'sk-2',
    mentorId: 'u-daniel',
    mentorName: 'Daniel Reyes',
    mentorAvatar: '/src/assets/images/avatar_daniel.jpg',
    mentorVerified: true,
    mentorRating: 4.8,
    mentorSessionsCount: 22,
    title: 'Acoustic Guitar Basics',
    category: 'Music',
    level: 'INTERMEDIATE',
    description: 'Learn chords and rhythm patterns.',
    highlights: ['Open Chords'],
    mode: 'IN_PERSON',
    durationMins: 60,
    languages: ['English'],
    accessibilityTags: ['Text-Chat Friendly'],
    availabilityDays: ['Sat', 'Sun'],
    availabilityTime: ['Afternoon'],
    isActive: true,
    createdAt: '2026-11-21T10:00:00Z',
  },
  {
    id: 'sk-3',
    mentorId: 'u-paused',
    mentorName: 'Paused Mentor',
    mentorAvatar: '',
    mentorVerified: false,
    mentorRating: 4.5,
    mentorSessionsCount: 3,
    title: 'Paused Listing',
    category: 'Coding',
    level: 'BEGINNER',
    description: 'Inactive',
    highlights: [],
    mode: 'ONLINE',
    durationMins: 30,
    languages: ['English'],
    accessibilityTags: [],
    availabilityDays: ['Mon'],
    availabilityTime: ['Morning'],
    isActive: false,
    createdAt: '2026-11-22T10:00:00Z',
  },
];

test('validatePassword enforces >= 8 characters and at least 1 number', () => {
  assert.deepEqual(validatePassword('short1'), {
    hasMinLength: false,
    hasNumber: true,
    isValid: false,
  });
  assert.deepEqual(validatePassword('longenough'), {
    hasMinLength: true,
    hasNumber: false,
    isValid: false,
  });
  assert.deepEqual(validatePassword('SkillBridge123'), {
    hasMinLength: true,
    hasNumber: true,
    isValid: true,
  });
});

test('filterSkills filters by active status, search, category, mode, language, accessibilityTag, and blocked users', () => {
  assert.equal(filterSkills(sampleSkills, {}).length, 2);
  assert.equal(filterSkills(sampleSkills, { search: 'figma' }).length, 1);
  assert.equal(filterSkills(sampleSkills, { category: 'Music' }).length, 1);
  assert.equal(filterSkills(sampleSkills, { mode: 'ONLINE' }).length, 1);
  assert.equal(filterSkills(sampleSkills, { language: 'Urdu' }).length, 1);
  assert.equal(filterSkills(sampleSkills, { accessibilityTag: 'Captioned' }).length, 1);
  assert.equal(filterSkills(sampleSkills, {}, new Set(['u-amina'])).length, 1);
});

test('status badges always return symbol + text label', () => {
  assert.deepEqual(getStatusDisplay('PENDING'), { label: 'Pending', symbol: '⏱', tone: 'warning' });
  assert.deepEqual(getStatusDisplay('ACCEPTED'), { label: 'Confirmed', symbol: '✓', tone: 'success' });
  assert.deepEqual(getStatusDisplay('COMPLETED'), { label: 'Completed', symbol: '✓', tone: 'success' });
  assert.deepEqual(getStatusDisplay('DECLINED'), { label: 'Declined', symbol: '✕', tone: 'danger' });
});

test('calculateCreditBalance computes earned, spent, and available credits accurately', () => {
  const result = calculateCreditBalance([
    { id: '1', title: 'Taught Python', date: 'Nov 27', delta: 1 },
    { id: '2', title: 'Taught Accessibility', date: 'Nov 26', delta: 1 },
    { id: '3', title: 'Learned Figma', date: 'Nov 24', delta: -1 },
  ]);
  assert.deepEqual(result, { totalEarned: 2, totalSpent: 1, availableCredits: 1 });
});

test('theme tokens and text scale follow iOS Porcelain, Dark, and WCAG AAA High-Contrast specs', () => {
  const light = getThemeTokens('light');
  const dark = getThemeTokens('dark');
  const hc = getThemeTokens('high-contrast');
  assert.equal(light.bgCanvas, '#F5F6F8');
  assert.equal(light.brandPrimary, '#0A6C67');
  assert.equal(dark.bgCanvas, '#0D0F0E');
  assert.equal(dark.brandPrimary, '#14B8A6');
  assert.equal(hc.bgCanvas, '#FFFFFF');
  assert.equal(hc.inkPrimary, '#000000');
  assert.equal(hc.borderWidth, 2);
  assert.equal(hc.brandPrimary, '#0B4642');
  assert.equal(scaleFontSize(15, 1.0), 15);
  assert.equal(scaleFontSize(15, 1.2), 18);
  assert.equal(scaleFontSize(15, 1.4), 21);
});

test('format helpers and URL validation behave safely', () => {
  assert.equal(formatLevelLabel('ALL_LEVELS'), 'All Levels');
  assert.equal(formatModeLabel('IN_PERSON'), 'In person');
  assert.equal(isSafeUrl('/src/assets/images/avatar.jpg'), true);
  assert.equal(isSafeUrl('https://meet.jit.si/skillbridge-123'), true);
  assert.equal(isSafeUrl('javascript:alert(1)'), false);
});

test('session to-do count matches the Sessions screen rule', () => {
  const now = Date.parse('2026-12-12T12:00:00Z');
  const base = {
    skillListingId: 'l', skillTitle: 'Python', mentorName: 'M', mentorAvatar: '', learnerName: 'L', learnerAvatar: '',
    durationMins: 60, mode: 'ONLINE' as const, accessibilitySummary: '', createdAt: '2026-12-01T00:00:00Z',
  };
  const sessions = [
    // A request for me to answer
    { ...base, id: 'a', mentorId: 'me', learnerId: 'x', isSwap: false, status: 'PENDING' as const, scheduledAt: '2026-12-20T10:00:00Z' },
    // A request I sent: not a to-do
    { ...base, id: 'b', mentorId: 'x', learnerId: 'me', isSwap: false, status: 'PENDING' as const, scheduledAt: '2026-12-20T10:00:00Z' },
    // Started, needs wrap-up; its swap half has no time yet: two to-dos
    { ...base, id: 'c', mentorId: 'me', learnerId: 'x', isSwap: true, offeredSwapTitle: 'Guitar', status: 'ACCEPTED' as const, scheduledAt: '2026-12-04T10:00:00Z' },
    // Upcoming with a future teach-back: nothing to do
    { ...base, id: 'd', mentorId: 'x', learnerId: 'me', isSwap: true, offeredSwapTitle: 'Figma', status: 'ACCEPTED' as const, scheduledAt: '2026-12-15T10:00:00Z', returnScheduledAt: '2026-12-18T10:00:00Z' },
  ];
  assert.deepEqual(sessionTodoCounts(sessions, 'me', now), { replies: 1, scheduled: 2, total: 3 });
});
