export const SKILL_CATEGORIES = [
  'All',
  'Design',
  'Art',
  'Coding',
  'Languages',
  'Music',
  'Cooking',
  'Crafts',
  'Photography',
] as const;

export const OFFER_CATEGORIES = SKILL_CATEGORIES.filter((c) => c !== 'All');

export const LANGUAGES = [
  'English',
  'Urdu',
  'Arabic',
  'Spanish',
  'French',
  'Mandarin',
  'Sign Language',
] as const;

export const ACCESSIBILITY_OPTIONS = [
  'Captioned Video',
  'Text-Chat Friendly',
  'Sign Language Supported',
  'Patient / Slow Pace',
  'Wheelchair Accessible',
] as const;

export const AVAILABILITY_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
export const AVAILABILITY_TIMES = ['Morning', 'Afternoon', 'Evening'] as const;
