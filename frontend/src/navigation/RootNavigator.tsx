import React, { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { messagesApi, notificationsApi, sessionsApi } from '../api/endpoints';
import { DeferredSkeleton, type PageSkeletonVariant } from '../components/PageSkeletons';
import { BottomTabBar, type MainTab } from '../components/Primitives';
import { useAccessibility } from '../context/AccessibilityContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  ForgotPasswordScreen,
  OnboardingScreen,
  SignInScreen,
  SignUpScreen,
  SplashScreen,
  WelcomeShowcaseScreen,
} from '../screens/auth/AuthScreens';
import {
  ActiveSearchScreen,
  CommunityRequestsScreen,
  ExploreFilterModal,
  ExploreHomeScreen,
  MentorProfileScreen,
  OfferSkillScreen,
  SkillDetailScreen,
  type ExploreFiltersState,
} from '../screens/explore/ExploreScreens';
import type { CircleViewTab } from '../screens/explore/CommunityCirclesScreen';
import type { NotificationItem, SessionItem, SkillListing } from '../types/api';

const CommunityCirclesScreen = lazy(() =>
  import('../screens/explore/CommunityCirclesScreen').then((m) => ({
    default: m.CommunityCirclesScreen,
  })),
);
const ChatThreadScreen = lazy(() =>
  import('../screens/messages/MessageScreens').then((m) => ({ default: m.ChatThreadScreen })),
);
const MessagesInboxScreen = lazy(() =>
  import('../screens/messages/MessageScreens').then((m) => ({ default: m.MessagesInboxScreen })),
);
const NotificationsScreen = lazy(() =>
  import('../screens/messages/MessageScreens').then((m) => ({ default: m.NotificationsScreen })),
);
const AccessibilitySettingsScreen = lazy(() =>
  import('../screens/profile/ProfileScreens').then((m) => ({
    default: m.AccessibilitySettingsScreen,
  })),
);
const EditProfileScreen = lazy(() =>
  import('../screens/profile/ProfileScreens').then((m) => ({ default: m.EditProfileScreen })),
);
const MyProfileScreen = lazy(() =>
  import('../screens/profile/ProfileScreens').then((m) => ({ default: m.MyProfileScreen })),
);
const SafetyCenterScreen = lazy(() =>
  import('../screens/profile/ProfileScreens').then((m) => ({ default: m.SafetyCenterScreen })),
);
const SavedSkillsScreen = lazy(() =>
  import('../screens/profile/ProfileScreens').then((m) => ({ default: m.SavedSkillsScreen })),
);
const SkillCreditsScreen = lazy(() =>
  import('../screens/profile/ProfileScreens').then((m) => ({ default: m.SkillCreditsScreen })),
);
const LeaveReviewScreen = lazy(() =>
  import('../screens/sessions/SessionScreens').then((m) => ({ default: m.LeaveReviewScreen })),
);
const MySessionsScreen = lazy(() =>
  import('../screens/sessions/SessionScreens').then((m) => ({ default: m.MySessionsScreen })),
);
const RequestSentConfirmationScreen = lazy(() =>
  import('../screens/sessions/SessionScreens').then((m) => ({
    default: m.RequestSentConfirmationScreen,
  })),
);
const RequestSessionScreen = lazy(() =>
  import('../screens/sessions/SessionScreens').then((m) => ({ default: m.RequestSessionScreen })),
);
const RescheduleSessionScreen = lazy(() =>
  import('../screens/sessions/SessionScreens').then((m) => ({
    default: m.RescheduleSessionScreen,
  })),
);
const SessionDetailScreen = lazy(() =>
  import('../screens/sessions/SessionScreens').then((m) => ({ default: m.SessionDetailScreen })),
);

type ScreenRoute =
  | { name: 'Splash' }
  | { name: 'Welcome' }
  | { name: 'SignIn' }
  | { name: 'SignUp' }
  | { name: 'ForgotPassword' }
  | { name: 'Onboarding'; step: 1 | 2 }
  | { name: 'Tabs'; tab: MainTab; sessionSubTab?: 'PENDING' | 'UPCOMING' | 'COMPLETED' }
  | { name: 'Search'; initialQuery: string }
  | { name: 'SkillDetail'; skillId: string }
  | { name: 'MentorProfile'; mentorId: string }
  | { name: 'CommunityRequests' }
  | { name: 'CommunityCircles'; initialTab?: CircleViewTab }
  | { name: 'OfferSkill' }
  | { name: 'RequestSession'; skill: SkillListing; isSwap: boolean }
  | { name: 'RequestConfirmation'; session: SessionItem }
  | { name: 'SessionDetail'; sessionId: string }
  | { name: 'RescheduleSession'; session: SessionItem }
  | { name: 'LeaveReview'; session: SessionItem }
  | { name: 'ChatThread'; otherUserId: string }
  | { name: 'Notifications' }
  | { name: 'SavedSkills' }
  | { name: 'EditProfile' }
  | { name: 'AccessibilitySettings' }
  | { name: 'SafetyCenter'; targetUserId?: string; targetUserName?: string }
  | { name: 'SkillCredits' };

const DEFAULT_FILTERS: ExploreFiltersState = {
  search: '',
  category: 'All',
  mode: '',
  level: '',
  language: '',
  accessibilityTag: '',
};

export function RootNavigator() {
  const { user, isAuthenticated, authReady, login, logout, refreshMe } = useAuth();
  const { settings } = useAccessibility();
  const { showToast } = useToast();
  const [stack, setStack] = useState<ScreenRoute[]>([{ name: 'Splash' }]);
  const [navDir, setNavDir] = useState<'push' | 'pop' | 'tab'>('tab');
  const [filters, setFilters] = useState<ExploreFiltersState>(DEFAULT_FILTERS);
  const [filterModalOpen, setFilterModalOpen] = useState(false);

  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [pendingSessions, setPendingSessions] = useState(0);
  const [splashElapsed, setSplashElapsed] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const autostartAttemptedRef = useRef(false);

  const current = stack[stack.length - 1];

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [current]);

  // Sync browser / Android back button with in-app navigation stack
  useEffect(() => {
    const handlePopState = () => {
      setNavDir('pop');
      setStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleScrollToTop = useCallback(() => {
    const behavior: ScrollBehavior = settings.reduceMotion ? 'auto' : 'smooth';
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior });
    } else {
      window.scrollTo({ top: 0, behavior });
    }
  }, [settings.reduceMotion]);

  const glassScrollRafRef = useRef<number | null>(null);
  const handleShellScroll = useCallback(
    (e: React.UIEvent<HTMLDivElement>) => {
      if (settings.reduceMotion) return;
      const top = e.currentTarget.scrollTop;
      if (glassScrollRafRef.current !== null) return;
      glassScrollRafRef.current = window.requestAnimationFrame(() => {
        glassScrollRafRef.current = null;
        // Oscillate caustic sheen smoothly across the glass bar as cards glide behind it
        const shift = Math.sin(top / 95) * 42;
        document.documentElement.style.setProperty('--sb-glass-scroll', `${shift.toFixed(1)}px`);
      });
    },
    [settings.reduceMotion],
  );

  const push = useCallback((route: ScreenRoute) => {
    setNavDir('push');
    setStack((prev) => [...prev, route]);
    try {
      window.history.pushState({ sbRoute: route.name }, '');
    } catch {
      // Ignore history API restrictions in embedded webviews
    }
  }, []);

  const replace = useCallback((route: ScreenRoute) => {
    setNavDir('tab');
    setStack((prev) => [...prev.slice(0, -1), route]);
  }, []);

  const resetTo = useCallback((route: ScreenRoute) => {
    setNavDir('tab');
    setStack([route]);
  }, []);

  const pop = useCallback(() => {
    setNavDir('pop');
    setStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
  }, []);

  const refreshBadges = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const [notifs, inbox, pending] = await Promise.all([
        notificationsApi.list(),
        messagesApi.getInbox(),
        sessionsApi.list('PENDING'),
      ]);
      setUnreadNotifications(notifs.unreadCount);
      setUnreadMessages(inbox.reduce((sum, c) => sum + c.unreadCount, 0));
      setPendingSessions(pending.length);
    } catch {
      // Offline or transient error — keep last badge counts
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (isAuthenticated) {
      void refreshBadges();
    } else {
      setUnreadNotifications(0);
      setUnreadMessages(0);
      setPendingSessions(0);
    }
  }, [isAuthenticated, refreshBadges]);

  // Support ?autostart=1 for rapid demo/verification (runs once per page load so Sign Out works)
  useEffect(() => {
    if (autostartAttemptedRef.current) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' && !isAuthenticated) {
      autostartAttemptedRef.current = true;
      login('mubeen@skillbridge.app', 'SkillBridge123')
        .then(() => resetTo({ name: 'Tabs', tab: 'explore' }))
        .catch(() => resetTo({ name: 'SignIn' }));
    }
  }, [isAuthenticated, login, resetTo]);

  const requireAuth = (action: () => void, reason = 'Sign in to continue') => {
    if (!isAuthenticated) {
      showToast(reason, 'info');
      push({ name: 'SignIn' });
      return;
    }
    action();
  };

  const handleSelectTab = (tab: MainTab) => {
    if (tab !== 'explore' && !isAuthenticated) {
      showToast('Sign in to access your sessions, chats & profile', 'info');
      push({ name: 'SignIn' });
      return;
    }
    resetTo({ name: 'Tabs', tab });
    void refreshBadges();
  };

  const handleNotificationNavigate = (item: NotificationItem) => {
    if (item.targetRoute === 'session' && item.targetId) {
      push({ name: 'SessionDetail', sessionId: item.targetId });
    } else if (item.targetRoute === 'messages' && item.targetId) {
      push({ name: 'ChatThread', otherUserId: item.targetId });
    } else if (item.targetRoute === 'credits') {
      push({ name: 'SkillCredits' });
    } else {
      resetTo({ name: 'Tabs', tab: 'sessions' });
    }
  };

  const getRouteSkeletonVariant = (route: ScreenRoute): PageSkeletonVariant => {
    switch (route.name) {
      case 'Tabs':
        if (route.tab === 'sessions') return 'sessions';
        if (route.tab === 'messages') return 'inbox';
        if (route.tab === 'profile') return 'profile';
        return 'explore';
      case 'SkillDetail':
        return 'skillDetail';
      case 'MentorProfile':
        return 'mentorProfile';
      case 'CommunityCircles':
        return 'circles';
      case 'SessionDetail':
        return 'sessionDetail';
      case 'ChatThread':
        return 'chat';
      case 'Notifications':
        return 'notifications';
      case 'SkillCredits':
        return 'credits';
      case 'SavedSkills':
      case 'Search':
      case 'CommunityRequests':
        return 'saved';
      case 'EditProfile':
      case 'AccessibilitySettings':
      case 'SafetyCenter':
        return 'profile';
      default:
        return 'form';
    }
  };

  const routeFallback = <DeferredSkeleton variant={getRouteSkeletonVariant(current)} />;

  // Quietly warm lazy tab chunks after initial render so tab switches feel instant
  useEffect(() => {
    const timer = window.setTimeout(() => {
      void import('../screens/sessions/SessionScreens');
      void import('../screens/messages/MessageScreens');
      void import('../screens/profile/ProfileScreens');
      void import('../screens/explore/CommunityCirclesScreen');
    }, 1200);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (current.name !== 'Splash' || !splashElapsed || !authReady) return;
    const params = new URLSearchParams(window.location.search);
    const deepSkillId = params.get('skill');
    if (deepSkillId) {
      setStack([{ name: 'Tabs', tab: 'explore' }, { name: 'SkillDetail', skillId: deepSkillId }]);
      return;
    }
    if (isAuthenticated) {
      resetTo({ name: 'Tabs', tab: 'explore' });
    } else {
      resetTo({ name: 'Welcome' });
    }
  }, [current.name, splashElapsed, authReady, isAuthenticated, resetTo]);

  const renderAnimatedScreen = (key: string, node: React.ReactNode) => {
    const wrapped = <Suspense fallback={routeFallback}>{node}</Suspense>;
    if (settings.reduceMotion) {
      return <div key={key} className="min-h-screen flex flex-col overflow-x-hidden">{wrapped}</div>;
    }
    const initialX = navDir === 'push' ? 18 : navDir === 'pop' ? -14 : 0;
    const initialY = navDir === 'tab' ? 6 : 0;
    return (
      <div className="min-h-screen overflow-x-hidden">
        <motion.div
          key={key}
          initial={{ opacity: 0, x: initialX, y: initialY }}
          animate={{ opacity: 1, x: 0, y: 0 }}
          transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="min-h-screen flex flex-col"
        >
          {wrapped}
        </motion.div>
      </div>
    );
  };

  const inAppShell = isAuthenticated || stack.some((r) => r.name === 'Tabs');

  const renderWithTabBar = (key: string, tab: MainTab, node: React.ReactNode) => {
    if (!inAppShell) {
      return renderAnimatedScreen(key, node);
    }
    const wrapped = <Suspense fallback={routeFallback}>{node}</Suspense>;
    const content = settings.reduceMotion ? (
      <div key={key} className="min-h-full flex flex-col">
        {wrapped}
      </div>
    ) : (
      <motion.div
        key={key}
        initial={{ opacity: 0, x: navDir === 'push' ? 18 : navDir === 'pop' ? -14 : 0 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
        className="min-h-full flex flex-col"
      >
        {wrapped}
      </motion.div>
    );

    return (
      <div className="relative w-full flex flex-col overflow-hidden" style={{ height: '100dvh' }}>
        <div
          ref={scrollContainerRef}
          onScroll={handleShellScroll}
          className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden pb-28"
          style={{ WebkitOverflowScrolling: 'touch' }}
        >
          {content}
        </div>
        <BottomTabBar
          activeTab={tab}
          onSelectTab={handleSelectTab}
          onScrollToTop={handleScrollToTop}
          unreadMessages={unreadMessages}
          pendingSessions={pendingSessions}
          userAvatar={user?.avatarUrl}
          userName={user?.fullName}
        />
      </div>
    );
  };

  if (current.name === 'Splash') {
    return <SplashScreen onFinished={() => setSplashElapsed(true)} />;
  }

  if (current.name === 'Welcome') {
    return renderAnimatedScreen(
      'Welcome',
      <WelcomeShowcaseScreen
        onExploreAsGuest={() => resetTo({ name: 'Tabs', tab: 'explore' })}
        onSignIn={() => push({ name: 'SignIn' })}
        onCreateAccount={() => push({ name: 'SignUp' })}
        onOpenAccessibility={() => push({ name: 'AccessibilitySettings' })}
      />,
    );
  }

  if (current.name === 'SignIn') {
    return renderAnimatedScreen(
      'SignIn',
      <SignInScreen
        onBack={stack.length > 1 ? pop : undefined}
        onSuccess={() => resetTo({ name: 'Tabs', tab: 'explore' })}
        onGoSignUp={() => push({ name: 'SignUp' })}
        onGoForgot={() => push({ name: 'ForgotPassword' })}
        onOpenAccessibility={() => push({ name: 'AccessibilitySettings' })}
      />,
    );
  }

  if (current.name === 'SignUp') {
    return renderAnimatedScreen(
      'SignUp',
      <SignUpScreen
        onBack={pop}
        onSuccess={() => resetTo({ name: 'Onboarding', step: 1 })}
      />,
    );
  }

  if (current.name === 'ForgotPassword') {
    return renderAnimatedScreen('ForgotPassword', <ForgotPasswordScreen onBack={pop} />);
  }

  if (current.name === 'Onboarding') {
    return (
      <OnboardingScreen
        step={current.step}
        onStepChange={(step) => replace({ name: 'Onboarding', step })}
        onComplete={() => resetTo({ name: 'Tabs', tab: 'explore' })}
      />
    );
  }

  if (current.name === 'AccessibilitySettings') {
    return renderWithTabBar(
      'AccessibilitySettings',
      'profile',
      <AccessibilitySettingsScreen onBack={pop} />,
    );
  }

  if (current.name === 'Search') {
    return renderWithTabBar(
      'Search',
      'explore',
      <ActiveSearchScreen
        initialQuery={current.initialQuery}
        onBack={pop}
        onSelectSkill={(skill) => push({ name: 'SkillDetail', skillId: skill.id })}
        onOpenCommunityRequests={() => push({ name: 'CommunityRequests' })}
      />,
    );
  }

  if (current.name === 'SkillDetail') {
    return renderAnimatedScreen(
      `SkillDetail-${current.skillId}`,
      <SkillDetailScreen
        skillId={current.skillId}
        onBack={pop}
        onOpenMentor={(mentorId) => push({ name: 'MentorProfile', mentorId })}
        onRequestSession={(skill, isSwap) =>
          requireAuth(
            () => push({ name: 'RequestSession', skill, isSwap }),
            'Sign in to book sessions or propose a skill swap',
          )
        }
      />,
    );
  }

  if (current.name === 'MentorProfile') {
    return renderWithTabBar(
      `MentorProfile-${current.mentorId}`,
      'explore',
      <MentorProfileScreen
        mentorId={current.mentorId}
        onBack={pop}
        onSelectSkill={(skill) => push({ name: 'SkillDetail', skillId: skill.id })}
        onMessageMentor={(mentorId) =>
          requireAuth(
            () => push({ name: 'ChatThread', otherUserId: mentorId }),
            'Sign in to message mentors',
          )
        }
        onReportMentor={(mentorId, mentorName) =>
          requireAuth(
            () => push({ name: 'SafetyCenter', targetUserId: mentorId, targetUserName: mentorName }),
            'Sign in to submit a safety report',
          )
        }
      />,
    );
  }

  if (current.name === 'CommunityRequests') {
    return renderWithTabBar(
      'CommunityRequests',
      'explore',
      <CommunityRequestsScreen
        onBack={pop}
        onOpenChat={(otherUserId) =>
          requireAuth(
            () => push({ name: 'ChatThread', otherUserId }),
            'Sign in to message community members',
          )
        }
        onRequireAuth={(reason) => {
          showToast(reason, 'info');
          push({ name: 'SignIn' });
        }}
      />,
    );
  }

  if (current.name === 'CommunityCircles') {
    return renderWithTabBar(
      `CommunityCircles-${current.initialTab ?? 'all'}`,
      current.initialTab === 'joined' || current.initialTab === 'hosting' ? 'profile' : 'explore',
      <CommunityCirclesScreen
        initialTab={current.initialTab ?? 'all'}
        onBack={pop}
        onOpenChat={(otherUserId) =>
          requireAuth(
            () => push({ name: 'ChatThread', otherUserId }),
            'Sign in to message circle hosts',
          )
        }
        onRequireAuth={(reason) => {
          showToast(reason, 'info');
          push({ name: 'SignIn' });
        }}
      />,
    );
  }

  if (current.name === 'OfferSkill') {
    return renderAnimatedScreen(
      'OfferSkill',
      <OfferSkillScreen
        onBack={pop}
        onCreated={(created) => replace({ name: 'SkillDetail', skillId: created.id })}
      />,
    );
  }

  if (current.name === 'RequestSession') {
    return renderAnimatedScreen(
      `RequestSession-${current.skill.id}`,
      <RequestSessionScreen
        skill={current.skill}
        initialIsSwap={current.isSwap}
        onBack={pop}
        onSubmitted={(session) => {
          void refreshBadges();
          replace({ name: 'RequestConfirmation', session });
        }}
      />,
    );
  }

  if (current.name === 'RequestConfirmation') {
    return renderAnimatedScreen(
      `RequestConfirmation-${current.session.id}`,
      <RequestSentConfirmationScreen
        session={current.session}
        onViewSessions={() => resetTo({ name: 'Tabs', tab: 'sessions', sessionSubTab: 'PENDING' })}
        onBackToExplore={() => resetTo({ name: 'Tabs', tab: 'explore' })}
      />,
    );
  }

  if (current.name === 'SessionDetail') {
    return renderWithTabBar(
      `SessionDetail-${current.sessionId}`,
      'sessions',
      <SessionDetailScreen
        sessionId={current.sessionId}
        onBack={pop}
        onOpenChat={(otherUserId) => push({ name: 'ChatThread', otherUserId })}
        onOpenReschedule={(session) => push({ name: 'RescheduleSession', session })}
        onLeaveReview={(session) => push({ name: 'LeaveReview', session })}
        onSessionMutated={() => {
          void refreshBadges();
          void refreshMe();
        }}
      />,
    );
  }

  if (current.name === 'RescheduleSession') {
    return renderAnimatedScreen(
      `RescheduleSession-${current.session.id}`,
      <RescheduleSessionScreen
        session={current.session}
        onBack={pop}
        onUpdated={() => pop()}
      />,
    );
  }

  if (current.name === 'LeaveReview') {
    return renderAnimatedScreen(
      `LeaveReview-${current.session.id}`,
      <LeaveReviewScreen
        session={current.session}
        onBack={pop}
        onSubmitted={() => {
          void refreshBadges();
          resetTo({ name: 'Tabs', tab: 'sessions', sessionSubTab: 'COMPLETED' });
        }}
      />,
    );
  }

  if (current.name === 'ChatThread') {
    return renderAnimatedScreen(
      `ChatThread-${current.otherUserId}`,
      <ChatThreadScreen
        otherUserId={current.otherUserId}
        onBack={pop}
        onOpenSession={(sessionId) => push({ name: 'SessionDetail', sessionId })}
        onReportUser={(targetUserId, targetUserName) =>
          push({ name: 'SafetyCenter', targetUserId, targetUserName })
        }
        onReadMessages={refreshBadges}
      />,
    );
  }

  if (current.name === 'Notifications') {
    return renderWithTabBar(
      'Notifications',
      'explore',
      <NotificationsScreen
        onBack={pop}
        onNavigateFromNotification={handleNotificationNavigate}
        onCountChanged={setUnreadNotifications}
      />,
    );
  }

  if (current.name === 'SavedSkills') {
    return renderWithTabBar(
      'SavedSkills',
      'profile',
      <SavedSkillsScreen
        onBack={pop}
        onSelectSkill={(skill) => push({ name: 'SkillDetail', skillId: skill.id })}
        onExplore={() => resetTo({ name: 'Tabs', tab: 'explore' })}
      />,
    );
  }

  if (current.name === 'EditProfile') {
    return renderWithTabBar(
      'EditProfile',
      'profile',
      <EditProfileScreen
        onBack={pop}
        onOpenOfferSkill={() => push({ name: 'OfferSkill' })}
      />,
    );
  }

  if (current.name === 'SafetyCenter') {
    return renderWithTabBar(
      'SafetyCenter',
      'profile',
      <SafetyCenterScreen
        targetUserId={current.targetUserId}
        targetUserName={current.targetUserName}
        onBack={pop}
      />,
    );
  }

  if (current.name === 'SkillCredits') {
    return renderWithTabBar('SkillCredits', 'profile', <SkillCreditsScreen onBack={pop} />);
  }

  // Main 4-Tab Shell
  const activeTab: MainTab = current.name === 'Tabs' ? current.tab : 'explore';

  return (
    <div className="relative w-full flex flex-col overflow-hidden" style={{ height: '100dvh' }}>
      <div
        ref={scrollContainerRef}
        onScroll={handleShellScroll}
        className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden pb-28"
        style={{ WebkitOverflowScrolling: 'touch' }}
      >
        <motion.div
          key={`tab-${activeTab}`}
          initial={settings.reduceMotion ? false : { opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
          className="min-h-full flex flex-col"
        >
        <Suspense fallback={routeFallback}>
        {activeTab === 'explore' && (
          <ExploreHomeScreen
            filters={filters}
            onChangeFilters={setFilters}
            onOpenFilterModal={() => setFilterModalOpen(true)}
            onOpenSearch={() => push({ name: 'Search', initialQuery: filters.search })}
            onSelectSkill={(skill) => push({ name: 'SkillDetail', skillId: skill.id })}
            onOpenCommunityRequests={() => push({ name: 'CommunityRequests' })}
            onOpenCommunityCircles={(tab) => push({ name: 'CommunityCircles', initialTab: tab })}
            onOpenOfferSkill={() =>
              requireAuth(() => push({ name: 'OfferSkill' }), 'Sign in to offer a skill')
            }
            onOpenNotifications={() =>
              requireAuth(() => push({ name: 'Notifications' }), 'Sign in to view notifications')
            }
            onRequireAuth={(reason) => {
              showToast(reason, 'info');
              push({ name: 'SignIn' });
            }}
            unreadNotifications={unreadNotifications}
          />
        )}

        {activeTab === 'sessions' && (
          <MySessionsScreen
            initialTab={current.name === 'Tabs' ? current.sessionSubTab : 'UPCOMING'}
            onOpenSession={(sessionId) => push({ name: 'SessionDetail', sessionId })}
            onOpenExplore={() => handleSelectTab('explore')}
            onLeaveReview={(session) => push({ name: 'LeaveReview', session })}
            onSessionMutated={() => void refreshBadges()}
          />
        )}

        {activeTab === 'messages' && (
          <MessagesInboxScreen
            onOpenThread={(otherUserId) => push({ name: 'ChatThread', otherUserId })}
            onExplore={() => handleSelectTab('explore')}
          />
        )}

        {activeTab === 'profile' && (
          <MyProfileScreen
            onOpenOfferSkill={() => push({ name: 'OfferSkill' })}
            onOpenEditProfile={() => push({ name: 'EditProfile' })}
            onOpenSavedSkills={() => push({ name: 'SavedSkills' })}
            onOpenCommunityCircles={() => push({ name: 'CommunityCircles', initialTab: 'joined' })}
            onOpenCredits={() => push({ name: 'SkillCredits' })}
            onOpenAccessibility={() => push({ name: 'AccessibilitySettings' })}
            onOpenNotifications={() => push({ name: 'Notifications' })}
            onOpenSafety={() => push({ name: 'SafetyCenter' })}
            onSignOut={() => {
              logout();
              resetTo({ name: 'Welcome' });
            }}
          />
        )}
        </Suspense>
        </motion.div>
      </div>

      <BottomTabBar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onScrollToTop={handleScrollToTop}
        unreadMessages={unreadMessages}
        pendingSessions={pendingSessions}
        userAvatar={user?.avatarUrl}
        userName={user?.fullName}
      />

      <AnimatePresence>
        {filterModalOpen && (
          <ExploreFilterModal
            filters={filters}
            onApply={setFilters}
            onClose={() => setFilterModalOpen(false)}
          />
        )}
      </AnimatePresence>
    </div>
  );
}
