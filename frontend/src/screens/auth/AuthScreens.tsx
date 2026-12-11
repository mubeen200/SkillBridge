import React, { useEffect, useRef, useState } from 'react';
import {
  Accessibility,
  ArrowLeft,
  ArrowRight,
  Captions,
  Check,
  CheckCircle2,
  Circle,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  MapPin,
  Plus,
  Repeat2,
  Sparkles,
  User as UserIcon,
  X,
} from 'lucide-react';
import { authApi, skillsApi, usersApi } from '../../api/endpoints';
import { ApiError } from '../../api/client';
import { AppButton, AppText, NavTextButton, SkillBridgeLogo, TopBar } from '../../components/Primitives';
import { useAccessibility } from '../../context/AccessibilityContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import {
  ACCESSIBILITY_OPTIONS as COMM_PREFS,
  LANGUAGES,
} from '../../constants/catalog';
import type { SkillListing } from '../../types/api';
import { validatePassword } from '../../utils/logic';

/* -------------------------------------------------------------------------- */
/* Screen 0: Splash / Loading                                                 */
/* -------------------------------------------------------------------------- */
export function SplashScreen({ onFinished }: { onFinished: () => void }) {
  const { theme, scaled, settings } = useAccessibility();
  const onFinishedRef = useRef(onFinished);
  onFinishedRef.current = onFinished;

  useEffect(() => {
    const timer = window.setTimeout(
      () => onFinishedRef.current(),
      settings.reduceMotion ? 250 : 650,
    );
    return () => window.clearTimeout(timer);
  }, [settings.reduceMotion]);

  return (
    <main
      className="min-h-screen flex flex-col items-center justify-center px-6 py-12 text-center"
      style={{ backgroundColor: theme.bgCanvas }}
    >
      <div className="flex flex-col items-center gap-5 max-w-sm w-full">
        {/* Dynamic Animated Brand Emblem */}
        <div className="relative flex items-center justify-center">
          {!settings.reduceMotion && !settings.highContrast && (
            <span
              className="sb-splash-ring absolute w-28 h-28 rounded-3xl pointer-events-none"
              style={{
                border: `2px solid ${theme.brandPrimary}`,
                opacity: 0.25,
              }}
            />
          )}
          <div
            className="relative w-24 h-24 rounded-3xl flex items-center justify-center"
            style={{
              backgroundColor: theme.bgSurface,
              border: `${theme.borderWidth}px solid ${theme.borderHairline}`,
              boxShadow: settings.highContrast ? 'none' : 'var(--sb-shadow-float)',
            }}
          >
            <SkillBridgeLogo size={68} animated />
          </div>
        </div>

        {/* Staggered Wordmark & Tagline */}
        <div className={`flex flex-col items-center gap-1.5 ${settings.reduceMotion ? '' : 'sb-splash-fade'}`}>
          <h1
            className="font-wordmark font-bold tracking-tight"
            style={{ fontSize: `${scaled(34)}px`, color: theme.inkPrimary }}
          >
            Skill<span style={{ color: theme.brandPrimary }}>Bridge</span>
          </h1>
          <AppText variant="body" muted>
            Learn together. Share what you know.
          </AppText>
        </div>

        {/* Smooth Progress Track */}
        <div className="mt-3 w-48 flex flex-col items-center gap-2.5" role="status" aria-live="polite">
          <div
            className="w-full h-1.5 rounded-full overflow-hidden"
            style={{ backgroundColor: theme.bgSubtle }}
          >
            <div
              className={`h-full rounded-full ${settings.reduceMotion ? 'w-2/3' : 'w-full sb-splash-bar'}`}
              style={{ backgroundColor: theme.brandPrimary }}
            />
          </div>
          <AppText variant="caption" muted>
            Preparing your community space…
          </AppText>
        </div>
      </div>
    </main>
  );
}

/* -------------------------------------------------------------------------- */
/* Value-First Welcome Showcase (3 Interactive Slides + Guest Browse)         */
/* -------------------------------------------------------------------------- */
const WELCOME_SLIDES = [
  {
    eyebrow: 'Peer-to-Peer Learning',
    title: 'Trade skills, not tuition fees.',
    body: 'Teach Python, guitar, or calligraphy for 45 minutes — and learn Figma, photography, or languages from welcoming neighbors.',
    badge: 'Mutual 1-on-1 Swap',
    previewTitle: 'Python Basics ↔ Figma UI',
    previewMeta: 'Amina & Mubeen · 45 min · Online',
    icon: Repeat2,
    cover:
      'https://images.unsplash.com/photo-1586717791821-3f44a563fa4c?auto=format&fit=crop&w=900&q=80',
  },
  {
    eyebrow: 'Inclusive by Design',
    title: 'Built for every kind of learner.',
    body: 'Filter mentors by Live Captions, Text-Chat Friendly sessions, Urdu/English/Arabic languages, and a High Contrast mode.',
    badge: 'Accessible Community',
    previewTitle: 'Captioned · Multilingual · 1.4x Text',
    previewMeta: 'High Contrast & Dark Mode built in',
    icon: Captions,
    cover:
      'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=900&q=80',
  },
  {
    eyebrow: 'Real Connections',
    title: 'Start browsing before signing up.',
    body: 'Explore verified mentors, read honest learner reviews, and earn Skill Credits every time you share your craft.',
    badge: 'Verified Community Mentors',
    previewTitle: 'Earn 1 Credit · Spend 1 Credit',
    previewMeta: 'Zero fees, verified reviews & safe meetups',
    icon: Sparkles,
    cover:
      'https://images.unsplash.com/photo-1452860606245-08befc0ff44b?auto=format&fit=crop&w=900&q=80',
  },
];

export function WelcomeShowcaseScreen({
  onExploreAsGuest,
  onSignIn,
  onCreateAccount,
  onOpenAccessibility,
}: {
  onExploreAsGuest: () => void;
  onSignIn: () => void;
  onCreateAccount: () => void;
  onOpenAccessibility: () => void;
}) {
  const { theme, scaled, settings } = useAccessibility();
  const [slideIdx, setSlideIdx] = useState(0);
  const pagerRef = useRef<HTMLDivElement>(null);

  // Track the visible page from the native scroll-snap position.
  const handleScroll = () => {
    const el = pagerRef.current;
    if (!el || el.clientWidth === 0) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    if (idx !== slideIdx) setSlideIdx(Math.max(0, Math.min(WELCOME_SLIDES.length - 1, idx)));
  };

  const goTo = (idx: number) => {
    const el = pagerRef.current;
    if (!el) return;
    el.scrollTo({ left: idx * el.clientWidth, behavior: settings.reduceMotion ? 'auto' : 'smooth' });
  };

  const linkStyle: React.CSSProperties = {
    color: settings.highContrast ? '#0B4642' : theme.brandPrimary,
    fontSize: `${Math.min(scaled(17), 21)}px`,
    fontWeight: settings.highContrast ? 600 : 400,
  };

  return (
    <main
      className="min-h-[100dvh] flex flex-col pt-safe pb-safe"
      style={{ backgroundColor: theme.bgCanvas }}
    >
      {/* Brand + display settings */}
      <div className="w-full max-w-md mx-auto px-4 pt-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <SkillBridgeLogo size={30} />
          <span
            className="font-wordmark font-bold tracking-tight"
            style={{ fontSize: `${Math.min(scaled(19), 24)}px`, color: theme.inkPrimary }}
          >
            Skill<span style={{ color: theme.brandPrimary }}>Bridge</span>
          </span>
        </div>
        <button
          type="button"
          onClick={onOpenAccessibility}
          aria-label="Display and text size"
          className="sb-pressable min-h-[44px] px-2 flex items-center justify-center gap-1.5 rounded-full cursor-pointer font-medium"
          style={{ color: settings.highContrast ? '#0B4642' : theme.brandPrimary, fontSize: `${Math.min(scaled(17), 21)}px` }}
        >
          <Accessibility size={20} aria-hidden="true" />
          <span>Display</span>
        </button>
      </div>

      {/* Swipeable pager (native scroll-snap) */}
      <div className="flex-1 flex flex-col justify-center w-full max-w-md mx-auto">
        <div
          ref={pagerRef}
          onScroll={handleScroll}
          className="no-scrollbar flex overflow-x-auto snap-x snap-mandatory"
          style={{ scrollBehavior: 'auto', overscrollBehaviorX: 'contain' }}
          aria-roledescription="carousel"
          aria-label="Welcome highlights"
        >
          {WELCOME_SLIDES.map((s, idx) => {
            const Icon = s.icon;
            const isSwap = idx === 0;
            return (
              <section
                key={s.eyebrow}
                className="snap-center shrink-0 w-full px-4 py-3"
                aria-roledescription="slide"
                aria-label={`${idx + 1} of ${WELCOME_SLIDES.length}`}
                aria-hidden={idx !== slideIdx}
              >
                <div className="flex flex-col gap-5">
                  {!settings.highContrast && (
                    <div
                      className="relative w-full overflow-hidden rounded-3xl"
                      // The art fills the screen height instead of floating between empty bands
                      style={{ backgroundColor: theme.bgSubtle, height: 'min(48dvh, 420px)' }}
                    >
                      <img
                        src={s.cover}
                        alt=""
                        referrerPolicy="no-referrer"
                        draggable={false}
                        className="w-full h-full object-cover select-none"
                      />
                      <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                          background:
                            'linear-gradient(180deg, rgba(10,12,12,0) 35%, rgba(10,12,12,0.66) 100%)',
                        }}
                      />
                      <div className="absolute bottom-3.5 left-3.5 right-3.5 flex flex-col gap-1.5 text-white">
                        <span
                          className={`self-start inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold ${isSwap ? '' : 'sb-photo-chip'}`}
                          style={isSwap ? { backgroundColor: '#C8402F', color: '#FFFFFF' } : undefined}
                        >
                          <Icon size={12} aria-hidden="true" />
                          {s.badge}
                        </span>
                        <div className="font-semibold text-lg leading-tight">{s.previewTitle}</div>
                        <div className="text-xs opacity-90">{s.previewMeta}</div>
                      </div>
                    </div>
                  )}
                  <div className="flex flex-col gap-2 px-1">
                    <AppText variant="screenTitle" as="h1">
                      {s.title}
                    </AppText>
                    <AppText variant="body" muted>
                      {s.body}
                    </AppText>
                  </div>
                </div>
              </section>
            );
          })}
        </div>

        {/* Page dots */}
        <div className="flex items-center justify-center gap-0.5 mt-2">
          {WELCOME_SLIDES.map((s, idx) => {
            const active = idx === slideIdx;
            return (
              <button
                key={s.eyebrow}
                type="button"
                aria-label={`Go to ${idx + 1} of ${WELCOME_SLIDES.length}: ${s.eyebrow}`}
                aria-current={active ? 'true' : undefined}
                onClick={() => goTo(idx)}
                className="min-h-[44px] min-w-[24px] flex items-center justify-center cursor-pointer"
              >
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full transition-opacity"
                  style={{
                    backgroundColor: settings.highContrast ? '#000000' : theme.inkPrimary,
                    opacity: active ? 1 : settings.highContrast ? 0.55 : 0.25,
                  }}
                />
              </button>
            );
          })}
        </div>
      </div>

      {/* One primary action; the rest are quiet links */}
      <div className="w-full max-w-md mx-auto px-4 pb-4 flex flex-col gap-1.5">
        <AppButton fullWidth size="lg" onClick={onCreateAccount}>
          Get started
        </AppButton>
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onExploreAsGuest}
            className="sb-pressable min-h-[44px] px-1 cursor-pointer rounded-lg"
            style={linkStyle}
          >
            Browse as guest
          </button>
          <button
            type="button"
            onClick={onSignIn}
            className="sb-pressable min-h-[44px] px-1 cursor-pointer rounded-lg"
            style={linkStyle}
          >
            Sign in
          </button>
        </div>
      </div>
    </main>
  );
}

/* -------------------------------------------------------------------------- */
/* Screen 1: Welcome & Sign In                                                */
/* -------------------------------------------------------------------------- */
export function SignInScreen({
  onBack,
  onSuccess,
  onGoSignUp,
  onGoForgot,
  onOpenAccessibility,
}: {
  onBack?: () => void;
  onSuccess: () => void;
  onGoSignUp: () => void;
  onGoForgot: () => void;
  onOpenAccessibility: () => void;
}) {
  const { login } = useAuth();
  const { theme, scaled, settings } = useAccessibility();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Please enter your email and password.');
      return;
    }
    setLoading(true);
    try {
      await login(email.trim(), password);
      onSuccess();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to sign in right now.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = () => {
    setEmail('mubeen@skillbridge.app');
    setPassword('SkillBridge123');
    setError(null);
  };

  return (
    <main
      className="min-h-screen flex flex-col justify-between px-4 sm:px-6 py-6"
      style={{ backgroundColor: theme.bgCanvas }}
    >
      <div className="w-full max-w-md mx-auto flex items-center justify-between gap-2">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            aria-label="Go back"
            className={`sb-pressable inline-flex items-center gap-1.5 min-h-[42px] px-3.5 rounded-full font-semibold cursor-pointer ${
              settings.highContrast ? '' : 'sb-glass-pill'
            }`}
            style={{
              backgroundColor: settings.highContrast ? '#FFFFFF' : undefined,
              color: theme.inkPrimary,
              border: settings.highContrast ? '2px solid #000000' : undefined,
              fontSize: `${scaled(13)}px`,
            }}
          >
            <ArrowLeft size={18} strokeWidth={2.2} aria-hidden="true" />
            <span>Back</span>
          </button>
        ) : (
          <div />
        )}
        <button
          type="button"
          onClick={onOpenAccessibility}
          className={`sb-pressable inline-flex items-center gap-2 min-h-[42px] px-3.5 rounded-full font-semibold cursor-pointer ${
            settings.highContrast ? '' : 'sb-glass-pill'
          }`}
          style={{
            backgroundColor: settings.highContrast ? '#FFFFFF' : undefined,
            color: theme.inkPrimary,
            border: settings.highContrast ? '2px solid #000000' : undefined,
            fontSize: `${scaled(13)}px`,
          }}
        >
          <Accessibility size={17} aria-hidden="true" />
          <span>Display &amp; Text Size</span>
        </button>
      </div>

      <div className="w-full max-w-md mx-auto my-6">
        <div className="flex flex-col items-center text-center gap-3 mb-7">
          <div
            className="w-18 h-18 rounded-3xl flex items-center justify-center"
            style={{
              backgroundColor: theme.bgSurface,
              border: `${theme.borderWidth}px solid ${theme.borderHairline}`,
              boxShadow: 'var(--sb-shadow-float)',
            }}
          >
            <SkillBridgeLogo size={48} />
          </div>
          <AppText variant="screenTitle" as="h1">
            Welcome to SkillBridge
          </AppText>
          <AppText variant="body" muted className="max-w-xs">
            Swap practical skills and learn with welcoming community mentors — no fees, just shared craft.
          </AppText>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-4"
          noValidate
        >
          {error && (
            <div
              role="alert"
              className="px-4 py-3 rounded-lg font-medium"
              style={{
                backgroundColor: theme.statusDangerBg,
                color: theme.statusDanger,
                border: `${theme.borderWidth}px solid ${theme.statusDanger}`,
                fontSize: `${scaled(13)}px`,
              }}
            >
              {error}
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="signin-email"
              className="font-semibold"
              style={{ fontSize: `${scaled(14)}px`, color: theme.inkPrimary }}
            >
              Email address
            </label>
            <div className="relative">
              <Mail
                size={18}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                style={{ color: theme.inkSecondary }}
                aria-hidden="true"
              />
              <input
                id="signin-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="sb-input w-full pl-11 pr-4"
                style={{ fontSize: `${scaled(15)}px` }}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="signin-password"
                className="font-semibold"
                style={{ fontSize: `${scaled(14)}px`, color: theme.inkPrimary }}
              >
                Password
              </label>
              <button
                type="button"
                onClick={onGoForgot}
                className="min-h-[40px] px-1 font-semibold underline underline-offset-4 cursor-pointer"
                style={{ color: theme.brandPrimary, fontSize: `${scaled(13)}px` }}
              >
                Forgot password?
              </button>
            </div>
            <div className="relative">
              <Lock
                size={18}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                style={{ color: theme.inkSecondary }}
                aria-hidden="true"
              />
              <input
                id="signin-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="sb-input w-full pl-11 pr-12"
                style={{ fontSize: `${scaled(15)}px` }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-md cursor-pointer"
                style={{ color: theme.inkSecondary }}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          </div>

          <AppButton type="submit" fullWidth size="lg" disabled={loading}>
            <span>{loading ? 'Signing in…' : 'Sign In'}</span>
            {!loading && <ArrowRight size={18} aria-hidden="true" />}
          </AppButton>

          {import.meta.env.DEV && (
          <div
            className="pt-3 mt-1 flex flex-col gap-2"
            style={{ borderTop: `${theme.borderWidth}px solid ${theme.borderHairline}` }}
          >
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span style={{ fontSize: `${scaled(12)}px`, color: theme.inkSecondary }}>
                Demo account: <strong style={{ color: theme.inkPrimary }}>mubeen@skillbridge.app</strong> /{' '}
                <strong style={{ color: theme.inkPrimary }}>SkillBridge123</strong>
              </span>
              <button
                type="button"
                onClick={fillDemo}
                className="min-h-[36px] px-2.5 rounded-md font-semibold cursor-pointer"
                style={{
                  backgroundColor: theme.brandPrimarySoft,
                  color: theme.brandPrimary,
                  fontSize: `${scaled(12)}px`,
                }}
              >
                Use demo account
              </button>
            </div>
          </div>
          )}
        </form>

        <div className="mt-5 text-center">
          <AppText variant="body" muted>
            New to SkillBridge?{' '}
            <button
              type="button"
              onClick={onGoSignUp}
              className="font-semibold underline underline-offset-4 min-h-[44px] px-1 cursor-pointer"
              style={{ color: theme.brandPrimary }}
            >
              Create Account
            </button>
          </AppText>
        </div>
      </div>

      <footer className="text-center pb-2">
        <AppText variant="caption" muted>
          Inclusive community learning · Built for clarity &amp; accessibility
        </AppText>
      </footer>
    </main>
  );
}

/* -------------------------------------------------------------------------- */
/* Screen 6: Create Account (Sign Up)                                         */
/* -------------------------------------------------------------------------- */
export function SignUpScreen({
  onBack,
  onSuccess,
}: {
  onBack: () => void;
  onSuccess: () => void;
}) {
  const { register } = useAuth();
  const { theme, scaled } = useAccessibility();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [city, setCity] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [agreedSafety, setAgreedSafety] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const pwCheck = validatePassword(password);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!fullName.trim()) {
      setError('Please enter your full name.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!pwCheck.isValid) {
      setError('Please make sure your password meets both checklist rules.');
      return;
    }
    if (!agreedSafety) {
      setError('Please agree to the SkillBridge Community Safety Guidelines.');
      return;
    }

    setLoading(true);
    try {
      await register({
        fullName: fullName.trim(),
        email: email.trim(),
        password,
        city: city.trim() || 'Community Member',
      });
      onSuccess();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to create your account.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: theme.bgCanvas }}>
      <TopBar title="Create Account" onBack={onBack} />
      <main className="flex-1 w-full max-w-md mx-auto px-4 sm:px-6 py-6">
        <div className="mb-5">
          <AppText variant="screenTitle" as="h2">
            Join the community
          </AppText>
          <AppText variant="body" muted className="mt-1">
            Share skills you enjoy and learn something new at your own pace.
          </AppText>
        </div>

        <form onSubmit={handleSubmit} className="sb-card p-5 flex flex-col gap-4" noValidate>
          {error && (
            <div
              role="alert"
              className="px-4 py-3 rounded-lg font-medium"
              style={{
                backgroundColor: theme.statusDangerBg,
                color: theme.statusDanger,
                border: `${theme.borderWidth}px solid ${theme.statusDanger}`,
                fontSize: `${scaled(13)}px`,
              }}
            >
              {error}
            </div>
          )}

          <div className="flex flex-col gap-1.5">
            <label htmlFor="signup-name" className="font-semibold" style={{ fontSize: `${scaled(14)}px` }}>
              Full Name
            </label>
            <div className="relative">
              <UserIcon
                size={18}
                className="absolute left-3.5 top-1/2 -translate-y-1/2"
                style={{ color: theme.inkSecondary }}
                aria-hidden="true"
              />
              <input
                id="signup-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Nadia Mansoor"
                className="sb-input w-full pl-11 pr-4"
                style={{ fontSize: `${scaled(15)}px` }}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="signup-email" className="font-semibold" style={{ fontSize: `${scaled(14)}px` }}>
              Email Address
            </label>
            <div className="relative">
              <Mail
                size={18}
                className="absolute left-3.5 top-1/2 -translate-y-1/2"
                style={{ color: theme.inkSecondary }}
                aria-hidden="true"
              />
              <input
                id="signup-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nadia@example.com"
                className="sb-input w-full pl-11 pr-4"
                style={{ fontSize: `${scaled(15)}px` }}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="signup-city" className="font-semibold" style={{ fontSize: `${scaled(14)}px` }}>
              City or Neighborhood (Optional)
            </label>
            <div className="relative">
              <MapPin
                size={18}
                className="absolute left-3.5 top-1/2 -translate-y-1/2"
                style={{ color: theme.inkSecondary }}
                aria-hidden="true"
              />
              <input
                id="signup-city"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Lahore or Remote"
                className="sb-input w-full pl-11 pr-4"
                style={{ fontSize: `${scaled(15)}px` }}
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="signup-password" className="font-semibold" style={{ fontSize: `${scaled(14)}px` }}>
              Password
            </label>
            <div className="relative">
              <Lock
                size={18}
                className="absolute left-3.5 top-1/2 -translate-y-1/2"
                style={{ color: theme.inkSecondary }}
                aria-hidden="true"
              />
              <input
                id="signup-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a strong password"
                className="sb-input w-full pl-11 pr-12"
                style={{ fontSize: `${scaled(15)}px` }}
              />
              <button
                type="button"
                onClick={() => setShowPassword((p) => !p)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer"
                style={{ color: theme.inkSecondary }}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>

            <div className="mt-1 flex flex-col gap-1.5" aria-live="polite">
              <div className="flex items-center gap-2" style={{ fontSize: `${scaled(13)}px` }}>
                {pwCheck.hasMinLength ? (
                  <CheckCircle2
                    size={16}
                    style={{ color: theme.statusSuccess }}
                    aria-hidden="true"
                  />
                ) : (
                  <Circle
                    size={16}
                    style={{ color: theme.inkSecondary }}
                    aria-hidden="true"
                  />
                )}
                <span style={{ color: pwCheck.hasMinLength ? theme.inkPrimary : theme.inkSecondary }}>
                  At least 8 characters
                </span>
              </div>
              <div className="flex items-center gap-2" style={{ fontSize: `${scaled(13)}px` }}>
                {pwCheck.hasNumber ? (
                  <CheckCircle2
                    size={16}
                    style={{ color: theme.statusSuccess }}
                    aria-hidden="true"
                  />
                ) : (
                  <Circle
                    size={16}
                    style={{ color: theme.inkSecondary }}
                    aria-hidden="true"
                  />
                )}
                <span style={{ color: pwCheck.hasNumber ? theme.inkPrimary : theme.inkSecondary }}>
                  Includes at least 1 number
                </span>
              </div>
            </div>
          </div>

          <label className="flex items-start gap-3 py-2 cursor-pointer min-h-[48px]">
            <input
              type="checkbox"
              checked={agreedSafety}
              onChange={(e) => setAgreedSafety(e.target.checked)}
              className="mt-1 w-5 h-5 shrink-0"
              style={{ accentColor: theme.brandPrimary }}
            />
            <span style={{ fontSize: `${scaled(13)}px`, color: theme.inkSecondary }}>
              I agree to the{' '}
              <strong style={{ color: theme.inkPrimary }}>Community Safety Guidelines</strong> — respectful
              communication, honest skill sharing, and inclusive spaces for all learners.
            </span>
          </label>

          <AppButton type="submit" fullWidth size="lg" disabled={loading}>
            <span>{loading ? 'Creating Account…' : 'Create Account'}</span>
            {!loading && <ArrowRight size={18} aria-hidden="true" />}
          </AppButton>
        </form>
      </main>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Screen 26: Forgot & Reset Password                                         */
/* -------------------------------------------------------------------------- */
export function ForgotPasswordScreen({ onBack }: { onBack: () => void }) {
  const { theme, scaled } = useAccessibility();
  const [step, setStep] = useState<'request' | 'reset' | 'done'>('request');
  const [email, setEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const pwCheck = validatePassword(newPassword);

  const handleRequestLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !email.includes('@')) {
      setError('Enter the email address connected to your account.');
      return;
    }
    setLoading(true);
    try {
      const res = await authApi.forgotPassword({ email: email.trim() });
      setInfoMsg(res.message);
      if (res.devResetToken) {
        setResetToken(res.devResetToken);
      }
      setStep('reset');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to send reset link.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!resetToken.trim()) {
      setError('Enter the reset code sent to your email.');
      return;
    }
    if (!pwCheck.isValid) {
      setError('New password must be at least 8 characters and include a number.');
      return;
    }
    setLoading(true);
    try {
      await authApi.resetPassword({ token: resetToken.trim(), newPassword });
      setStep('done');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not reset password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: theme.bgCanvas }}>
      <TopBar title="Reset Password" onBack={onBack} />
      <main className="flex-1 w-full max-w-md mx-auto px-4 sm:px-6 py-8">
        {step === 'request' && (
          <form onSubmit={handleRequestLink} className="sb-card p-6 flex flex-col gap-4">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center" style={{ backgroundColor: theme.brandPrimarySoft }}>
              <KeyRound size={24} style={{ color: theme.brandPrimary }} aria-hidden="true" />
            </div>
            <AppText variant="screenTitle" as="h2">
              Forgot your password?
            </AppText>
            <AppText variant="body" muted>
              Enter your email address and we will issue a one-time reset code so you can choose a new password.
            </AppText>
            {error && (
              <div
                role="alert"
                className="px-4 py-3 rounded-lg"
                style={{
                  backgroundColor: theme.statusDangerBg,
                  color: theme.statusDanger,
                  border: `${theme.borderWidth}px solid ${theme.statusDanger}`,
                  fontSize: `${scaled(13)}px`,
                }}
              >
                {error}
              </div>
            )}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="forgot-email" className="font-semibold" style={{ fontSize: `${scaled(14)}px` }}>
                Email Address
              </label>
              <input
                id="forgot-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="sb-input w-full px-4"
                style={{ fontSize: `${scaled(15)}px` }}
              />
            </div>
            <AppButton type="submit" fullWidth size="lg" disabled={loading}>
              {loading ? 'Sending Reset Code…' : 'Send Reset Code'}
            </AppButton>
          </form>
        )}

        {step === 'reset' && (
          <form onSubmit={handleReset} className="sb-card p-6 flex flex-col gap-4">
            <AppText variant="screenTitle" as="h2">
              Choose a new password
            </AppText>
            {infoMsg && (
              <div
                role="status"
                className="px-4 py-3 rounded-lg"
                style={{
                  backgroundColor: theme.statusSuccessBg,
                  color: theme.statusSuccess,
                  border: `${theme.borderWidth}px solid ${theme.statusSuccess}`,
                  fontSize: `${scaled(13)}px`,
                }}
              >
                {infoMsg}
              </div>
            )}
            {error && (
              <div
                role="alert"
                className="px-4 py-3 rounded-lg"
                style={{
                  backgroundColor: theme.statusDangerBg,
                  color: theme.statusDanger,
                  border: `${theme.borderWidth}px solid ${theme.statusDanger}`,
                  fontSize: `${scaled(13)}px`,
                }}
              >
                {error}
              </div>
            )}
            <div className="flex flex-col gap-1.5">
              <label htmlFor="reset-token" className="font-semibold" style={{ fontSize: `${scaled(14)}px` }}>
                Reset Code
              </label>
              <input
                id="reset-token"
                type="text"
                value={resetToken}
                onChange={(e) => setResetToken(e.target.value)}
                placeholder="Paste reset code"
                className="sb-input w-full px-4"
                style={{ fontSize: `${scaled(15)}px` }}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="reset-new-pw" className="font-semibold" style={{ fontSize: `${scaled(14)}px` }}>
                New Password
              </label>
              <input
                id="reset-new-pw"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="At least 8 characters with 1 number"
                className="sb-input w-full px-4"
                style={{ fontSize: `${scaled(15)}px` }}
              />
            </div>
            <AppButton type="submit" fullWidth size="lg" disabled={loading}>
              {loading ? 'Updating Password…' : 'Update Password'}
            </AppButton>
          </form>
        )}

        {step === 'done' && (
          <div className="sb-card p-6 flex flex-col items-center text-center gap-4">
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center"
              style={{ backgroundColor: theme.statusSuccessBg }}
            >
              <Check size={32} style={{ color: theme.statusSuccess }} aria-hidden="true" />
            </div>
            <AppText variant="screenTitle" as="h2">
              Password updated
            </AppText>
            <AppText variant="body" muted>
              Your password has been securely updated. You can now sign in with your new credentials.
            </AppText>
            <AppButton fullWidth size="lg" onClick={onBack}>
              Back to Sign In
            </AppButton>
          </div>
        )}
      </main>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Screens 2 & 7: Guided Onboarding (Step 1 of 2 & Step 2 of 2)               */
/* -------------------------------------------------------------------------- */
const SUGGESTED_TEACH = [
  'Figma UI',
  'Python Basics',
  'Guitar',
  'Conversational Urdu',
  'Resume Review',
  'Home Baking',
  'Excel Spreadsheets',
  'Public Speaking',
];

const SUGGESTED_LEARN = [
  'Conversational Arabic',
  'Watercolor Painting',
  'Accessible Design',
  'Sourdough Baking',
  'Spanish Conversation',
  'React Native',
];

export function OnboardingScreen({
  step,
  onStepChange,
  onComplete,
}: {
  step: 1 | 2;
  onStepChange: (next: 1 | 2) => void;
  onComplete: () => void;
}) {
  const { user, updateUserLocal } = useAuth();
  const { settings, updateSettings, theme, scaled } = useAccessibility();
  const { showToast } = useToast();

  const [teachSkills, setTeachSkills] = useState<string[]>(
    user?.teachSkills?.length ? user.teachSkills : ['Figma UI', 'Python Basics'],
  );
  const [customTeach, setCustomTeach] = useState('');
  const [languages, setLanguages] = useState<string[]>(
    user?.languages?.length ? user.languages : ['English'],
  );

  const [learnSkills, setLearnSkills] = useState<string[]>(
    user?.learnSkills?.length ? user.learnSkills : ['Conversational Arabic'],
  );
  const [customLearn, setCustomLearn] = useState('');
  const [commPrefs, setCommPrefs] = useState<string[]>(
    settings.defaultCommPrefs.length ? settings.defaultCommPrefs : ['Captioned Video', 'Text-Chat Friendly'],
  );
  const [saving, setSaving] = useState(false);
  const [allListings, setAllListings] = useState<SkillListing[]>([]);

  useEffect(() => {
    skillsApi
      .list()
      .then((rows) => setAllListings(rows))
      .catch(() => undefined);
  }, []);

  const liveMatchCount = React.useMemo(() => {
    if (allListings.length === 0) return 0;
    const matched = allListings.filter((listing) => {
      const langHit = listing.languages.some((l) =>
        languages.some((ul) => ul.toLowerCase() === l.toLowerCase()),
      );
      const learnHit = learnSkills.some(
        (g) =>
          listing.title.toLowerCase().includes(g.toLowerCase()) ||
          listing.category.toLowerCase().includes(g.toLowerCase()),
      );
      const swapHit = (listing.mentorLearnSkills ?? []).some((w) =>
        teachSkills.some((t) => w.toLowerCase().includes(t.toLowerCase()) || t.toLowerCase().includes(w.toLowerCase())),
      );
      return langHit || learnHit || swapHit;
    });
    return matched.length;
  }, [allListings, languages, learnSkills, teachSkills]);

  const toggleItem = (list: string[], value: string, setter: (v: string[]) => void) => {
    setter(list.includes(value) ? list.filter((i) => i !== value) : [...list, value]);
  };

  const addCustomSkill = (value: string, list: string[], setter: (v: string[]) => void, clear: () => void) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    if (!list.includes(trimmed)) setter([...list, trimmed]);
    clear();
  };

  const handleFinish = async () => {
    setSaving(true);
    try {
      const res = await usersApi.updateMe({
        teachSkills,
        learnSkills,
        languages: languages.length ? languages : ['English'],
        onboardingCompleted: true,
      });
      updateUserLocal(res.user);
      await updateSettings({ defaultCommPrefs: commPrefs });
      showToast('Profile preferences saved!', 'success');
      onComplete();
    } catch (err) {
      showToast(
        err instanceof ApiError ? err.message : 'Unable to save setup preferences. Please retry.',
        'error',
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: theme.bgCanvas }}>
      <TopBar
        title={`Welcome Setup (${step} of 2)`}
        onBack={step === 2 ? () => onStepChange(1) : undefined}
        rightAction={
          <NavTextButton onClick={onComplete}>Skip</NavTextButton>
        }
      />

      <main className="flex-1 w-full max-w-xl mx-auto px-4 sm:px-6 py-6 flex flex-col gap-6">
        <div className="w-full h-2 rounded-full overflow-hidden" style={{ backgroundColor: theme.borderHairline }}>
          <div
            className="h-full transition-all"
            style={{
              width: step === 1 ? '50%' : '100%',
              backgroundColor: theme.brandPrimary,
            }}
          />
        </div>

        {/* Live Dynamic Mentor Match Counter */}
        {liveMatchCount > 0 && (
          <div
            role="status"
            aria-live="polite"
            className="px-4 py-2.5 rounded-2xl flex items-center gap-2.5 font-semibold"
            style={{
              backgroundColor: theme.brandPrimarySoft,
              color: theme.brandPrimary,
              border: `${theme.borderWidth}px solid ${settings.highContrast ? theme.borderHairline : 'rgba(10, 108, 103, 0.22)'}`,
              fontSize: `${scaled(13)}px`,
            }}
          >
            <Sparkles size={16} className="shrink-0" aria-hidden="true" />
            <span>
              {liveMatchCount} live {liveMatchCount === 1 ? 'skill listing matches' : 'skill listings match'} your goals &amp; languages right now!
            </span>
          </div>
        )}

        {step === 1 ? (
          <>
            <div>
              <AppText variant="screenTitle" as="h2">
                What skills can you share?
              </AppText>
              <AppText variant="body" muted className="mt-1">
                Pick a few topics you enjoy helping others learn, plus the languages you speak.
              </AppText>
            </div>

            <section className="sb-card p-5 flex flex-col gap-4">
              <AppText variant="cardTitle" as="h3">
                Skills I Can Teach
              </AppText>
              <div className="flex flex-wrap gap-2">
                {Array.from(new Set([...SUGGESTED_TEACH, ...teachSkills])).map((skill) => {
                  const selected = teachSkills.includes(skill);
                  return (
                    <button
                      key={skill}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleItem(teachSkills, skill, setTeachSkills)}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-full font-medium cursor-pointer"
                      style={{
                        backgroundColor: selected ? theme.brandPrimary : theme.bgSurface,
                        color: selected ? theme.brandPrimaryInk : theme.inkPrimary,
                        border: `${theme.borderWidth}px solid ${selected ? theme.brandPrimary : theme.borderHairline}`,
                        fontSize: `${scaled(14)}px`,
                      }}
                    >
                      {selected ? <Check size={15} aria-hidden="true" /> : <Plus size={15} aria-hidden="true" />}
                      <span>{skill}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex gap-2">
                <input
                  type="text"
                  aria-label="Add another skill you can teach"
                  value={customTeach}
                  onChange={(e) => setCustomTeach(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addCustomSkill(customTeach, teachSkills, setTeachSkills, () => setCustomTeach(''));
                    }
                  }}
                  placeholder="Add another skill…"
                  className="sb-input flex-1 px-4"
                  style={{ fontSize: `${scaled(14)}px` }}
                />
                <AppButton
                  variant="secondary"
                  onClick={() =>
                    addCustomSkill(customTeach, teachSkills, setTeachSkills, () => setCustomTeach(''))
                  }
                >
                  Add
                </AppButton>
              </div>
            </section>

            <section className="sb-card p-5 flex flex-col gap-3">
              <AppText variant="cardTitle" as="h3">
                Spoken Languages
              </AppText>
              <div className="flex flex-wrap gap-2">
                {LANGUAGES.map((lang) => {
                  const selected = languages.includes(lang);
                  return (
                    <button
                      key={lang}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleItem(languages, lang, setLanguages)}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-full font-medium cursor-pointer"
                      style={{
                        backgroundColor: selected ? theme.brandPrimarySoft : theme.bgSurface,
                        color: selected ? theme.brandPrimary : theme.inkPrimary,
                        border: `${theme.borderWidth}px solid ${selected ? theme.brandPrimary : theme.borderHairline}`,
                        fontSize: `${scaled(14)}px`,
                      }}
                    >
                      {selected && <Check size={15} aria-hidden="true" />}
                      <span>{lang}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            <AppButton fullWidth size="lg" onClick={() => onStepChange(2)}>
              <span>Continue to Step 2</span>
              <ArrowRight size={18} aria-hidden="true" />
            </AppButton>
          </>
        ) : (
          <>
            <div>
              <AppText variant="screenTitle" as="h2">
                What would you like to learn?
              </AppText>
              <AppText variant="body" muted className="mt-1">
                Tell us your interests and how you prefer to communicate during sessions.
              </AppText>
            </div>

            <section className="sb-card p-5 flex flex-col gap-4">
              <AppText variant="cardTitle" as="h3">
                Skills I Want to Learn
              </AppText>
              <div className="flex flex-wrap gap-2">
                {Array.from(new Set([...SUGGESTED_LEARN, ...learnSkills])).map((skill) => {
                  const selected = learnSkills.includes(skill);
                  return (
                    <button
                      key={skill}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleItem(learnSkills, skill, setLearnSkills)}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-full font-medium cursor-pointer"
                      style={{
                        backgroundColor: selected ? theme.brandPrimary : theme.bgSurface,
                        color: selected ? theme.brandPrimaryInk : theme.inkPrimary,
                        border: `${theme.borderWidth}px solid ${selected ? theme.brandPrimary : theme.borderHairline}`,
                        fontSize: `${scaled(14)}px`,
                      }}
                    >
                      {selected ? <X size={14} aria-hidden="true" /> : <Plus size={15} aria-hidden="true" />}
                      <span>{skill}</span>
                    </button>
                  );
                })}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  aria-label="Add another skill you want to learn"
                  value={customLearn}
                  onChange={(e) => setCustomLearn(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      addCustomSkill(customLearn, learnSkills, setLearnSkills, () => setCustomLearn(''));
                    }
                  }}
                  placeholder="Add a learning goal…"
                  className="sb-input flex-1 px-4"
                  style={{ fontSize: `${scaled(14)}px` }}
                />
                <AppButton
                  variant="secondary"
                  onClick={() =>
                    addCustomSkill(customLearn, learnSkills, setLearnSkills, () => setCustomLearn(''))
                  }
                >
                  Add
                </AppButton>
              </div>
            </section>

            <section className="sb-card p-5 flex flex-col gap-3">
              <AppText variant="cardTitle" as="h3">
                Communication &amp; Accessibility Preferences
              </AppText>
              <AppText variant="caption" muted>
                We show these on your session requests so mentors can prepare comfortably.
              </AppText>
              <div className="flex flex-wrap gap-2">
                {COMM_PREFS.map((pref) => {
                  const selected = commPrefs.includes(pref);
                  return (
                    <button
                      key={pref}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleItem(commPrefs, pref, setCommPrefs)}
                      className="inline-flex items-center gap-1.5 min-h-[44px] px-3.5 rounded-full font-medium cursor-pointer"
                      style={{
                        backgroundColor: selected ? theme.brandPrimarySoft : theme.bgSurface,
                        color: selected ? theme.brandPrimary : theme.inkPrimary,
                        border: `${theme.borderWidth}px solid ${selected ? theme.brandPrimary : theme.borderHairline}`,
                        fontSize: `${scaled(14)}px`,
                      }}
                    >
                      {selected && <Check size={15} aria-hidden="true" />}
                      <span>{pref}</span>
                    </button>
                  );
                })}
              </div>
            </section>

            <AppButton fullWidth size="lg" onClick={handleFinish} disabled={saving}>
              <span>{saving ? 'Saving Preferences…' : 'Start Exploring Skills'}</span>
              {!saving && <ArrowRight size={18} aria-hidden="true" />}
            </AppButton>
          </>
        )}
      </main>
    </div>
  );
}
