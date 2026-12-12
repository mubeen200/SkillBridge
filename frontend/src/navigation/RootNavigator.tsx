import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import {
  IonApp,
  IonContent,
  IonPage,
  IonRouterOutlet,
  IonTabBar,
  IonTabButton,
  IonTabs,
} from '@ionic/react';
import { IonReactRouter } from '@ionic/react-router';
import { Route, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { AnimatePresence } from 'motion/react';
import { CalendarDays, Compass, LogIn, MessageCircle, UserRound } from 'lucide-react';
import { sessionsApi, skillsApi } from '../api/endpoints';
import { DeferredSkeleton, type PageSkeletonVariant } from '../components/PageSkeletons';
import { useConfirm } from '../components/confirm';
import { AppButton, AppText, Avatar, EmptyState, Portal, TopBar, type MainTab } from '../components/Primitives';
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
} from '../screens/explore/ExploreScreens';
import type { CircleViewTab } from '../screens/explore/CommunityCirclesScreen';
import type { NotificationItem, SessionItem, SkillListing } from '../types/api';
import {
  SHARED_SUBROUTES,
  ShellProvider,
  TAB_IDS,
  scrollActiveTabToTop,
  stashEntity,
  tabFromPath,
  tabRoot,
  useHandedOffEntity,
  useNav,
  useRequireAuth,
  useShell,
} from './shell';

const CommunityCirclesScreen = lazy(() =>
  import('../screens/explore/CommunityCirclesScreen').then((m) => ({ default: m.CommunityCirclesScreen })),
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
const LearningPreferencesScreen = lazy(() =>
  import('../screens/profile/ProfileScreens').then((m) => ({ default: m.LearningPreferencesScreen })),
);
const AccessibilitySettingsScreen = lazy(() =>
  import('../screens/profile/ProfileScreens').then((m) => ({ default: m.AccessibilitySettingsScreen })),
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
  import('../screens/sessions/SessionScreens').then((m) => ({ default: m.RequestSentConfirmationScreen })),
);
const RequestSessionScreen = lazy(() =>
  import('../screens/sessions/SessionScreens').then((m) => ({ default: m.RequestSessionScreen })),
);
const RescheduleSessionScreen = lazy(() =>
  import('../screens/sessions/SessionScreens').then((m) => ({ default: m.RescheduleSessionScreen })),
);
const SessionDetailScreen = lazy(() =>
  import('../screens/sessions/SessionScreens').then((m) => ({ default: m.SessionDetailScreen })),
);

/* ───────────────────────────── Page chrome ───────────────────────────── */

/** Every routed screen is an Ionic page: native push/pop transitions + edge swipe-back. */
function Page({
  skeleton = 'form',
  scroll = true,
  children,
}: {
  skeleton?: PageSkeletonVariant;
  scroll?: boolean;
  children: React.ReactNode;
}) {
  return (
    <IonPage>
      <IonContent scrollY={scroll} scrollEvents={false}>
        <Suspense fallback={<DeferredSkeleton variant={skeleton} />}>
          <div className="min-h-full flex flex-col">{children}</div>
        </Suspense>
      </IonContent>
    </IonPage>
  );
}

function LoadError({ message }: { message: string }) {
  const nav = useNav();
  return (
    <div className="min-h-screen flex flex-col">
      <TopBar title="" onBack={() => nav.back()} />
      <EmptyState title="Something went wrong" description={message} actionLabel="Go back" onAction={() => nav.back()} />
    </div>
  );
}

/** Shown on tabs that need an account when browsing as a guest (Airbnb "Trips" pattern). */
function SignedOutTab({ title, description, icon }: { title: string; description: string; icon: React.ReactNode }) {
  const nav = useNav();
  const { theme } = useAccessibility();
  return (
    <div className="min-h-screen flex flex-col">
      <TopBar title={title} />
      <div className="flex-1 flex flex-col items-center justify-center text-center gap-4 px-8 pb-24">
        <div
          className="w-16 h-16 rounded-full flex items-center justify-center"
          style={{ backgroundColor: theme.brandPrimarySoft, color: theme.brandPrimary }}
          aria-hidden="true"
        >
          {icon}
        </div>
        <div className="flex flex-col gap-1.5 max-w-xs">
          <AppText variant="sectionHeader" as="h2">
            {description}
          </AppText>
          <AppText variant="body" muted>
            Sign in to swap skills, message mentors and keep track of your sessions.
          </AppText>
        </div>
        <div className="flex flex-col items-stretch gap-2 w-full max-w-xs">
          <AppButton size="lg" fullWidth onClick={() => nav.push('/signin')}>
            Sign In
          </AppButton>
          <AppButton variant="ghost" fullWidth onClick={() => nav.push('/signup')}>
            Create an account
          </AppButton>
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────────── Shared callbacks ───────────────────────────── */

function useActions() {
  const nav = useNav();
  const requireAuth = useRequireAuth();
  return {
    nav,
    requireAuth,
    openSkill: (skill: Pick<SkillListing, 'id'> & Partial<SkillListing>) => {
      if (skill.title) stashEntity(`skill:${skill.id}`, skill);
      nav.push(`/skill/${skill.id}`);
    },
    openChat: (otherUserId: string, reason = 'Sign in to send messages') =>
      requireAuth(() => nav.push(`/chat/${otherUserId}`), reason),
    openSession: (sessionId: string) => nav.pushShared(`session/${sessionId}`),
    openSafety: (targetUserId?: string, targetUserName?: string) => {
      const q = new URLSearchParams();
      if (targetUserId) q.set('user', targetUserId);
      if (targetUserName) q.set('name', targetUserName);
      const qs = q.toString();
      nav.pushShared(`safety${qs ? `?${qs}` : ''}`);
    },
  };
}

/* ───────────────────────────── Route screens ───────────────────────────── */

function WelcomeRoute() {
  const nav = useNav();
  return (
    <Page skeleton="form">
      <WelcomeShowcaseScreen
        onExploreAsGuest={() => nav.root(tabRoot('explore'))}
        onSignIn={() => nav.push('/signin')}
        onCreateAccount={() => nav.push('/signup')}
        onOpenAccessibility={() => nav.push('/accessibility')}
      />
    </Page>
  );
}

function SignInRoute() {
  const nav = useNav();
  return (
    <Page skeleton="form">
      <SignInScreen
        onBack={() => nav.back('/welcome')}
        onSuccess={() => nav.root(tabRoot('explore'))}
        onGoSignUp={() => nav.push('/signup')}
        onGoForgot={() => nav.push('/forgot')}
        onOpenAccessibility={() => nav.push('/accessibility')}
      />
    </Page>
  );
}

function SignUpRoute() {
  const nav = useNav();
  return (
    <Page skeleton="form">
      <SignUpScreen onBack={() => nav.back('/welcome')} onSuccess={() => nav.root('/onboarding')} />
    </Page>
  );
}

function ForgotRoute() {
  const nav = useNav();
  return (
    <Page skeleton="form">
      <ForgotPasswordScreen onBack={() => nav.back('/signin')} />
    </Page>
  );
}

function OnboardingRoute() {
  const nav = useNav();
  const [step, setStep] = useState<1 | 2>(1);
  return (
    <Page skeleton="form">
      <OnboardingScreen step={step} onStepChange={setStep} onComplete={() => nav.root(tabRoot('explore'))} />
    </Page>
  );
}

function ExploreRoute() {
  const { filters, setFilters, unreadNotifications } = useShell();
  const { nav, requireAuth, openSkill } = useActions();
  const [filterOpen, setFilterOpen] = useState(false);
  return (
    <Page skeleton="explore">
      <ExploreHomeScreen
        filters={filters}
        onChangeFilters={setFilters}
        onOpenFilterModal={() => setFilterOpen(true)}
        onOpenSearch={() => nav.pushShared('search')}
        onSelectSkill={openSkill}
        onOpenCommunityRequests={() => nav.pushShared('requests')}
        onOpenCommunityCircles={(tab) => nav.pushShared(`circles${tab ? `?tab=${tab}` : ''}`)}
        onOpenOfferSkill={() => requireAuth(() => nav.push('/offer'), 'Sign in to offer a skill')}
        onOpenNotifications={() =>
          requireAuth(() => nav.pushShared('notifications'), 'Sign in to view notifications')
        }
        onRequireAuth={(reason) => requireAuth(() => undefined, reason)}
        unreadNotifications={unreadNotifications}
      />
      <Portal>
        <AnimatePresence>
          {filterOpen && (
            <ExploreFilterModal filters={filters} onApply={setFilters} onClose={() => setFilterOpen(false)} />
          )}
        </AnimatePresence>
      </Portal>
    </Page>
  );
}

function SessionsRoute() {
  const { isAuthenticated } = useAuth();
  const { refreshBadges } = useShell();
  const { openSession, openChat, nav } = useActions();
  const [params] = useSearchParams();
  const sub = params.get('sub') as 'PENDING' | 'UPCOMING' | 'COMPLETED' | null;
  if (!isAuthenticated) {
    return (
      <Page>
        <SignedOutTab title="Sessions" description="Your swaps live here" icon={<CalendarDays size={28} />} />
      </Page>
    );
  }
  return (
    <Page skeleton="sessions">
      <MySessionsScreen
        key={sub ?? 'default'}
        initialTab={sub ?? 'UPCOMING'}
        onOpenSession={openSession}
        onMessage={(id) => openChat(id)}
        onOpenExplore={() => nav.root(tabRoot('explore'))}
        onLeaveReview={(session) => {
          stashEntity(`session:${session.id}`, session);
          nav.push(`/session/${session.id}/review`);
        }}
        onSessionMutated={() => void refreshBadges()}
      />
    </Page>
  );
}

function MessagesRoute() {
  const { isAuthenticated } = useAuth();
  const { openChat, nav } = useActions();
  const { refreshBadges } = useShell();
  if (!isAuthenticated) {
    return (
      <Page>
        <SignedOutTab title="Messages" description="Chat with your swap partners" icon={<MessageCircle size={28} />} />
      </Page>
    );
  }
  return (
    <Page skeleton="inbox">
      <MessagesInboxScreen
        onOpenThread={(id) => openChat(id)}
        onExplore={() => nav.root(tabRoot('explore'))}
        onUnreadChanged={() => void refreshBadges()}
      />
    </Page>
  );
}

function ProfileRoute() {
  const { isAuthenticated, logout } = useAuth();
  const { nav } = useActions();
  const confirm = useConfirm();
  if (!isAuthenticated) {
    return (
      <Page>
        <SignedOutTab title="Profile" description="Teach what you know" icon={<LogIn size={28} />} />
      </Page>
    );
  }
  return (
    <Page skeleton="profile">
      <MyProfileScreen
        onOpenOfferSkill={() => nav.push('/offer')}
        onOpenEditProfile={() => nav.push('/edit-profile')}
        onOpenSavedSkills={() => nav.pushShared('saved')}
        onOpenCommunityCircles={() => nav.pushShared('circles?tab=joined')}
        onOpenCredits={() => nav.pushShared('credits')}
        onOpenAccessibility={() => nav.pushShared('accessibility')}
        onOpenLearningPreferences={() => nav.pushShared('learning')}
        onOpenNotifications={() => nav.pushShared('notifications')}
        onOpenSafety={() => nav.pushShared('safety')}
        onSignOut={async () => {
          const ok = await confirm({
            header: 'Sign out of SkillBridge?',
            message: 'Your saved skills and messages stay in your account.',
            confirmLabel: 'Sign out',
            cancelLabel: 'Cancel',
            destructive: true,
          });
          if (!ok) return;
          logout();
          nav.root('/welcome');
        }}
      />
    </Page>
  );
}

function SearchRoute() {
  const { filters } = useShell();
  const { nav, openSkill } = useActions();
  return (
    <Page skeleton="saved">
      <ActiveSearchScreen
        initialQuery={filters.search}
        onBack={() => nav.back()}
        onSelectSkill={openSkill}
        onOpenCommunityRequests={() => nav.pushShared('requests')}
      />
    </Page>
  );
}

function CommunityRequestsRoute() {
  const { nav, openChat, requireAuth } = useActions();
  return (
    <Page skeleton="saved">
      <CommunityRequestsScreen
        onBack={() => nav.back()}
        onOpenChat={(id) => openChat(id, 'Sign in to message community members')}
        onRequireAuth={(reason) => requireAuth(() => undefined, reason)}
      />
    </Page>
  );
}

function CirclesRoute() {
  const { nav, openChat, requireAuth } = useActions();
  const [params] = useSearchParams();
  const initialTab = (params.get('tab') as CircleViewTab | null) ?? 'all';
  return (
    <Page skeleton="circles">
      <CommunityCirclesScreen
        initialTab={initialTab}
        onBack={() => nav.back()}
        onOpenChat={(id) => openChat(id, 'Sign in to message circle hosts')}
        onRequireAuth={(reason) => requireAuth(() => undefined, reason)}
      />
    </Page>
  );
}

function NotificationsRoute() {
  const { setUnreadNotifications } = useShell();
  const { nav, openSession } = useActions();
  const handleNavigate = (item: NotificationItem) => {
    if (item.targetRoute === 'session' && item.targetId) {
      openSession(item.targetId);
    } else if (item.targetRoute === 'messages' && item.targetId) {
      nav.push(`/chat/${item.targetId}`);
    } else if (item.targetRoute === 'credits') {
      nav.pushShared('credits');
    } else {
      nav.root(tabRoot('sessions'));
    }
  };
  return (
    <Page skeleton="notifications">
      <NotificationsScreen
        onBack={() => nav.back()}
        onNavigateFromNotification={handleNavigate}
        onCountChanged={setUnreadNotifications}
      />
    </Page>
  );
}

function SessionDetailRoute() {
  const { sessionId = '' } = useParams();
  const { refreshBadges } = useShell();
  const { refreshMe } = useAuth();
  const { nav, openChat } = useActions();
  return (
    <Page skeleton="sessionDetail">
      <SessionDetailScreen
        sessionId={sessionId}
        onBack={() => nav.back()}
        onOpenChat={(id) => openChat(id)}
        onOpenReschedule={(session) => {
          stashEntity(`session:${session.id}`, session);
          nav.push(`/session/${session.id}/reschedule`);
        }}
        onLeaveReview={(session) => {
          stashEntity(`session:${session.id}`, session);
          nav.push(`/session/${session.id}/review`);
        }}
        onSessionMutated={() => {
          void refreshBadges();
          void refreshMe();
        }}
      />
    </Page>
  );
}

function SavedRoute() {
  const { nav, openSkill } = useActions();
  return (
    <Page skeleton="saved">
      <SavedSkillsScreen onBack={() => nav.back()} onSelectSkill={openSkill} onExplore={() => nav.root(tabRoot('explore'))} />
    </Page>
  );
}

function EditProfileRoute() {
  const { nav } = useActions();
  return (
    <Page skeleton="profile">
      <EditProfileScreen onBack={() => nav.back()} onOpenOfferSkill={() => nav.push('/offer')} />
    </Page>
  );
}

function LearningPreferencesRoute() {
  const { nav } = useActions();
  return (
    <Page skeleton="profile">
      <LearningPreferencesScreen onBack={() => nav.back()} />
    </Page>
  );
}

function AccessibilityRoute() {
  const { nav } = useActions();
  return (
    <Page skeleton="profile">
      <AccessibilitySettingsScreen onBack={() => nav.back()} />
    </Page>
  );
}

function SafetyRoute() {
  const { nav } = useActions();
  const [params] = useSearchParams();
  return (
    <Page skeleton="profile">
      <SafetyCenterScreen
        targetUserId={params.get('user') ?? undefined}
        targetUserName={params.get('name') ?? undefined}
        onBack={() => nav.back()}
      />
    </Page>
  );
}

function CreditsRoute() {
  const { nav } = useActions();
  return (
    <Page skeleton="credits">
      <SkillCreditsScreen onBack={() => nav.back()} />
    </Page>
  );
}

function SkillDetailRoute() {
  const { skillId = '' } = useParams();
  const { nav, requireAuth } = useActions();
  return (
    <Page skeleton="skillDetail">
      <SkillDetailScreen
        skillId={skillId}
        onBack={() => nav.back(tabRoot('explore'))}
        onOpenMentor={(mentorId) => nav.push(`/mentor/${mentorId}`)}
        onRequestSession={(skill, isSwap) =>
          requireAuth(() => {
            stashEntity(`skill:${skill.id}`, skill);
            nav.push(`/skill/${skill.id}/request${isSwap ? '?swap=1' : ''}`);
          }, 'Sign in to book sessions or propose a skill swap')
        }
      />
    </Page>
  );
}

function MentorRoute() {
  const { mentorId = '' } = useParams();
  const { nav, openSkill, openChat, openSafety, requireAuth } = useActions();
  return (
    <Page skeleton="mentorProfile">
      <MentorProfileScreen
        mentorId={mentorId}
        onBack={() => nav.back()}
        onSelectSkill={openSkill}
        onMessageMentor={(id) => openChat(id, 'Sign in to message mentors')}
        onReportMentor={(id, name) => requireAuth(() => openSafety(id, name), 'Sign in to submit a safety report')}
      />
    </Page>
  );
}

function RequestSessionRoute() {
  const { skillId = '' } = useParams();
  const [params] = useSearchParams();
  const { nav } = useActions();
  const { refreshBadges } = useShell();
  const { data: skill, error } = useHandedOffEntity<SkillListing>(`skill:${skillId}`, () =>
    skillsApi.getById(skillId),
  );
  if (error) return <Page><LoadError message={error} /></Page>;
  return (
    <Page skeleton="form">
      {skill ? (
        <RequestSessionScreen
          skill={skill}
          initialIsSwap={params.has('swap') ? params.get('swap') === '1' : undefined}
          onBack={() => nav.back(`/skill/${skillId}`)}
          onSubmitted={(session) => {
            void refreshBadges();
            stashEntity(`session:${session.id}`, session);
            nav.replace(`/request-sent/${session.id}`);
          }}
        />
      ) : (
        <DeferredSkeleton variant="form" />
      )}
    </Page>
  );
}

/**
 * "Request sent" and "Leave a review" are written for the learner. Anyone else (e.g. the mentor
 * on a shared link), or a review that is not possible, lands on Session Details instead.
 */
function useLearnerOnlyRoute(session: SessionItem | null | undefined, allowed: (s: SessionItem) => boolean = () => true) {
  const { user } = useAuth();
  const { nav } = useActions();
  const { showToast } = useToast();
  const misfit = Boolean(session && user && (session.learnerId !== user.id || !allowed(session)));
  useEffect(() => {
    if (!misfit || !session) return;
    if (session.hasReview) showToast('You already reviewed this session', 'info');
    nav.replace(`/session/${session.id}`);
  }, [misfit, session, nav, showToast]);
  return misfit;
}

function RequestSentRoute() {
  const { sessionId = '' } = useParams();
  const { nav, openChat } = useActions();
  const { data: session, error } = useHandedOffEntity<SessionItem>(`session:${sessionId}`, () =>
    sessionsApi.getById(sessionId),
  );
  const misfit = useLearnerOnlyRoute(session);
  if (error) return <Page><LoadError message={error} /></Page>;
  return (
    <Page skeleton="form">
      {session && !misfit ? (
        <RequestSentConfirmationScreen
          session={session}
          onMessageMentor={() => openChat(session.mentorId)}
          onViewSessions={() => nav.root(`${tabRoot('sessions')}?sub=PENDING`)}
          onDone={() => nav.root(tabRoot('explore'))}
        />
      ) : (
        <DeferredSkeleton variant="form" />
      )}
    </Page>
  );
}

function RescheduleRoute() {
  const { sessionId = '' } = useParams();
  const { nav } = useActions();
  const { data: session, error } = useHandedOffEntity<SessionItem>(`session:${sessionId}`, () =>
    sessionsApi.getById(sessionId),
  );
  if (error) return <Page><LoadError message={error} /></Page>;
  return (
    <Page skeleton="form">
      {session ? (
        <RescheduleSessionScreen session={session} onBack={() => nav.back()} onUpdated={() => nav.back()} />
      ) : (
        <DeferredSkeleton variant="form" />
      )}
    </Page>
  );
}

function ReviewRoute() {
  const { sessionId = '' } = useParams();
  const { nav } = useActions();
  const { refreshBadges } = useShell();
  const { data: session, error } = useHandedOffEntity<SessionItem>(`session:${sessionId}`, () =>
    sessionsApi.getById(sessionId),
  );
  const misfit = useLearnerOnlyRoute(session, (s) => s.status === 'COMPLETED' && !s.hasReview);
  if (error) return <Page><LoadError message={error} /></Page>;
  return (
    <Page skeleton="form">
      {session && !misfit ? (
        <LeaveReviewScreen
          session={session}
          onBack={() => nav.back()}
          onSubmitted={() => {
            void refreshBadges();
            nav.root(`${tabRoot('sessions')}?sub=COMPLETED`);
          }}
        />
      ) : (
        <DeferredSkeleton variant="form" />
      )}
    </Page>
  );
}

function ChatRoute() {
  const { userId = '' } = useParams();
  const { nav, openSafety } = useActions();
  const { refreshBadges } = useShell();
  return (
    <Page skeleton="chat" scroll={false}>
      <ChatThreadScreen
        otherUserId={userId}
        onBack={() => nav.back(tabRoot('messages'))}
        onOpenSession={(id) => nav.push(`/session/${id}`)}
        onReportUser={(id, name) => openSafety(id, name)}
        onOpenProfile={(id) => nav.push(`/mentor/${id}`)}
        onReadMessages={refreshBadges}
      />
    </Page>
  );
}

function OfferSkillRoute() {
  const { nav } = useActions();
  return (
    <Page skeleton="form">
      <OfferSkillScreen onBack={() => nav.back()} onCreated={(created) => nav.replace(`/skill/${created.id}`)} />
    </Page>
  );
}

/* ───────────────────────────── Shared sub-pages ───────────────────────────── */

const SHARED_ELEMENTS: Record<(typeof SHARED_SUBROUTES)[number], React.ReactElement> = {
  search: <SearchRoute />,
  requests: <CommunityRequestsRoute />,
  circles: <CirclesRoute />,
  notifications: <NotificationsRoute />,
  'session/:sessionId': <SessionDetailRoute />,
  saved: <SavedRoute />,
  'edit-profile': <EditProfileRoute />,
  accessibility: <AccessibilityRoute />,
  learning: <LearningPreferencesRoute />,
  safety: <SafetyRoute />,
  credits: <CreditsRoute />,
};

/* ───────────────────────────── Tab shell ───────────────────────────── */

const TAB_META: Record<MainTab, { label: string; Icon: typeof Compass }> = {
  explore: { label: 'Explore', Icon: Compass },
  sessions: { label: 'Sessions', Icon: CalendarDays },
  messages: { label: 'Messages', Icon: MessageCircle },
  profile: { label: 'Profile', Icon: UserRound },
};

function TabsShell() {
  const location = useLocation();
  const { user } = useAuth();
  const { settings, scaled } = useAccessibility();
  const { unreadMessages, pendingSessions, refreshBadges } = useShell();
  const activeTab = tabFromPath(location.pathname);

  const badgeFor = (tab: MainTab) =>
    tab === 'messages' ? unreadMessages : tab === 'sessions' ? pendingSessions : 0;

  return (
    <IonTabs className="sb-tabs" onIonTabsDidChange={() => void refreshBadges()}>
      <IonRouterOutlet animated={!settings.reduceMotion}>
        <Route path="/tabs/explore" element={<ExploreRoute />} />
        <Route path="/tabs/sessions" element={<SessionsRoute />} />
        <Route path="/tabs/messages" element={<MessagesRoute />} />
        <Route path="/tabs/profile" element={<ProfileRoute />} />
        {TAB_IDS.flatMap((tab) =>
          SHARED_SUBROUTES.map((sub) => (
            <Route key={`${tab}-${sub}`} path={`/tabs/${tab}/${sub}`} element={SHARED_ELEMENTS[sub]} />
          )),
        )}
      </IonRouterOutlet>

      <IonTabBar slot="bottom" className="sb-tabbar">
        {TAB_IDS.map((tab) => {
          const { label, Icon } = TAB_META[tab];
          const badge = badgeFor(tab);
          const selected = activeTab === tab;
          return (
            <IonTabButton
              key={tab}
              tab={tab}
              href={tabRoot(tab)}
              aria-label={badge > 0 ? `${label}, ${badge} new` : label}
              onClick={() => {
                if (selected && location.pathname === tabRoot(tab)) {
                  scrollActiveTabToTop(!settings.reduceMotion);
                }
              }}
            >
              <span className="relative flex items-center justify-center h-7" aria-hidden="true">
                {tab === 'profile' && user ? (
                  <span
                    className="rounded-full"
                    style={{
                      boxShadow: selected ? '0 0 0 2px var(--sb-brand-primary)' : '0 0 0 1px var(--sb-separator)',
                    }}
                  >
                    <Avatar src={user.avatarUrl} name={user.fullName} size={26} />
                  </span>
                ) : (
                  <Icon size={25} strokeWidth={selected ? 2.3 : 1.9} />
                )}
                {badge > 0 && (
                  <span
                    className="absolute -top-1 -right-2.5 min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center text-[11px] font-bold tabular-nums"
                    style={{
                      backgroundColor: settings.highContrast ? '#000000' : '#C8402F',
                      color: '#FFFFFF',
                    }}
                  >
                    {badge > 99 ? '99+' : badge}
                  </span>
                )}
              </span>
              <span
                className="mt-0.5 leading-none"
                style={{
                  // Tab labels do not grow with text size (iOS shows a large-content viewer instead)
                  fontSize: `${Math.min(scaled(11), 12)}px`,
                  fontWeight: selected ? 600 : 500,
                }}
              >
                {label}
              </span>
            </IonTabButton>
          );
        })}
      </IonTabBar>
    </IonTabs>
  );
}

/* ───────────────────────────── Boot ───────────────────────────── */

const AUTH_PATHS = ['/welcome', '/signin', '/signup', '/forgot'];

/** Decides the first URL once auth state is known, before the router mounts. */
function resolveInitialUrl(isAuthenticated: boolean): string {
  const { pathname, search } = window.location;
  const params = new URLSearchParams(search);
  const deepSkill = params.get('skill');
  if (deepSkill) return `/skill/${encodeURIComponent(deepSkill)}`;
  if (pathname === '/' || pathname === '' || pathname === '/tabs' || pathname === '/tabs/') {
    return isAuthenticated ? tabRoot('explore') : '/welcome';
  }
  if (isAuthenticated && AUTH_PATHS.includes(pathname)) return tabRoot('explore');
  return pathname + search;
}

export function RootNavigator() {
  const { isAuthenticated, authReady, login } = useAuth();
  const { settings } = useAccessibility();
  const [splashElapsed, setSplashElapsed] = useState(false);
  const [booted, setBooted] = useState(false);
  const autostartRef = useRef(false);

  // ?autostart=1 signs in the demo account for quick verification
  useEffect(() => {
    if (autostartRef.current || !authReady) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' && !isAuthenticated) {
      autostartRef.current = true;
      void login('mubeen@skillbridge.app', 'SkillBridge123').catch(() => undefined);
    }
  }, [authReady, isAuthenticated, login]);

  useEffect(() => {
    if (booted || !splashElapsed || !authReady) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' && !isAuthenticated) return; // wait for demo login
    const target = resolveInitialUrl(isAuthenticated);
    window.history.replaceState(null, '', target);
    setBooted(true);
  }, [booted, splashElapsed, authReady, isAuthenticated]);

  // Warm lazy chunks so the first push into each area is instant
  useEffect(() => {
    if (!booted) return;
    const timer = window.setTimeout(() => {
      void import('../screens/sessions/SessionScreens');
      void import('../screens/messages/MessageScreens');
      void import('../screens/profile/ProfileScreens');
      void import('../screens/explore/CommunityCirclesScreen');
    }, 800);
    return () => window.clearTimeout(timer);
  }, [booted]);

  if (!booted) {
    return <SplashScreen onFinished={() => setSplashElapsed(true)} />;
  }

  return (
    <IonApp>
      <IonReactRouter>
        <ShellProvider>
          <IonRouterOutlet animated={!settings.reduceMotion}>
            <Route path="/welcome" element={<WelcomeRoute />} />
            <Route path="/signin" element={<SignInRoute />} />
            <Route path="/signup" element={<SignUpRoute />} />
            <Route path="/forgot" element={<ForgotRoute />} />
            <Route path="/onboarding" element={<OnboardingRoute />} />
            <Route path="/skill/:skillId" element={<SkillDetailRoute />} />
            <Route path="/skill/:skillId/request" element={<RequestSessionRoute />} />
            <Route path="/mentor/:mentorId" element={<MentorRoute />} />
            <Route path="/request-sent/:sessionId" element={<RequestSentRoute />} />
            <Route path="/session/:sessionId/reschedule" element={<RescheduleRoute />} />
            <Route path="/session/:sessionId/review" element={<ReviewRoute />} />
            <Route path="/chat/:userId" element={<ChatRoute />} />
            <Route path="/offer" element={<OfferSkillRoute />} />
            {SHARED_SUBROUTES.map((sub) => (
              <Route key={`root-${sub}`} path={`/${sub}`} element={SHARED_ELEMENTS[sub]} />
            ))}
            <Route path="/tabs/*" element={<TabsShell />} />
          </IonRouterOutlet>
        </ShellProvider>
      </IonReactRouter>
    </IonApp>
  );
}
