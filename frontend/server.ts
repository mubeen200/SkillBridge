import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express, { type NextFunction, type Request, type Response } from 'express';
import { createServer as createViteServer } from 'vite';
import type {
  AccessibilitySettings,
  BlockedUser,
  CommunityBadge,
  CommunityRequest,
  CreditHistoryItem,
  MessageItem,
  NotificationItem,
  RequestStatus,
  Review,
  SessionItem,
  SessionMode,
  SessionStatus,
  SkillLevel,
  SkillListing,
  User,
} from './src/types/api';
import { calculateCreditBalance, filterSkills, validatePassword } from './src/utils/logic';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const JWT_SECRET = process.env.JWT_SECRET || crypto.randomBytes(32).toString('hex');

const AVATARS = {
  amina: '/src/assets/images/avatar_amina_1795965102499.jpg',
  mubeen: '/src/assets/images/avatar_mubeen_1795965102535.jpg',
  daniel: '/src/assets/images/avatar_daniel_1795965104286.jpg',
  zara: '/src/assets/images/avatar_zara_1795965104687.jpg',
  bilal: '/src/assets/images/avatar_bilal_1795965104128.jpg',
};

interface StoredUser extends User {
  passwordHash: string;
  passwordSalt: string;
}

interface AuthRequest extends Request {
  userId?: string;
}

function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const actualSalt = salt || crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, actualSalt, 64).toString('hex');
  return { hash, salt: actualSalt };
}

function verifyPassword(password: string, salt: string, expectedHash: string): boolean {
  const derived = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHash, 'hex');
  if (derived.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derived, expectedBuf);
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

function base64UrlDecode(input: string): string {
  let str = input.replace(/-/g, '+').replace(/_/g, '/');
  while (str.length % 4) str += '=';
  return Buffer.from(str, 'base64').toString('utf8');
}

function signToken(payload: { sub: string; email: string }): string {
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const body = base64UrlEncode(
    JSON.stringify({
      ...payload,
      iat: Math.floor(Date.now() / 1000),
      exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7,
    }),
  );
  const signature = base64UrlEncode(
    crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest(),
  );
  return `${header}.${body}.${signature}`;
}

function verifyToken(token: string): { sub: string; email: string } | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, body, sig] = parts;
    const expectedSig = base64UrlEncode(
      crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest(),
    );
    const sigBuf = Buffer.from(sig);
    const expBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return null;
    }
    const decoded = JSON.parse(base64UrlDecode(body)) as {
      sub?: string;
      email?: string;
      exp?: number;
    };
    if (!decoded.sub || !decoded.email) return null;
    if (decoded.exp && decoded.exp < Math.floor(Date.now() / 1000)) return null;
    return { sub: decoded.sub, email: decoded.email };
  } catch {
    return null;
  }
}

function toPublicUser(u: StoredUser): User {
  const { passwordHash: _ph, passwordSalt: _ps, ...publicUser } = u;
  return publicUser;
}

function makeDefaultAccessibility(): AccessibilitySettings {
  return {
    highContrast: false,
    textScale: 1.0,
    reduceMotion: false,
    appLanguage: 'English',
    defaultCommPrefs: ['Captioned Video', 'Text-Chat Friendly'],
  };
}

// --- Seed Data ---
const demoCreds = hashPassword('SkillBridge123');
const peerCreds = hashPassword('CommunityPass123');

const users = new Map<string, StoredUser>();

function seedUser(u: Omit<StoredUser, 'passwordHash' | 'passwordSalt'>, isDemo = false) {
  const creds = isDemo ? demoCreds : peerCreds;
  users.set(u.id, {
    ...u,
    passwordHash: creds.hash,
    passwordSalt: creds.salt,
  });
}

seedUser(
  {
    id: 'u-mubeen',
    fullName: 'Mubeen Ahmed',
    email: 'mubeen@skillbridge.app',
    city: 'Lahore (PKT)',
    bio: 'CS student happy to swap Python & web dev for design or music.',
    avatarUrl: AVATARS.mubeen,
    verified: true,
    languages: ['English', 'Urdu'],
    teachSkills: ['Python Basics', 'Web Accessibility'],
    learnSkills: ['Figma UI Design', 'Acoustic Guitar', 'Urdu Calligraphy'],
    accessibility: makeDefaultAccessibility(),
    stats: { taughtCount: 12, learnedCount: 8, rating: 4.9, reviewCount: 11 },
    availableCredits: 4,
    onboardingCompleted: true,
  },
  true,
);

seedUser({
  id: 'u-amina',
  fullName: 'Amina Tariq',
  email: 'amina@skillbridge.app',
  city: 'Lahore • Online',
  bio: 'Product designer & community educator helping neighbors build accessible interfaces and calm digital tools.',
  avatarUrl: AVATARS.amina,
  verified: true,
  languages: ['English', 'Urdu'],
  teachSkills: ['Practical Figma & UI Foundations', 'Accessible Design Systems'],
  learnSkills: ['Python Basics', 'Sourdough Baking'],
  accessibility: makeDefaultAccessibility(),
  stats: { taughtCount: 18, learnedCount: 9, rating: 4.9, reviewCount: 14 },
  availableCredits: 9,
  onboardingCompleted: true,
});

seedUser({
  id: 'u-daniel',
  fullName: 'Daniel Okafor',
  email: 'daniel@skillbridge.app',
  city: 'London • Online',
  bio: 'Musician and software mentor who enjoys relaxed, text-friendly 1-on-1 teaching.',
  avatarUrl: AVATARS.daniel,
  verified: true,
  languages: ['English'],
  teachSkills: ['Acoustic Guitar Basics', 'Python Programming Basics'],
  learnSkills: ['Conversational Urdu'],
  accessibility: makeDefaultAccessibility(),
  stats: { taughtCount: 22, learnedCount: 6, rating: 4.8, reviewCount: 16 },
  availableCredits: 6,
  onboardingCompleted: true,
});

seedUser({
  id: 'u-zara',
  fullName: 'Zara Khan',
  email: 'zara@skillbridge.app',
  city: 'Karachi • Online',
  bio: 'Baker, calligrapher, and accessibility advocate who loves sharing step-by-step craft skills.',
  avatarUrl: AVATARS.zara,
  verified: true,
  languages: ['English', 'Urdu'],
  teachSkills: ['Sourdough & Flatbread Baking', 'Urdu Calligraphy Basics'],
  learnSkills: ['Screen Reader Testing (NVDA)'],
  accessibility: makeDefaultAccessibility(),
  stats: { taughtCount: 9, learnedCount: 5, rating: 5.0, reviewCount: 9 },
  availableCredits: 4,
  onboardingCompleted: true,
});

seedUser({
  id: 'u-bilal',
  fullName: 'Bilal Khan',
  email: 'bilal@skillbridge.app',
  city: 'Islamabad • Online',
  bio: 'Frontend developer and acoustic guitarist passionate about WCAG accessibility and prototyping.',
  avatarUrl: AVATARS.bilal,
  verified: true,
  languages: ['English', 'Urdu'],
  teachSkills: ['Figma Prototyping & User Flows', 'Accessible Web Landmarks'],
  learnSkills: ['Python Basics'],
  accessibility: makeDefaultAccessibility(),
  stats: { taughtCount: 19, learnedCount: 7, rating: 4.9, reviewCount: 12 },
  availableCredits: 5,
  onboardingCompleted: true,
});

const skillListings: SkillListing[] = [
  {
    id: 'sk-figma-foundations',
    mentorId: 'u-amina',
    mentorName: 'Amina Tariq',
    mentorAvatar: AVATARS.amina,
    mentorVerified: true,
    mentorRating: 4.9,
    mentorSessionsCount: 18,
    mentorBio: 'Product designer & community educator helping neighbors build accessible interfaces.',
    title: 'Practical Figma & UI Foundations',
    category: 'Design',
    level: 'BEGINNER',
    description:
      'Build confidence with Figma Auto Layout, reusable components, and high-contrast accessible UI kits through guided hands-on exercises.',
    highlights: [
      'Set up clean Auto Layout frames and responsive spacing.',
      'Build reusable buttons, cards, and accessible form inputs.',
      'Check color contrast and organize components for handoff.',
    ],
    mode: 'ONLINE',
    durationMins: 45,
    languages: ['English', 'Urdu'],
    accessibilityTags: ['Captioned Video', 'Text-Chat Friendly'],
    availabilityDays: ['Mon', 'Wed', 'Sat'],
    availabilityTime: ['Afternoon', 'Evening'],
    isActive: true,
    createdAt: '2026-11-20T09:00:00Z',
  },
  {
    id: 'sk-guitar-basics',
    mentorId: 'u-daniel',
    mentorName: 'Daniel Okafor',
    mentorAvatar: AVATARS.daniel,
    mentorVerified: true,
    mentorRating: 4.8,
    mentorSessionsCount: 22,
    mentorBio: 'Musician and software mentor who enjoys relaxed, patient 1-on-1 teaching.',
    title: 'Acoustic Guitar Basics',
    category: 'Music',
    level: 'INTERMEDIATE',
    description:
      'Master clean open chord transitions, relaxed strumming patterns, and play your first full acoustic song at a comfortable pace.',
    highlights: [
      'Finger placement for effortless chord transitions.',
      'Rhythm & strumming exercises with visual chord sheets.',
      'Practice plan tailored to your daily schedule.',
    ],
    mode: 'IN_PERSON',
    durationMins: 60,
    languages: ['English'],
    accessibilityTags: ['Text-Chat Friendly', 'Patient / Slow Pace'],
    availabilityDays: ['Thu', 'Sat', 'Sun'],
    availabilityTime: ['Afternoon', 'Evening'],
    isActive: true,
    createdAt: '2026-11-21T11:30:00Z',
  },
  {
    id: 'sk-sourdough',
    mentorId: 'u-zara',
    mentorName: 'Zara Khan',
    mentorAvatar: AVATARS.zara,
    mentorVerified: true,
    mentorRating: 5.0,
    mentorSessionsCount: 9,
    mentorBio: 'Baker, calligrapher, and community craft teacher.',
    title: 'Sourdough & Flatbread Baking',
    category: 'Cooking',
    level: 'BEGINNER',
    description:
      'Learn starter maintenance, hydration ratios, and home-oven flatbread & sourdough baking with clear step-by-step captioned guidance.',
    highlights: [
      'Maintain a reliable starter without waste.',
      'Shape dough confidently using everyday kitchen tools.',
      'Receive written step-by-step recipe cards in chat.',
    ],
    mode: 'ONLINE',
    durationMins: 45,
    languages: ['English', 'Urdu'],
    accessibilityTags: ['Captioned Video', 'Quiet / 1-on-1 Only'],
    availabilityDays: ['Tue', 'Fri', 'Sun'],
    availabilityTime: ['Morning', 'Afternoon'],
    isActive: true,
    createdAt: '2026-11-22T08:00:00Z',
  },
  {
    id: 'sk-figma-proto',
    mentorId: 'u-bilal',
    mentorName: 'Bilal Khan',
    mentorAvatar: AVATARS.bilal,
    mentorVerified: true,
    mentorRating: 4.8,
    mentorSessionsCount: 19,
    mentorBio: 'Frontend developer & UX prototyper focused on accessible user flows.',
    title: 'Figma Prototyping & User Flows',
    category: 'Design',
    level: 'INTERMEDIATE',
    description:
      'Turn static wireframes into testable interactive mobile prototypes and run calm usability sessions.',
    highlights: [
      'Connect screens with smart component states.',
      'Map clear user flows and error recovery paths.',
      'Share prototypes for peer feedback.',
    ],
    mode: 'ONLINE',
    durationMins: 45,
    languages: ['English'],
    accessibilityTags: ['Text-Chat Friendly', 'Captioned Video'],
    availabilityDays: ['Mon', 'Thu', 'Sat'],
    availabilityTime: ['Evening'],
    isActive: true,
    createdAt: '2026-11-22T14:00:00Z',
  },
  {
    id: 'sk-design-systems',
    mentorId: 'u-amina',
    mentorName: 'Amina Tariq',
    mentorAvatar: AVATARS.amina,
    mentorVerified: true,
    mentorRating: 4.9,
    mentorSessionsCount: 18,
    mentorBio: 'Product designer & community educator.',
    title: 'Accessible Design Systems in Figma',
    category: 'Design',
    level: 'INTERMEDIATE',
    description:
      'Craft WCAG AA/AAA token systems, accessible typography scales, and inclusive component variants.',
    highlights: [
      'Build light and high-contrast color token sets.',
      'Document focus states and 48px touch targets.',
      'Audit real screens for contrast and clarity.',
    ],
    mode: 'ONLINE',
    durationMins: 60,
    languages: ['English', 'Urdu'],
    accessibilityTags: ['Captioned Video', 'Text-Chat Friendly'],
    availabilityDays: ['Wed', 'Sat'],
    availabilityTime: ['Evening'],
    isActive: true,
    createdAt: '2026-11-23T10:00:00Z',
  },
  {
    id: 'sk-python-basics',
    mentorId: 'u-mubeen',
    mentorName: 'Mubeen Ahmed',
    mentorAvatar: AVATARS.mubeen,
    mentorVerified: true,
    mentorRating: 4.9,
    mentorSessionsCount: 12,
    mentorBio: 'CS student happy to swap Python & web dev for design or music.',
    title: 'Python Programming Basics',
    category: 'Coding',
    level: 'BEGINNER',
    description:
      'Start coding from scratch with gentle hands-on Python automation scripts, functions, and everyday data tasks.',
    highlights: [
      'Write your first Python scripts with zero jargon.',
      'Understand lists, loops, and functions clearly.',
      'Automate repetitive file or spreadsheet tasks.',
    ],
    mode: 'ONLINE',
    durationMins: 45,
    languages: ['English', 'Urdu'],
    accessibilityTags: ['Text-Chat Friendly', 'Captioned Video'],
    availabilityDays: ['Mon', 'Wed', 'Sat'],
    availabilityTime: ['Evening'],
    isActive: true,
    createdAt: '2026-11-18T12:00:00Z',
  },
  {
    id: 'sk-web-a11y',
    mentorId: 'u-mubeen',
    mentorName: 'Mubeen Ahmed',
    mentorAvatar: AVATARS.mubeen,
    mentorVerified: true,
    mentorRating: 4.9,
    mentorSessionsCount: 12,
    mentorBio: 'CS student happy to swap Python & web dev for design or music.',
    title: 'Accessible Web Landmarks & Git Essentials',
    category: 'Coding',
    level: 'ALL_LEVELS',
    description:
      'Learn semantic HTML landmarks, screen-reader testing basics, and clean Git & GitHub collaboration workflows.',
    highlights: [
      'Audit headings, landmarks, and keyboard focus.',
      'Create clean pull requests and resolve conflicts calmly.',
    ],
    mode: 'ONLINE',
    durationMins: 45,
    languages: ['English', 'Urdu'],
    accessibilityTags: ['Captioned Video', 'Text-Chat Friendly', 'Sign Language Supported'],
    availabilityDays: ['Tue', 'Thu', 'Sat'],
    availabilityTime: ['Afternoon', 'Evening'],
    isActive: true,
    createdAt: '2026-11-19T15:00:00Z',
  },
  {
    id: 'sk-urdu-calligraphy',
    mentorId: 'u-zara',
    mentorName: 'Zara Khan',
    mentorAvatar: AVATARS.zara,
    mentorVerified: true,
    mentorRating: 5.0,
    mentorSessionsCount: 9,
    mentorBio: 'Calligrapher & community craft mentor.',
    title: 'Urdu Calligraphy Basics',
    category: 'Languages',
    level: 'BEGINNER',
    description:
      'Learn foundational Nastaliq pen angles, letter proportions, and mindful calligraphy practice from home.',
    highlights: [
      'Choose beginner bamboo pens and ink.',
      'Practice basic strokes and letter connections.',
    ],
    mode: 'BOTH',
    durationMins: 45,
    languages: ['Urdu', 'English'],
    accessibilityTags: ['Patient / Slow Pace', 'Captioned Video'],
    availabilityDays: ['Wed', 'Sun'],
    availabilityTime: ['Afternoon'],
    isActive: true,
    createdAt: '2026-11-24T13:00:00Z',
  },
];

const bookmarksByUser = new Map<string, Set<string>>([
  ['u-mubeen', new Set(['sk-figma-foundations', 'sk-guitar-basics', 'sk-design-systems'])],
]);

const communityRequests: CommunityRequest[] = [
  {
    id: 'req-1',
    requesterId: 'u-zara',
    requesterName: 'Nadia Hussain',
    requesterAvatar: AVATARS.zara,
    wantedSkill: 'Basic Sign Language (PSL)',
    category: 'Languages',
    offeredSwapSkill: 'Excel & Data Entry',
    mode: 'ONLINE',
    languages: ['Urdu', 'English'],
    accessibilityNeeds: ['Captioned Video'],
    notes: 'Would love a friendly beginner introduction to everyday signs.',
    status: 'OPEN',
    createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'req-2',
    requesterId: 'u-daniel',
    requesterName: 'Daniel Okafor',
    requesterAvatar: AVATARS.daniel,
    wantedSkill: 'Conversational Urdu',
    category: 'Languages',
    offeredSwapSkill: 'Python Programming Basics',
    mode: 'ONLINE',
    languages: ['English'],
    accessibilityNeeds: ['Text-Chat Friendly'],
    notes: 'Looking to practice greetings and everyday dialogue.',
    status: 'OPEN',
    createdAt: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'req-3',
    requesterId: 'u-zara',
    requesterName: 'Zara Khan',
    requesterAvatar: AVATARS.zara,
    wantedSkill: 'Screen Reader Testing (NVDA)',
    category: 'Coding',
    offeredSwapSkill: 'Urdu Calligraphy',
    mode: 'ONLINE',
    languages: ['Urdu', 'English'],
    accessibilityNeeds: ['Captioned Video'],
    notes: 'Want to test my community craft blog with NVDA.',
    status: 'OPEN',
    createdAt: new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString(),
  },
];

const sessions: SessionItem[] = [
  {
    id: 'sess-incoming-1',
    skillListingId: 'sk-python-basics',
    skillTitle: 'Python Basics',
    mentorId: 'u-mubeen',
    mentorName: 'Mubeen Ahmed',
    mentorAvatar: AVATARS.mubeen,
    learnerId: 'u-bilal',
    learnerName: 'Bilal Khan',
    learnerAvatar: AVATARS.bilal,
    isSwap: true,
    offeredSwapTitle: 'Acoustic Guitar',
    scheduledAt: '2026-12-03T18:00:00Z',
    durationMins: 45,
    mode: 'ONLINE',
    accessibilitySummary: 'Online • Captioned Video',
    note: 'Excited to swap Python fundamentals for beginner guitar chords!',
    status: 'PENDING',
    createdAt: '2026-11-28T16:00:00Z',
  },
  {
    id: 'sess-outgoing-1',
    skillListingId: 'sk-design-systems',
    skillTitle: 'Accessible Design Systems in Figma',
    mentorId: 'u-amina',
    mentorName: 'Amina Tariq',
    mentorAvatar: AVATARS.amina,
    learnerId: 'u-mubeen',
    learnerName: 'Mubeen Ahmed',
    learnerAvatar: AVATARS.mubeen,
    isSwap: false,
    scheduledAt: '2026-12-04T17:30:00Z',
    durationMins: 60,
    mode: 'ONLINE',
    accessibilitySummary: 'Online • Captioned Video',
    note: 'Would love feedback on high-contrast color tokens.',
    status: 'PENDING',
    createdAt: '2026-11-28T19:00:00Z',
  },
  {
    id: 'sess-upcoming-1',
    skillListingId: 'sk-figma-foundations',
    skillTitle: 'Figma & UI Foundations',
    mentorId: 'u-amina',
    mentorName: 'Amina Tariq',
    mentorAvatar: AVATARS.amina,
    learnerId: 'u-mubeen',
    learnerName: 'Mubeen Ahmed',
    learnerAvatar: AVATARS.mubeen,
    isSwap: true,
    offeredSwapTitle: 'Python Basics',
    scheduledAt: '2026-12-02T17:30:00Z',
    durationMins: 45,
    mode: 'ONLINE',
    accessibilitySummary: 'Online • Captioned Video',
    note: 'Prefer captions on + written summary links in chat',
    meetingLink: 'https://meet.jit.si/skillbridge-figma-swap-2026',
    status: 'ACCEPTED',
    createdAt: '2026-11-27T11:00:00Z',
  },
  {
    id: 'sess-completed-1',
    skillListingId: 'sk-urdu-calligraphy',
    skillTitle: 'Urdu Calligraphy Basics',
    mentorId: 'u-zara',
    mentorName: 'Zara Khan',
    mentorAvatar: AVATARS.zara,
    learnerId: 'u-mubeen',
    learnerName: 'Mubeen Ahmed',
    learnerAvatar: AVATARS.mubeen,
    isSwap: false,
    scheduledAt: '2026-11-25T15:00:00Z',
    durationMins: 45,
    mode: 'ONLINE',
    accessibilitySummary: 'Online • Captioned Video',
    note: 'Beginner pen angles and first letters.',
    status: 'COMPLETED',
    hasReview: false,
    createdAt: '2026-11-22T09:00:00Z',
  },
];

const reviews: Review[] = [
  {
    id: 'rev-1',
    mentorId: 'u-amina',
    reviewerId: 'u-zara',
    reviewerName: 'Sana Malik',
    rating: 5,
    tags: ['Patient Teacher', 'Accessible Pace'],
    comment: 'Amina explained Auto Layout step by step and shared captioned notes afterward. Really patient and welcoming!',
    createdAt: '2026-11-24T12:00:00Z',
  },
  {
    id: 'rev-2',
    mentorId: 'u-amina',
    reviewerId: 'u-bilal',
    reviewerName: 'Tariq Mahmood',
    rating: 5,
    tags: ['Clear Explanations', 'Well Prepared'],
    comment: 'Very patient and thoughtful feedback on my first portfolio project.',
    createdAt: '2026-11-20T15:00:00Z',
  },
  {
    id: 'rev-3',
    mentorId: 'u-daniel',
    reviewerId: 'u-mubeen',
    reviewerName: 'Mubeen Ahmed',
    rating: 5,
    tags: ['Patient Teacher', 'Great Communication'],
    comment: 'Super clear chord diagrams and relaxed pacing.',
    createdAt: '2026-11-18T18:00:00Z',
  },
];

const messages: MessageItem[] = [
  {
    id: 'msg-1',
    senderId: 'u-amina',
    receiverId: 'u-mubeen',
    sessionId: 'sess-upcoming-1',
    body: 'Hi Mubeen! Looking forward to our Figma ↔ Python swap tomorrow.',
    read: true,
    createdAt: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
  },
  {
    id: 'msg-2',
    senderId: 'u-mubeen',
    receiverId: 'u-amina',
    sessionId: 'sess-upcoming-1',
    body: 'Same here! Could we keep live captions enabled and share links in chat?',
    read: true,
    createdAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
  },
  {
    id: 'msg-3',
    senderId: 'u-amina',
    receiverId: 'u-mubeen',
    sessionId: 'sess-upcoming-1',
    body: 'Shared the Figma link + live captions will be on from the start.',
    read: false,
    createdAt: new Date(Date.now() - 2 * 60 * 1000).toISOString(),
  },
  {
    id: 'msg-4',
    senderId: 'u-daniel',
    receiverId: 'u-mubeen',
    body: "Let's cover functions and loops at 5:30 PM — text chat works great for me.",
    read: false,
    createdAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'msg-5',
    senderId: 'u-zara',
    receiverId: 'u-mubeen',
    body: 'Thank you for the written summary notes — super helpful!',
    read: true,
    createdAt: new Date(Date.now() - 26 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'msg-6',
    senderId: 'u-bilal',
    receiverId: 'u-mubeen',
    body: 'Happy to review your screen reader landmarks next week.',
    read: true,
    createdAt: new Date(Date.now() - 72 * 60 * 60 * 1000).toISOString(),
  },
];

const notificationsByUser = new Map<string, NotificationItem[]>([
  [
    'u-mubeen',
    [
      {
        id: 'notif-1',
        type: 'ACCEPTED',
        title: 'Amina Tariq accepted your swap request',
        subtitle: 'Wed, 5:30 PM • Tap to open chat',
        read: false,
        createdAt: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
        group: 'Today',
        targetRoute: 'chat',
        targetId: 'u-amina',
      },
      {
        id: 'notif-2',
        type: 'REQUEST',
        title: 'New skill swap request from Bilal Khan',
        subtitle: 'Python Basics ↔ Acoustic Guitar',
        read: false,
        createdAt: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
        group: 'Today',
        targetRoute: 'sessions',
        targetId: 'sess-incoming-1',
      },
      {
        id: 'notif-3',
        type: 'REVIEW',
        title: 'Zara Khan left you a 5-star review',
        subtitle: 'Super patient and clear!',
        read: true,
        createdAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
        group: 'Earlier',
        targetRoute: 'profile',
      },
      {
        id: 'notif-4',
        type: 'REMINDER',
        title: 'Session reminder',
        subtitle: 'Figma Foundations starts in 24 hours',
        read: true,
        createdAt: new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString(),
        group: 'Earlier',
        targetRoute: 'sessionDetail',
        targetId: 'sess-upcoming-1',
      },
    ],
  ],
]);

const creditHistoryByUser = new Map<string, CreditHistoryItem[]>([
  [
    'u-mubeen',
    [
      { id: 'cr-1', title: 'Taught Python Basics', date: 'Nov 27', delta: 1 },
      { id: 'cr-2', title: 'Learned Figma Foundations', date: 'Nov 24', delta: -1 },
      { id: 'cr-3', title: 'Taught Web Accessibility', date: 'Nov 20', delta: 1 },
      { id: 'cr-4', title: 'Taught Git & GitHub Essentials', date: 'Nov 16', delta: 1 },
      { id: 'cr-5', title: 'Taught Intro to HTML Landmarks', date: 'Nov 12', delta: 1 },
      { id: 'cr-6', title: 'Learned Acoustic Guitar Basics', date: 'Nov 9', delta: -1 },
      { id: 'cr-7', title: 'Taught Python Loops Workshop', date: 'Nov 5', delta: 1 },
      { id: 'cr-8', title: 'Taught Community Tech Help', date: 'Nov 1', delta: 1 },
    ],
  ],
]);

const blockedUsersByUser = new Map<string, BlockedUser[]>([['u-mubeen', []]]);
const resetTokens = new Map<string, { email: string; expiresAt: number }>();

function getUserBadges(user: User): CommunityBadge[] {
  return [
    {
      id: 'b-swap',
      title: 'First Swap',
      description: 'Completed your first 1-on-1 skill exchange',
      icon: 'swap',
      earned: user.stats.taughtCount > 0,
    },
    {
      id: 'b-a11y',
      title: 'Accessible Mentor',
      description: 'Hosted 5+ captioned or text-friendly sessions',
      icon: 'captions',
      earned: user.stats.taughtCount >= 5,
    },
    {
      id: 'b-star',
      title: '5-Star Helper',
      description: 'Maintained a 4.8+ community rating',
      icon: 'star',
      earned: user.stats.rating >= 4.8,
    },
    {
      id: 'b-lang',
      title: 'Multilingual Bridge',
      description: 'Taught in 2+ community languages',
      icon: 'translate',
      earned: user.languages.length >= 2,
    },
  ];
}

function getBlockedSet(userId?: string): Set<string> {
  if (!userId) return new Set();
  return new Set((blockedUsersByUser.get(userId) ?? []).map((b) => b.id));
}

function requireAuth(req: AuthRequest, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ message: 'Authentication required. Please sign in.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const payload = verifyToken(token);
  if (!payload || !users.has(payload.sub)) {
    res.status(401).json({ message: 'Session expired or invalid token.' });
    return;
  }
  req.userId = payload.sub;
  next();
}

function optionalAuth(req: AuthRequest, _res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const payload = verifyToken(authHeader.slice(7).trim());
    if (payload && users.has(payload.sub)) {
      req.userId = payload.sub;
    }
  }
  next();
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  const api = express.Router();

  // --- AUTH ---
  api.post('/auth/register', (req: Request, res: Response) => {
    const { fullName, email, password, city } = req.body ?? {};
    if (typeof fullName !== 'string' || fullName.trim().length < 2) {
      res.status(400).json({ message: 'Please enter your full name.' });
      return;
    }
    if (typeof email !== 'string' || !email.includes('@')) {
      res.status(400).json({ message: 'Please enter a valid email address.' });
      return;
    }
    if (typeof password !== 'string' || !validatePassword(password).isValid) {
      res.status(400).json({ message: 'Password must be at least 8 characters and include 1 number.' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    for (const existing of users.values()) {
      if (existing.email.toLowerCase() === normalizedEmail) {
        res.status(409).json({ message: 'An account with this email already exists.' });
        return;
      }
    }

    const id = `u-${crypto.randomUUID().slice(0, 8)}`;
    const { hash, salt } = hashPassword(password);
    const newUser: StoredUser = {
      id,
      fullName: fullName.trim(),
      email: normalizedEmail,
      city: typeof city === 'string' && city.trim() ? city.trim() : 'Online Community',
      bio: 'New SkillBridge community member ready to learn and share skills.',
      avatarUrl: AVATARS.mubeen,
      verified: true,
      languages: ['English'],
      teachSkills: [],
      learnSkills: [],
      accessibility: makeDefaultAccessibility(),
      stats: { taughtCount: 0, learnedCount: 0, rating: 5.0, reviewCount: 0 },
      availableCredits: 2,
      onboardingCompleted: false,
      passwordHash: hash,
      passwordSalt: salt,
    };

    users.set(id, newUser);
    bookmarksByUser.set(id, new Set());
    creditHistoryByUser.set(id, [
      { id: `cr-${Date.now()}`, title: 'Welcome Community Credits', date: 'Today', delta: 2 },
    ]);
    notificationsByUser.set(id, [
      {
        id: `notif-${Date.now()}`,
        type: 'SYSTEM',
        title: 'Welcome to SkillBridge!',
        subtitle: 'Explore neighbors sharing skills or offer your own.',
        read: false,
        createdAt: new Date().toISOString(),
        group: 'Today',
      },
    ]);
    blockedUsersByUser.set(id, []);

    const accessToken = signToken({ sub: newUser.id, email: newUser.email });
    res.status(201).json({ accessToken, user: toPublicUser(newUser) });
  });

  api.post('/auth/login', (req: Request, res: Response) => {
    const { email, password } = req.body ?? {};
    if (typeof email !== 'string' || typeof password !== 'string') {
      res.status(400).json({ message: 'Email and password are required.' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const matched = Array.from(users.values()).find(
      (u) => u.email.toLowerCase() === normalizedEmail,
    );

    if (!matched || !verifyPassword(password, matched.passwordSalt, matched.passwordHash)) {
      res.status(401).json({ message: 'Invalid email or password. Try mubeen@skillbridge.app / SkillBridge123' });
      return;
    }

    const accessToken = signToken({ sub: matched.id, email: matched.email });
    res.json({ accessToken, user: toPublicUser(matched) });
  });

  api.post('/auth/forgot-password', (req: Request, res: Response) => {
    const { email } = req.body ?? {};
    if (typeof email !== 'string' || !email.includes('@')) {
      res.status(400).json({ message: 'Please provide a valid email address.' });
      return;
    }
    const token = crypto.randomBytes(6).toString('hex');
    resetTokens.set(token, {
      email: email.trim().toLowerCase(),
      expiresAt: Date.now() + 15 * 60 * 1000,
    });
    res.json({
      message: `Reset link sent to ${email.trim()} — check your inbox or spam folder.`,
      devResetToken: token,
    });
  });

  api.post('/auth/reset-password', (req: Request, res: Response) => {
    const { token, newPassword } = req.body ?? {};
    if (typeof token !== 'string' || typeof newPassword !== 'string') {
      res.status(400).json({ message: 'Reset token and new password are required.' });
      return;
    }
    const entry = resetTokens.get(token.trim());
    if (!entry || entry.expiresAt < Date.now()) {
      res.status(400).json({ message: 'Reset token is invalid or has expired.' });
      return;
    }
    if (!validatePassword(newPassword).isValid) {
      res.status(400).json({ message: 'Password must be at least 8 characters with 1 number.' });
      return;
    }

    const matched = Array.from(users.values()).find(
      (u) => u.email.toLowerCase() === entry.email,
    );
    if (matched) {
      const { hash, salt } = hashPassword(newPassword);
      matched.passwordHash = hash;
      matched.passwordSalt = salt;
    }
    resetTokens.delete(token.trim());
    res.json({ message: 'Your password has been updated. You can now sign in.' });
  });

  // --- USERS & ACCESSIBILITY ---
  api.get('/users/me', requireAuth, (req: AuthRequest, res: Response) => {
    const user = users.get(req.userId!)!;
    const myListings = skillListings.filter((s) => s.mentorId === user.id);
    const pub = toPublicUser(user);
    res.json({
      user: pub,
      skillListings: myListings,
      badges: getUserBadges(pub),
      stats: pub.stats,
    });
  });

  api.patch('/users/me', requireAuth, (req: AuthRequest, res: Response) => {
    const user = users.get(req.userId!)!;
    const { fullName, bio, avatarUrl, city, languages, teachSkills, learnSkills, onboardingCompleted } =
      req.body ?? {};
    if (typeof fullName === 'string' && fullName.trim()) user.fullName = fullName.trim();
    if (typeof bio === 'string') user.bio = bio.trim();
    if (typeof avatarUrl === 'string' && avatarUrl.startsWith('/')) user.avatarUrl = avatarUrl;
    if (typeof city === 'string') user.city = city.trim();
    if (Array.isArray(languages)) user.languages = languages.filter((x): x is string => typeof x === 'string');
    if (Array.isArray(teachSkills)) user.teachSkills = teachSkills.filter((x): x is string => typeof x === 'string');
    if (Array.isArray(learnSkills)) user.learnSkills = learnSkills.filter((x): x is string => typeof x === 'string');
    if (typeof onboardingCompleted === 'boolean') user.onboardingCompleted = onboardingCompleted;

    // Sync mentor name in listings
    for (const listing of skillListings) {
      if (listing.mentorId === user.id) {
        listing.mentorName = user.fullName;
      }
    }

    res.json({ user: toPublicUser(user) });
  });

  api.patch('/users/me/accessibility', requireAuth, (req: AuthRequest, res: Response) => {
    const user = users.get(req.userId!)!;
    const { highContrast, textScale, reduceMotion, appLanguage, defaultCommPrefs } = req.body ?? {};
    if (typeof highContrast === 'boolean') user.accessibility.highContrast = highContrast;
    if (textScale === 1.0 || textScale === 1.2 || textScale === 1.4) {
      user.accessibility.textScale = textScale;
    }
    if (typeof reduceMotion === 'boolean') user.accessibility.reduceMotion = reduceMotion;
    if (typeof appLanguage === 'string' && appLanguage.trim()) {
      user.accessibility.appLanguage = appLanguage.trim();
    }
    if (Array.isArray(defaultCommPrefs)) {
      user.accessibility.defaultCommPrefs = defaultCommPrefs.filter(
        (x): x is string => typeof x === 'string',
      );
    }
    res.json({ accessibility: user.accessibility });
  });

  api.get('/users/me/credits', requireAuth, (req: AuthRequest, res: Response) => {
    const user = users.get(req.userId!)!;
    const history = creditHistoryByUser.get(user.id) ?? [];
    const computed = calculateCreditBalance(history);
    const pub = toPublicUser(user);
    res.json({
      availableCredits: Math.max(user.availableCredits, computed.availableCredits),
      totalEarned: Math.max(user.stats.taughtCount, computed.totalEarned),
      totalSpent: Math.max(user.stats.learnedCount, computed.totalSpent),
      badges: getUserBadges(pub),
      history,
    });
  });

  api.get('/users/:id', (req: Request, res: Response) => {
    const target = users.get(req.params.id);
    if (!target) {
      res.status(404).json({ message: 'Mentor profile not found.' });
      return;
    }
    const pub = toPublicUser(target);
    const mentorListings = skillListings.filter((s) => s.mentorId === target.id && s.isActive);
    const mentorReviews = reviews.filter((r) => r.mentorId === target.id);
    res.json({
      user: pub,
      listings: mentorListings,
      reviews: mentorReviews,
      badges: getUserBadges(pub),
    });
  });

  // --- SKILLS & BOOKMARKS ---
  api.get('/skills/bookmarks/me', requireAuth, (req: AuthRequest, res: Response) => {
    const savedIds = bookmarksByUser.get(req.userId!) ?? new Set<string>();
    const saved = skillListings
      .filter((s) => savedIds.has(s.id))
      .map((s) => ({ ...s, isBookmarked: true }));
    res.json(saved);
  });

  api.get('/skills', optionalAuth, (req: AuthRequest, res: Response) => {
    const savedIds = req.userId ? bookmarksByUser.get(req.userId) ?? new Set<string>() : new Set<string>();
    const blockedSet = getBlockedSet(req.userId);
    const modeParam = typeof req.query.mode === 'string' ? (req.query.mode as SessionMode) : '';
    const levelParam = typeof req.query.level === 'string' ? (req.query.level as SkillLevel) : '';

    const filtered = filterSkills(
      skillListings,
      {
        search: typeof req.query.search === 'string' ? req.query.search : '',
        category: typeof req.query.category === 'string' ? req.query.category : '',
        mode: modeParam,
        level: levelParam,
        language: typeof req.query.language === 'string' ? req.query.language : '',
        accessibilityTag:
          typeof req.query.accessibilityTag === 'string' ? req.query.accessibilityTag : '',
      },
      blockedSet,
    ).map((s) => ({
      ...s,
      isBookmarked: savedIds.has(s.id),
    }));

    res.json(filtered);
  });

  api.get('/skills/:id', optionalAuth, (req: AuthRequest, res: Response) => {
    const skill = skillListings.find((s) => s.id === req.params.id);
    if (!skill) {
      res.status(404).json({ message: 'Skill listing not found.' });
      return;
    }
    const savedIds = req.userId ? bookmarksByUser.get(req.userId) ?? new Set<string>() : new Set<string>();
    const skillReviews = reviews.filter((r) => r.mentorId === skill.mentorId);
    res.json({
      ...skill,
      isBookmarked: savedIds.has(skill.id),
      reviews: skillReviews,
    });
  });

  api.post('/skills', requireAuth, (req: AuthRequest, res: Response) => {
    const user = users.get(req.userId!)!;
    const {
      title,
      category,
      level,
      description,
      mode,
      durationMins,
      languages,
      accessibilityTags,
      availabilityDays,
      availabilityTime,
    } = req.body ?? {};

    if (typeof title !== 'string' || title.trim().length < 3) {
      res.status(400).json({ message: 'Skill title must be at least 3 characters.' });
      return;
    }
    if (typeof category !== 'string' || !category.trim()) {
      res.status(400).json({ message: 'Please select a category.' });
      return;
    }
    if (typeof description !== 'string' || description.trim().length < 8) {
      res.status(400).json({ message: 'Please include a short description of what learners will walk away with.' });
      return;
    }

    const validLevels: SkillLevel[] = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'ALL_LEVELS'];
    const validModes: SessionMode[] = ['ONLINE', 'IN_PERSON', 'BOTH'];

    const newListing: SkillListing = {
      id: `sk-${crypto.randomUUID().slice(0, 8)}`,
      mentorId: user.id,
      mentorName: user.fullName,
      mentorAvatar: user.avatarUrl,
      mentorVerified: user.verified,
      mentorRating: user.stats.rating,
      mentorSessionsCount: user.stats.taughtCount,
      mentorBio: user.bio,
      title: title.trim(),
      category: category.trim(),
      level: validLevels.includes(level) ? level : 'BEGINNER',
      description: description.trim(),
      highlights: [
        description.trim(),
        'Interactive 1-on-1 Q&A at your comfortable pace.',
      ],
      mode: validModes.includes(mode) ? mode : 'ONLINE',
      durationMins: typeof durationMins === 'number' && durationMins >= 15 ? durationMins : 45,
      languages:
        Array.isArray(languages) && languages.length > 0
          ? languages.filter((x): x is string => typeof x === 'string')
          : user.languages,
      accessibilityTags: Array.isArray(accessibilityTags)
        ? accessibilityTags.filter((x): x is string => typeof x === 'string')
        : ['Text-Chat Friendly'],
      availabilityDays: Array.isArray(availabilityDays)
        ? availabilityDays.filter((x): x is string => typeof x === 'string')
        : ['Mon', 'Wed', 'Sat'],
      availabilityTime: Array.isArray(availabilityTime)
        ? availabilityTime.filter((x): x is string => typeof x === 'string')
        : ['Evening'],
      isActive: true,
      createdAt: new Date().toISOString(),
    };

    skillListings.unshift(newListing);
    if (!user.teachSkills.includes(newListing.title)) {
      user.teachSkills.push(newListing.title);
    }

    res.status(201).json(newListing);
  });

  api.patch('/skills/:id', requireAuth, (req: AuthRequest, res: Response) => {
    const listing = skillListings.find((s) => s.id === req.params.id);
    if (!listing) {
      res.status(404).json({ message: 'Skill listing not found.' });
      return;
    }
    if (listing.mentorId !== req.userId) {
      res.status(403).json({ message: 'You can only edit your own skill listings.' });
      return;
    }
    const { title, description, isActive, category, level, mode, durationMins } = req.body ?? {};
    if (typeof title === 'string' && title.trim()) listing.title = title.trim();
    if (typeof description === 'string' && description.trim()) listing.description = description.trim();
    if (typeof isActive === 'boolean') listing.isActive = isActive;
    if (typeof category === 'string' && category.trim()) listing.category = category.trim();
    if (typeof level === 'string') listing.level = level as SkillLevel;
    if (typeof mode === 'string') listing.mode = mode as SessionMode;
    if (typeof durationMins === 'number') listing.durationMins = durationMins;

    res.json(listing);
  });

  api.delete('/skills/:id', requireAuth, (req: AuthRequest, res: Response) => {
    const idx = skillListings.findIndex((s) => s.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ message: 'Skill listing not found.' });
      return;
    }
    if (skillListings[idx].mentorId !== req.userId) {
      res.status(403).json({ message: 'You can only delete your own skill listings.' });
      return;
    }
    skillListings.splice(idx, 1);
    res.json({ deleted: true });
  });

  api.post('/skills/:id/bookmark', requireAuth, (req: AuthRequest, res: Response) => {
    const skill = skillListings.find((s) => s.id === req.params.id);
    if (!skill) {
      res.status(404).json({ message: 'Skill not found.' });
      return;
    }
    let set = bookmarksByUser.get(req.userId!);
    if (!set) {
      set = new Set<string>();
      bookmarksByUser.set(req.userId!, set);
    }
    let bookmarked = false;
    if (set.has(skill.id)) {
      set.delete(skill.id);
      bookmarked = false;
    } else {
      set.add(skill.id);
      bookmarked = true;
    }
    res.json({ bookmarked });
  });

  // --- COMMUNITY REQUESTS ---
  api.get('/requests', optionalAuth, (req: AuthRequest, res: Response) => {
    const blockedSet = getBlockedSet(req.userId);
    const list = communityRequests.filter((r) => !blockedSet.has(r.requesterId));
    res.json(list);
  });

  api.post('/requests', requireAuth, (req: AuthRequest, res: Response) => {
    const user = users.get(req.userId!)!;
    const { wantedSkill, category, offeredSwapSkill, mode, languages, accessibilityNeeds, notes } =
      req.body ?? {};
    if (typeof wantedSkill !== 'string' || wantedSkill.trim().length < 2) {
      res.status(400).json({ message: 'Please enter the skill you want to learn.' });
      return;
    }
    const newReq: CommunityRequest = {
      id: `req-${crypto.randomUUID().slice(0, 8)}`,
      requesterId: user.id,
      requesterName: user.fullName,
      requesterAvatar: user.avatarUrl,
      wantedSkill: wantedSkill.trim(),
      category: typeof category === 'string' && category.trim() ? category.trim() : 'General',
      offeredSwapSkill:
        typeof offeredSwapSkill === 'string' && offeredSwapSkill.trim()
          ? offeredSwapSkill.trim()
          : undefined,
      mode: mode === 'IN_PERSON' || mode === 'BOTH' ? mode : 'ONLINE',
      languages:
        Array.isArray(languages) && languages.length > 0 ? languages : user.languages,
      accessibilityNeeds: Array.isArray(accessibilityNeeds)
        ? accessibilityNeeds
        : user.accessibility.defaultCommPrefs,
      notes: typeof notes === 'string' ? notes.trim() : undefined,
      status: 'OPEN',
      createdAt: new Date().toISOString(),
    };
    communityRequests.unshift(newReq);
    res.status(201).json(newReq);
  });

  api.patch('/requests/:id/status', requireAuth, (req: AuthRequest, res: Response) => {
    const item = communityRequests.find((r) => r.id === req.params.id);
    if (!item) {
      res.status(404).json({ message: 'Community request not found.' });
      return;
    }
    const status = req.body?.status as RequestStatus;
    if (!['OPEN', 'MATCHED', 'CLOSED'].includes(status)) {
      res.status(400).json({ message: 'Invalid request status.' });
      return;
    }
    item.status = status;
    if (status === 'MATCHED') {
      item.offeredByMe = true;
    }
    res.json(item);
  });

  // --- SESSIONS & 1-ON-1 SWAPS ---
  api.post('/sessions', requireAuth, (req: AuthRequest, res: Response) => {
    const learner = users.get(req.userId!)!;
    const { skillListingId, isSwap, offeredSwapTitle, scheduledAt, mode, note } = req.body ?? {};
    const listing = skillListings.find((s) => s.id === skillListingId);
    if (!listing) {
      res.status(404).json({ message: 'Skill listing not found.' });
      return;
    }
    if (typeof scheduledAt !== 'string' || !scheduledAt.trim()) {
      res.status(400).json({ message: 'Please pick a date and time slot.' });
      return;
    }

    const sessionMode: SessionMode =
      mode === 'ONLINE' || mode === 'IN_PERSON' || mode === 'BOTH' ? mode : listing.mode;

    const newSession: SessionItem = {
      id: `sess-${crypto.randomUUID().slice(0, 8)}`,
      skillListingId: listing.id,
      skillTitle: listing.title,
      mentorId: listing.mentorId,
      mentorName: listing.mentorName,
      mentorAvatar: listing.mentorAvatar,
      learnerId: learner.id,
      learnerName: learner.fullName,
      learnerAvatar: learner.avatarUrl,
      isSwap: Boolean(isSwap),
      offeredSwapTitle:
        isSwap && typeof offeredSwapTitle === 'string' && offeredSwapTitle.trim()
          ? offeredSwapTitle.trim()
          : undefined,
      scheduledAt,
      durationMins: listing.durationMins,
      mode: sessionMode,
      accessibilitySummary: `${sessionMode === 'IN_PERSON' ? 'In-Person' : 'Online'} • ${
        listing.accessibilityTags[0] || 'Text-Chat Friendly'
      }`,
      note: typeof note === 'string' && note.trim() ? note.trim() : undefined,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
    };

    sessions.unshift(newSession);

    const userNotifs = notificationsByUser.get(learner.id) ?? [];
    userNotifs.unshift({
      id: `notif-${Date.now()}`,
      type: 'REQUEST',
      title: isSwap
        ? `Swap request sent to ${listing.mentorName}`
        : `Session request sent to ${listing.mentorName}`,
      subtitle: `${listing.title} • Pending mentor reply`,
      read: false,
      createdAt: new Date().toISOString(),
      group: 'Today',
      targetRoute: 'sessionDetail',
      targetId: newSession.id,
    });
    notificationsByUser.set(learner.id, userNotifs);

    res.status(201).json(newSession);
  });

  api.get('/sessions', requireAuth, (req: AuthRequest, res: Response) => {
    const uid = req.userId!;
    const statusQuery = typeof req.query.status === 'string' ? (req.query.status as SessionStatus) : '';
    const mine = sessions.filter((s) => s.mentorId === uid || s.learnerId === uid);
    const filtered = statusQuery ? mine.filter((s) => s.status === statusQuery) : mine;
    res.json(filtered);
  });

  api.get('/sessions/:id', requireAuth, (req: AuthRequest, res: Response) => {
    const item = sessions.find((s) => s.id === req.params.id);
    if (!item) {
      res.status(404).json({ message: 'Session not found.' });
      return;
    }
    if (item.mentorId !== req.userId && item.learnerId !== req.userId) {
      res.status(403).json({ message: 'You do not have access to this session.' });
      return;
    }
    res.json(item);
  });

  api.patch('/sessions/:id/accept', requireAuth, (req: AuthRequest, res: Response) => {
    const item = sessions.find((s) => s.id === req.params.id);
    if (!item) {
      res.status(404).json({ message: 'Session not found.' });
      return;
    }
    if (item.mentorId !== req.userId) {
      res.status(403).json({ message: 'Only the mentor can accept this request.' });
      return;
    }
    item.status = 'ACCEPTED';
    if (item.mode !== 'IN_PERSON') {
      item.meetingLink = `https://meet.jit.si/skillbridge-${item.id}`;
    }
    res.json(item);
  });

  api.patch('/sessions/:id/decline', requireAuth, (req: AuthRequest, res: Response) => {
    const item = sessions.find((s) => s.id === req.params.id);
    if (!item) {
      res.status(404).json({ message: 'Session not found.' });
      return;
    }
    if (item.mentorId !== req.userId) {
      res.status(403).json({ message: 'Only the mentor can decline this request.' });
      return;
    }
    item.status = 'DECLINED';
    res.json(item);
  });

  api.patch('/sessions/:id/reschedule', requireAuth, (req: AuthRequest, res: Response) => {
    const item = sessions.find((s) => s.id === req.params.id);
    if (!item) {
      res.status(404).json({ message: 'Session not found.' });
      return;
    }
    if (item.mentorId !== req.userId && item.learnerId !== req.userId) {
      res.status(403).json({ message: 'Only session participants can reschedule.' });
      return;
    }
    const { scheduledAt, rescheduleNote } = req.body ?? {};
    if (typeof scheduledAt !== 'string' || !scheduledAt.trim()) {
      res.status(400).json({ message: 'A new date and time is required.' });
      return;
    }
    item.scheduledAt = scheduledAt;
    if (typeof rescheduleNote === 'string' && rescheduleNote.trim()) {
      item.rescheduleNote = rescheduleNote.trim();
    }
    res.json(item);
  });

  api.patch('/sessions/:id/complete', requireAuth, (req: AuthRequest, res: Response) => {
    const item = sessions.find((s) => s.id === req.params.id);
    if (!item) {
      res.status(404).json({ message: 'Session not found.' });
      return;
    }
    if (item.mentorId !== req.userId && item.learnerId !== req.userId) {
      res.status(403).json({ message: 'Only session participants can mark complete.' });
      return;
    }
    if (item.status !== 'COMPLETED') {
      item.status = 'COMPLETED';
      const mentor = users.get(item.mentorId);
      const learner = users.get(item.learnerId);
      const todayLabel = new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      if (mentor) {
        mentor.stats.taughtCount += 1;
        mentor.availableCredits += 1;
        const mHist = creditHistoryByUser.get(mentor.id) ?? [];
        mHist.unshift({
          id: `cr-${Date.now()}-m`,
          title: `Taught ${item.skillTitle}`,
          date: todayLabel,
          delta: 1,
        });
        creditHistoryByUser.set(mentor.id, mHist);
      }
      if (learner) {
        learner.stats.learnedCount += 1;
        if (!item.isSwap) {
          learner.availableCredits = Math.max(0, learner.availableCredits - 1);
          const lHist = creditHistoryByUser.get(learner.id) ?? [];
          lHist.unshift({
            id: `cr-${Date.now()}-l`,
            title: `Learned ${item.skillTitle}`,
            date: todayLabel,
            delta: -1,
          });
          creditHistoryByUser.set(learner.id, lHist);
        } else {
          learner.availableCredits += 1;
          const lHist = creditHistoryByUser.get(learner.id) ?? [];
          lHist.unshift({
            id: `cr-${Date.now()}-swap`,
            title: `Completed Swap: ${item.skillTitle}`,
            date: todayLabel,
            delta: 1,
          });
          creditHistoryByUser.set(learner.id, lHist);
        }
      }
    }
    res.json(item);
  });

  api.patch('/sessions/:id/cancel', requireAuth, (req: AuthRequest, res: Response) => {
    const item = sessions.find((s) => s.id === req.params.id);
    if (!item) {
      res.status(404).json({ message: 'Session not found.' });
      return;
    }
    if (item.mentorId !== req.userId && item.learnerId !== req.userId) {
      res.status(403).json({ message: 'Only session participants can cancel.' });
      return;
    }
    item.status = 'CANCELLED';
    res.json(item);
  });

  // --- MESSAGES / CHAT ---
  api.get('/messages/inbox', requireAuth, (req: AuthRequest, res: Response) => {
    const uid = req.userId!;
    const blockedSet = getBlockedSet(uid);
    const convMap = new Map<string, MessageItem[]>();

    for (const msg of messages) {
      if (msg.senderId !== uid && msg.receiverId !== uid) continue;
      const otherId = msg.senderId === uid ? msg.receiverId : msg.senderId;
      if (blockedSet.has(otherId)) continue;
      const arr = convMap.get(otherId) ?? [];
      arr.push(msg);
      convMap.set(otherId, arr);
    }

    const inbox = Array.from(convMap.entries())
      .map(([otherId, thread]) => {
        const sorted = [...thread].sort(
          (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
        );
        const other = users.get(otherId);
        if (!other) return null;
        const relatedSession = sessions.find(
          (s) =>
            (s.mentorId === uid && s.learnerId === otherId) ||
            (s.learnerId === uid && s.mentorId === otherId),
        );
        const unreadCount = thread.filter((m) => m.receiverId === uid && !m.read).length;
        return {
          otherUser: {
            id: other.id,
            fullName: other.fullName,
            avatarUrl: other.avatarUrl,
          },
          session: relatedSession
            ? {
                id: relatedSession.id,
                skillTitle: relatedSession.skillTitle,
                scheduledAt: relatedSession.scheduledAt,
                isSwap: relatedSession.isSwap,
                status: relatedSession.status,
              }
            : undefined,
          lastMessage: sorted[0],
          unreadCount,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort(
        (a, b) =>
          new Date(b.lastMessage.createdAt).getTime() - new Date(a.lastMessage.createdAt).getTime(),
      );

    res.json(inbox);
  });

  api.get('/messages/thread/:otherUserId', requireAuth, (req: AuthRequest, res: Response) => {
    const uid = req.userId!;
    const otherId = req.params.otherUserId;
    const other = users.get(otherId);
    if (!other) {
      res.status(404).json({ message: 'User not found.' });
      return;
    }

    const thread = messages
      .filter(
        (m) =>
          (m.senderId === uid && m.receiverId === otherId) ||
          (m.senderId === otherId && m.receiverId === uid),
      )
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

    for (const msg of thread) {
      if (msg.receiverId === uid && !msg.read) {
        msg.read = true;
      }
    }

    const relatedSession = sessions.find(
      (s) =>
        (s.mentorId === uid && s.learnerId === otherId) ||
        (s.learnerId === uid && s.mentorId === otherId),
    );

    res.json({
      otherUser: {
        id: other.id,
        fullName: other.fullName,
        avatarUrl: other.avatarUrl,
      },
      session: relatedSession,
      messages: thread,
    });
  });

  api.post('/messages', requireAuth, (req: AuthRequest, res: Response) => {
    const uid = req.userId!;
    const { receiverId, sessionId, body } = req.body ?? {};
    if (typeof receiverId !== 'string' || !users.has(receiverId)) {
      res.status(400).json({ message: 'Recipient not found.' });
      return;
    }
    if (typeof body !== 'string' || !body.trim()) {
      res.status(400).json({ message: 'Message cannot be empty.' });
      return;
    }
    if (getBlockedSet(uid).has(receiverId)) {
      res.status(403).json({ message: 'You have blocked this user.' });
      return;
    }

    const msg: MessageItem = {
      id: `msg-${crypto.randomUUID().slice(0, 8)}`,
      senderId: uid,
      receiverId,
      sessionId: typeof sessionId === 'string' ? sessionId : undefined,
      body: body.trim(),
      read: false,
      createdAt: new Date().toISOString(),
    };
    messages.push(msg);
    res.status(201).json(msg);
  });

  // --- REVIEWS ---
  api.post('/reviews', requireAuth, (req: AuthRequest, res: Response) => {
    const reviewer = users.get(req.userId!)!;
    const { sessionId, rating, tags, comment } = req.body ?? {};
    const session = sessions.find((s) => s.id === sessionId);
    if (!session) {
      res.status(404).json({ message: 'Session not found.' });
      return;
    }
    if (typeof rating !== 'number' || rating < 1 || rating > 5) {
      res.status(400).json({ message: 'Rating must be between 1 and 5 stars.' });
      return;
    }
    if (typeof comment !== 'string' || comment.trim().length < 3) {
      res.status(400).json({ message: 'Please write a short feedback comment.' });
      return;
    }

    const mentorId = session.mentorId === reviewer.id ? session.learnerId : session.mentorId;
    const review: Review = {
      id: `rev-${crypto.randomUUID().slice(0, 8)}`,
      sessionId: session.id,
      mentorId,
      reviewerId: reviewer.id,
      reviewerName: reviewer.fullName,
      rating,
      tags: Array.isArray(tags) ? tags.filter((x): x is string => typeof x === 'string') : [],
      comment: comment.trim(),
      createdAt: new Date().toISOString(),
    };
    reviews.unshift(review);
    session.hasReview = true;

    const mentor = users.get(mentorId);
    if (mentor) {
      const mentorRevs = reviews.filter((r) => r.mentorId === mentorId);
      const avg = mentorRevs.reduce((acc, r) => acc + r.rating, 0) / mentorRevs.length;
      mentor.stats.rating = Math.round(avg * 10) / 10;
      mentor.stats.reviewCount = mentorRevs.length;
    }

    res.status(201).json(review);
  });

  api.get('/reviews/mentor/:mentorId', (req: Request, res: Response) => {
    res.json(reviews.filter((r) => r.mentorId === req.params.mentorId));
  });

  // --- NOTIFICATIONS ---
  api.get('/notifications', requireAuth, (req: AuthRequest, res: Response) => {
    const items = notificationsByUser.get(req.userId!) ?? [];
    const unreadCount = items.filter((n) => !n.read).length;
    res.json({ unreadCount, items });
  });

  api.patch('/notifications/read-all', requireAuth, (req: AuthRequest, res: Response) => {
    const items = notificationsByUser.get(req.userId!) ?? [];
    for (const item of items) item.read = true;
    res.json({ unreadCount: 0 });
  });

  api.patch('/notifications/:id/read', requireAuth, (req: AuthRequest, res: Response) => {
    const items = notificationsByUser.get(req.userId!) ?? [];
    const item = items.find((n) => n.id === req.params.id);
    if (item) item.read = true;
    const unreadCount = items.filter((n) => !n.read).length;
    res.json({ unreadCount });
  });

  // --- SAFETY, REPORT & BLOCK ---
  api.post('/safety/report', requireAuth, (req: AuthRequest, res: Response) => {
    const { reportedUserId, reason, alsoBlock } = req.body ?? {};
    if (typeof reason !== 'string' || !reason.trim()) {
      res.status(400).json({ message: 'Please select a reason for your report.' });
      return;
    }
    let blocked = false;
    if (alsoBlock && typeof reportedUserId === 'string' && users.has(reportedUserId)) {
      const target = users.get(reportedUserId)!;
      const list = blockedUsersByUser.get(req.userId!) ?? [];
      if (!list.some((b) => b.id === target.id)) {
        list.push({
          id: target.id,
          fullName: target.fullName,
          avatarUrl: target.avatarUrl,
          blockedAt: new Date().toISOString(),
        });
        blockedUsersByUser.set(req.userId!, list);
      }
      blocked = true;
    }
    res.status(201).json({ submitted: true, blocked });
  });

  api.get('/safety/blocks', requireAuth, (req: AuthRequest, res: Response) => {
    res.json(blockedUsersByUser.get(req.userId!) ?? []);
  });

  api.post('/safety/blocks/:targetUserId', requireAuth, (req: AuthRequest, res: Response) => {
    const target = users.get(req.params.targetUserId);
    if (!target) {
      res.status(404).json({ message: 'User not found.' });
      return;
    }
    const list = blockedUsersByUser.get(req.userId!) ?? [];
    if (!list.some((b) => b.id === target.id)) {
      list.push({
        id: target.id,
        fullName: target.fullName,
        avatarUrl: target.avatarUrl,
        blockedAt: new Date().toISOString(),
      });
      blockedUsersByUser.set(req.userId!, list);
    }
    res.json({ blocked: true });
  });

  api.delete('/safety/blocks/:targetUserId', requireAuth, (req: AuthRequest, res: Response) => {
    const list = blockedUsersByUser.get(req.userId!) ?? [];
    const next = list.filter((b) => b.id !== req.params.targetUserId);
    blockedUsersByUser.set(req.userId!, next);
    res.json({ blocked: false });
  });

  app.use('/api', api);

  // Serve Vite dev middleware or built dist
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Not built');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SkillBridge server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start SkillBridge server:', err);
  process.exit(1);
});
