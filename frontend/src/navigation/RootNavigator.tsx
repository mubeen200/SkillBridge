import React, { useCallback, useEffect, useState } from 'react';
import { messagesApi, notificationsApi, sessionsApi } from '../api/endpoints';
import { BottomTabBar, type MainTab } from '../components/Primitives';
import { useAuth } from '../context/AuthContext';
import {
  ForgotPasswordScreen,
  OnboardingScreen,
  SignInScreen,
  SignUpScreen,
  SplashScreen,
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
import {
  ChatThreadScreen,
  MessagesInboxScreen,
  NotificationsScreen,
} from '../screens/messages/MessageScreens';
import {
  AccessibilitySettingsScreen,
  EditProfileScreen,
  MyProfileScreen,
  SafetyCenterScreen,
  SavedSkillsScreen,
  SkillCreditsScreen,
} from '../screens/profile/ProfileScreens';
import {
  LeaveReviewScreen,
  MySessionsScreen,
  RequestSentConfirmationScreen,
  RequestSessionScreen,
  RescheduleSessionScreen,
  SessionDetailScreen,
} from '../screens/sessions/SessionScreens';
import type { NotificationItem, SessionItem, SkillListing } from '../types/api';

type ScreenRoute =
  | { name: 'Splash' }
  | { name: 'SignIn' }
  | { name: 'SignUp' }
  | { name: 'ForgotPassword' }
  | { name: 'Onboarding'; step: 1 | 2 }
  | { name: 'Tabs'; tab: MainTab; sessionSubTab?: 'PENDING' | 'UPCOMING' | 'COMPLETED' }
  | { name: 'Search'; initialQuery: string }
  | { name: 'SkillDetail'; skillId: string }
  | { name: 'MentorProfile'; mentorId: string }
  | { name: 'CommunityRequests' }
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
  const { isAuthenticated, authReady, login, logout } = useAuth();
  const [stack, setStack] = useState<ScreenRoute[]>([{ name: 'Splash' }]);
  const [filters, setFilters] = useState<ExploreFiltersState>(DEFAULT_FILTERS);
  const [filterModalOpen, setFilterModalOpen] = useState(false);

  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [pendingSessions, setPendingSessions] = useState(0);

  const current = stack[stack.length - 1];

  const push = useCallback((route: ScreenRoute) => {
    setStack((prev) => [...prev, route]);
  }, []);

  const replace = useCallback((route: ScreenRoute) => {
    setStack((prev) => [...prev.slice(0, -1), route]);
  }, []);

  const resetTo = useCallback((route: ScreenRoute) => {
    setStack([route]);
  }, []);

  const pop = useCallback(() => {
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

  // Support ?autostart=1 for rapid demo/verification
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1' && !isAuthenticated) {
      login('mubeen@skillbridge.app', 'SkillBridge123')
        .then(() => resetTo({ name: 'Tabs', tab: 'explore' }))
        .catch(() => resetTo({ name: 'SignIn' }));
    }
  }, [isAuthenticated, login, resetTo]);

  const handleSelectTab = (tab: MainTab) => {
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

  if (current.name === 'Splash') {
    return (
      <SplashScreen
        onFinished={() => {
          if (!authReady) return;
          if (isAuthenticated) {
            resetTo({ name: 'Tabs', tab: 'explore' });
          } else {
            resetTo({ name: 'SignIn' });
          }
        }}
      />
    );
  }

  if (current.name === 'SignIn') {
    return (
      <SignInScreen
        onSuccess={() => resetTo({ name: 'Tabs', tab: 'explore' })}
        onGoSignUp={() => push({ name: 'SignUp' })}
        onGoForgot={() => push({ name: 'ForgotPassword' })}
        onOpenAccessibility={() => push({ name: 'AccessibilitySettings' })}
      />
    );
  }

  if (current.name === 'SignUp') {
    return (
      <SignUpScreen
        onBack={pop}
        onSuccess={() => resetTo({ name: 'Onboarding', step: 1 })}
      />
    );
  }

  if (current.name === 'ForgotPassword') {
    return <ForgotPasswordScreen onBack={pop} />;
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
    return <AccessibilitySettingsScreen onBack={pop} />;
  }

  if (current.name === 'Search') {
    return (
      <ActiveSearchScreen
        initialQuery={current.initialQuery}
        onBack={pop}
        onSelectSkill={(skill) => push({ name: 'SkillDetail', skillId: skill.id })}
        onOpenCommunityRequests={() => push({ name: 'CommunityRequests' })}
      />
    );
  }

  if (current.name === 'SkillDetail') {
    return (
      <SkillDetailScreen
        skillId={current.skillId}
        onBack={pop}
        onOpenMentor={(mentorId) => push({ name: 'MentorProfile', mentorId })}
        onRequestSession={(skill, isSwap) => push({ name: 'RequestSession', skill, isSwap })}
      />
    );
  }

  if (current.name === 'MentorProfile') {
    return (
      <MentorProfileScreen
        mentorId={current.mentorId}
        onBack={pop}
        onSelectSkill={(skill) => push({ name: 'SkillDetail', skillId: skill.id })}
        onMessageMentor={(mentorId) => push({ name: 'ChatThread', otherUserId: mentorId })}
        onReportMentor={(mentorId, mentorName) =>
          push({ name: 'SafetyCenter', targetUserId: mentorId, targetUserName: mentorName })
        }
      />
    );
  }

  if (current.name === 'CommunityRequests') {
    return (
      <CommunityRequestsScreen
        onBack={pop}
        onOpenChat={(otherUserId) => push({ name: 'ChatThread', otherUserId })}
      />
    );
  }

  if (current.name === 'OfferSkill') {
    return (
      <OfferSkillScreen
        onBack={pop}
        onCreated={(created) => replace({ name: 'SkillDetail', skillId: created.id })}
      />
    );
  }

  if (current.name === 'RequestSession') {
    return (
      <RequestSessionScreen
        skill={current.skill}
        initialIsSwap={current.isSwap}
        onBack={pop}
        onSubmitted={(session) => {
          void refreshBadges();
          replace({ name: 'RequestConfirmation', session });
        }}
      />
    );
  }

  if (current.name === 'RequestConfirmation') {
    return (
      <RequestSentConfirmationScreen
        session={current.session}
        onViewSessions={() => resetTo({ name: 'Tabs', tab: 'sessions', sessionSubTab: 'PENDING' })}
        onBackToExplore={() => resetTo({ name: 'Tabs', tab: 'explore' })}
      />
    );
  }

  if (current.name === 'SessionDetail') {
    return (
      <SessionDetailScreen
        sessionId={current.sessionId}
        onBack={pop}
        onOpenChat={(otherUserId) => push({ name: 'ChatThread', otherUserId })}
        onOpenReschedule={(session) => push({ name: 'RescheduleSession', session })}
        onLeaveReview={(session) => push({ name: 'LeaveReview', session })}
        onSessionMutated={() => void refreshBadges()}
      />
    );
  }

  if (current.name === 'RescheduleSession') {
    return (
      <RescheduleSessionScreen
        session={current.session}
        onBack={pop}
        onUpdated={(updated) => replace({ name: 'SessionDetail', sessionId: updated.id })}
      />
    );
  }

  if (current.name === 'LeaveReview') {
    return (
      <LeaveReviewScreen
        session={current.session}
        onBack={pop}
        onSubmitted={() => {
          void refreshBadges();
          resetTo({ name: 'Tabs', tab: 'sessions', sessionSubTab: 'COMPLETED' });
        }}
      />
    );
  }

  if (current.name === 'ChatThread') {
    return (
      <ChatThreadScreen
        otherUserId={current.otherUserId}
        onBack={pop}
        onOpenSession={(sessionId) => push({ name: 'SessionDetail', sessionId })}
        onReportUser={(targetUserId, targetUserName) =>
          push({ name: 'SafetyCenter', targetUserId, targetUserName })
        }
        onReadMessages={() => void refreshBadges()}
      />
    );
  }

  if (current.name === 'Notifications') {
    return (
      <NotificationsScreen
        onBack={pop}
        onNavigateFromNotification={handleNotificationNavigate}
        onCountChanged={setUnreadNotifications}
      />
    );
  }

  if (current.name === 'SavedSkills') {
    return (
      <SavedSkillsScreen
        onBack={pop}
        onSelectSkill={(skill) => push({ name: 'SkillDetail', skillId: skill.id })}
        onExplore={() => resetTo({ name: 'Tabs', tab: 'explore' })}
      />
    );
  }

  if (current.name === 'EditProfile') {
    return (
      <EditProfileScreen
        onBack={pop}
        onOpenOfferSkill={() => push({ name: 'OfferSkill' })}
      />
    );
  }

  if (current.name === 'SafetyCenter') {
    return (
      <SafetyCenterScreen
        targetUserId={current.targetUserId}
        targetUserName={current.targetUserName}
        onBack={pop}
      />
    );
  }

  if (current.name === 'SkillCredits') {
    return <SkillCreditsScreen onBack={pop} />;
  }

  // Main 4-Tab Shell
  const activeTab: MainTab = current.name === 'Tabs' ? current.tab : 'explore';

  return (
    <div className="min-h-screen flex flex-col">
      {activeTab === 'explore' && (
        <ExploreHomeScreen
          filters={filters}
          onChangeFilters={setFilters}
          onOpenFilterModal={() => setFilterModalOpen(true)}
          onOpenSearch={() => push({ name: 'Search', initialQuery: filters.search })}
          onSelectSkill={(skill) => push({ name: 'SkillDetail', skillId: skill.id })}
          onOpenCommunityRequests={() => push({ name: 'CommunityRequests' })}
          onOpenOfferSkill={() => push({ name: 'OfferSkill' })}
          onOpenNotifications={() => push({ name: 'Notifications' })}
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
          onOpenCredits={() => push({ name: 'SkillCredits' })}
          onOpenAccessibility={() => push({ name: 'AccessibilitySettings' })}
          onOpenNotifications={() => push({ name: 'Notifications' })}
          onOpenSafety={() => push({ name: 'SafetyCenter' })}
          onSignOut={() => {
            logout();
            resetTo({ name: 'SignIn' });
          }}
        />
      )}

      <BottomTabBar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        unreadMessages={unreadMessages}
        pendingSessions={pendingSessions}
      />

      {filterModalOpen && (
        <ExploreFilterModal
          filters={filters}
          onApply={setFilters}
          onClose={() => setFilterModalOpen(false)}
        />
      )}
    </div>
  );
}
