import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Award,
  Bell,
  BellRing,
  Calendar,
  CalendarCheck,
  Clock,
  ChevronRight,
  Mail,
  MailOpen,
  MoreHorizontal,
  MessageCircle,
  NotebookPen,
  SquarePen,
  SearchX,
  Send,
  Star,
  WifiOff,
} from 'lucide-react';
import { messagesApi, notificationsApi, safetyApi, sessionsApi } from '../../api/endpoints';
import { useActionMenu, useConfirm } from '../../components/confirm';
import { SwipeRow } from '../../components/SwipeRow';
import { ApiError } from '../../api/client';
import {
  ChatMessagesSkeleton,
  InboxRowsSkeleton,
  NotificationsRowsSkeleton,
} from '../../components/PageSkeletons';
import {
  AppText,
  Avatar,
  EmptyState,
  LargeTitleHeader,
  NavIconButton,
  NavTextButton,
  ListSectionHeader,
  OfflineBanner,
  Portal,
  SearchField,
  TopBar,
} from '../../components/Primitives';
import { useAccessibility } from '../../context/AccessibilityContext';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import type {
  ConversationSummary,
  MessageItem,
  NotificationItem,
  SessionItem,
} from '../../types/api';
import { formatRelativeTime, formatSessionDate, sessionStatusText } from '../../utils/logic';

/* -------------------------------------------------------------------------- */
/* Screen 18: Messages Inbox                                                  */
/* -------------------------------------------------------------------------- */
export function MessagesInboxScreen({
  onOpenThread,
  onExplore,
  onUnreadChanged,
}: {
  onOpenThread: (otherUserId: string) => void;
  onExplore: () => void;
  onUnreadChanged?: () => void;
}) {
  const { user } = useAuth();
  const { theme, scaled, settings } = useAccessibility();
  const { showToast } = useToast();
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [composeOpen, setComposeOpen] = useState(false);
  // Sessions feed both the compose sheet and the "Your sessions" prompts; null = not loaded
  const [sessions, setSessions] = useState<SessionItem[] | null>(null);

  const partners = React.useMemo(() => {
    if (!sessions || !user) return null;
    const seen = new Map<string, { id: string; name: string; avatar: string; skill: string }>();
    for (const s of sessions) {
      const mine = s.mentorId === user.id;
      const id = mine ? s.learnerId : s.mentorId;
      if (id === user.id || seen.has(id)) continue;
      seen.set(id, { id, name: mine ? s.learnerName : s.mentorName, avatar: mine ? s.learnerAvatar : s.mentorAvatar, skill: s.skillTitle });
    }
    return [...seen.values()];
  }, [sessions, user]);

  const openCompose = () => {
    setComposeOpen(true);
  };

  const loadInbox = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [data, sessionList] = await Promise.all([
        messagesApi.getInbox(),
        user ? sessionsApi.list().catch(() => [] as SessionItem[]) : Promise.resolve([] as SessionItem[]),
      ]);
      setConversations(data);
      setSessions(sessionList);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load messages.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadInbox();
  }, [loadInbox]);

  const isNotes = (conv: ConversationSummary) => Boolean(user && conv.otherUser.id === user.id);

  // Swipe right: Read / Unread, like iOS Messages. Optimistic, reverted if the server refuses.
  const toggleRead = async (conv: ConversationSummary) => {
    const read = conv.unreadCount > 0;
    const id = conv.otherUser.id;
    const setCount = (n: number) =>
      setConversations((prev) => prev.map((c) => (c.otherUser.id === id ? { ...c, unreadCount: n } : c)));
    setCount(read ? 0 : 1);
    try {
      const res = await messagesApi.setThreadRead(id, read);
      setCount(res.unreadCount);
      onUnreadChanged?.();
    } catch (err) {
      setCount(conv.unreadCount);
      showToast(err instanceof ApiError ? err.message : 'Unable to update this conversation.', 'error');
    }
  };

  // Active session partners you haven't messaged yet, each with a prompt about that session
  const unmessaged = React.useMemo(() => {
    if (!sessions || !user) return [];
    const talked = new Set(conversations.map((c) => c.otherUser.id));
    const now = Date.now();
    const active = sessions
      .filter(
        (s) =>
          s.status === 'PENDING' ||
          (s.status === 'ACCEPTED' && (new Date(s.scheduledAt).getTime() > now || (s.isSwap && !s.returnCompletedAt))),
      )
      // Confirmed before pending, then soonest first
      .sort(
        (a, b) =>
          Number(a.status !== 'ACCEPTED') - Number(b.status !== 'ACCEPTED') ||
          new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime(),
      );
    const out = new Map<string, { id: string; name: string; avatar: string; skill: string; prompt: string }>();
    for (const s of active) {
      const viewerTeaches = s.mentorId === user.id;
      const id = viewerTeaches ? s.learnerId : s.mentorId;
      if (id === user.id || talked.has(id) || out.has(id)) continue;
      const name = viewerTeaches ? s.learnerName : s.mentorName;
      const first = name.split(' ')[0];
      const upcoming = new Date(s.scheduledAt).getTime() > now;
      // The return half: the requester (learner) teaches the mentor what they offered
      const returnSkill = s.offeredSwapTitle ?? 'their skill';
      const returnWho = viewerTeaches ? `${first} teaches you ${returnSkill}` : `you teach ${first} ${returnSkill}`;
      const returnAt = s.returnScheduledAt ? new Date(s.returnScheduledAt).getTime() : null;
      // The row title names the same half of the swap the prompt is about
      const aboutReturn = s.status !== 'PENDING' && !upcoming;
      const prompt =
        s.status === 'PENDING'
          ? viewerTeaches
            ? `${first} asked to learn this. Ask what they want to focus on.`
            : `Say hello while ${first} looks at your request.`
          : upcoming
            ? `${formatSessionDate(s.scheduledAt)}. Say hi before you meet.`
            : returnAt === null
              ? `Agree on a time when ${returnWho}.`
              : returnAt > now
                ? `${formatSessionDate(s.returnScheduledAt!)}: ${returnWho}.`
                : `Check in about your swap: ${returnWho}.`;
      out.set(id, { id, name, avatar: viewerTeaches ? s.learnerAvatar : s.mentorAvatar, skill: aboutReturn ? s.offeredSwapTitle ?? s.skillTitle : s.skillTitle, prompt });
    }
    return [...out.values()].filter((p) => {
      const q = query.trim().toLowerCase();
      return !q || p.name.toLowerCase().includes(q) || p.skill.toLowerCase().includes(q);
    });
  }, [sessions, conversations, user, query]);
  const filtered = [...conversations].sort((a, b) => Number(isNotes(b)) - Number(isNotes(a))).filter((conv) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      conv.otherUser.fullName.toLowerCase().includes(q) ||
      conv.lastMessage.body.toLowerCase().includes(q) ||
      (conv.session?.skillTitle.toLowerCase().includes(q) ?? false)
    );
  });

  return (
    <div className="flex flex-col flex-1" style={{ backgroundColor: theme.bgCanvas }}>
      <LargeTitleHeader
        title="Messages"
        trailing={
          user ? (
            <NavIconButton onClick={openCompose} ariaLabel="New message">
              <SquarePen size={22} strokeWidth={2} aria-hidden="true" />
            </NavIconButton>
          ) : null
        }
        accessory={
          <SearchField value={query} onChange={setQuery} ariaLabel="Search conversations" />
        }
      />

      {error && <OfflineBanner message={error} onRetry={loadInbox} retrying={loading} />}

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-4">
        {loading ? (
          <InboxRowsSkeleton count={5} />
        ) : conversations.length === 0 && error ? (
          <EmptyState icon={WifiOff}
            title="Couldn't load your messages"
            description="Check your connection, then try again."
            actionLabel="Try again"
            onAction={() => void loadInbox()}
          />
        ) : filtered.length === 0 && unmessaged.length === 0 && query.trim() ? (
          <EmptyState icon={SearchX} title={`No results for "${query.trim()}"`} description="Try a name or a skill." />
        ) : filtered.length === 0 && unmessaged.length === 0 ? (
          <EmptyState icon={MessageCircle}
            title="No messages yet"
            description="When you propose a swap or message a mentor, your conversation appears right here."
            actionLabel="Explore skills"
            onAction={onExplore}
          />
        ) : (
          <div className="flex flex-col gap-6">
          {filtered.length > 0 && (
          <div className="sb-card overflow-hidden divide-y" style={{ borderColor: theme.borderHairline }}>
            {filtered.map((conv) => (
              <SwipeRow
                key={conv.otherUser.id}
                fullSwipeLeading
                style={{ borderColor: theme.borderHairline }}
                leading={
                  // Notes are always read (the server refuses Unread when they never wrote to you)
                  isNotes(conv)
                    ? []
                    : [
                        conv.unreadCount > 0
                          ? { label: 'Read', tone: 'primary', icon: <MailOpen size={20} aria-hidden="true" />, onSelect: () => void toggleRead(conv) }
                          : { label: 'Unread', tone: 'primary', icon: <Mail size={20} aria-hidden="true" />, onSelect: () => void toggleRead(conv) },
                      ]
                }
              >
              <button
                type="button"
                onClick={() => onOpenThread(conv.otherUser.id)}
                className="sb-pressable w-full p-4 flex items-center gap-3.5 text-left cursor-pointer min-h-[78px] transition-colors"
                style={{
                  backgroundColor: theme.bgSurface,
                  borderColor: theme.borderHairline,
                }}
              >
                <div className="relative shrink-0">
                  {isNotes(conv) ? (
                    <span
                      className="w-[50px] h-[50px] rounded-full flex items-center justify-center"
                      style={{
                        backgroundColor: settings.highContrast ? '#FFFFFF' : theme.brandPrimarySoft,
                        color: settings.highContrast ? '#000000' : theme.brandPrimary,
                        border: settings.highContrast ? '2px solid #000000' : 'none',
                      }}
                      aria-hidden="true"
                    >
                      <NotebookPen size={22} />
                    </span>
                  ) : (
                    <Avatar src={conv.otherUser.avatarUrl} name={conv.otherUser.fullName} size={50} />
                  )}
                  {conv.unreadCount > 0 && (
                    <span
                      className="absolute bottom-0 right-0 w-3.5 h-3.5 rounded-full border-2"
                      style={{
                        backgroundColor: theme.brandAccent,
                        borderColor: theme.brandPrimarySoft,
                      }}
                      aria-hidden="true"
                    />
                  )}
                </div>
                <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold truncate" style={{ fontSize: `${scaled(15)}px`, color: theme.inkPrimary }}>
                      {isNotes(conv) ? 'Notes' : conv.otherUser.fullName}
                    </span>
                    <span className="shrink-0 tabular-nums" style={{ fontSize: `${scaled(12)}px`, color: conv.unreadCount > 0 ? theme.brandPrimary : theme.inkSecondary, fontWeight: conv.unreadCount > 0 ? 600 : 400 }}>
                      {formatRelativeTime(conv.lastMessage.createdAt)}
                    </span>
                  </div>

                  {conv.session && (
                    <span
                      className="font-semibold truncate"
                      style={{ color: theme.brandPrimary, fontSize: `${scaled(12.5)}px` }}
                    >
                      {conv.session.skillTitle}
                    </span>
                  )}

                  <div className="flex items-center justify-between gap-2">
                    <p
                      className="truncate"
                      style={{
                        fontSize: `${scaled(13.5)}px`,
                        color: conv.unreadCount > 0 ? theme.inkPrimary : theme.inkSecondary,
                        fontWeight: conv.unreadCount > 0 ? 600 : 400,
                      }}
                    >
                      {conv.lastMessage.body}
                    </p>
                    {conv.unreadCount > 0 && (
                      <span
                        className="min-w-[20px] h-[20px] px-1.5 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0"
                        style={{ backgroundColor: theme.brandAccent, color: '#FFFFFF' }}
                      >
                        {conv.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </button>
              </SwipeRow>
            ))}
          </div>
          )}

          {unmessaged.length > 0 && (
            <section className="flex flex-col gap-2" aria-labelledby="session-partners-title">
              <ListSectionHeader id="session-partners-title">Your sessions</ListSectionHeader>
              <div className="sb-card overflow-hidden">
                {unmessaged.map((p, idx) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onOpenThread(p.id)}
                    aria-label={`Message ${p.name} about ${p.skill}`}
                    className="sb-pressable w-full p-4 flex items-center gap-3.5 text-left cursor-pointer min-h-[78px]"
                    style={{ borderTop: idx ? `${theme.borderWidth}px solid ${theme.borderHairline}` : undefined }}
                  >
                    <Avatar src={p.avatar} name={p.name} size={50} />
                    <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                      <span className="font-semibold truncate" style={{ fontSize: `${scaled(15)}px`, color: theme.inkPrimary }}>
                        {p.name}
                      </span>
                      <span className="font-semibold truncate" style={{ color: theme.brandPrimary, fontSize: `${scaled(12.5)}px` }}>
                        {p.skill}
                      </span>
                      <span style={{ fontSize: `${scaled(13.5)}px`, color: theme.inkSecondary }}>{p.prompt}</span>
                    </div>
                    <ChevronRight size={20} className="shrink-0" style={{ color: theme.inkSecondary }} aria-hidden="true" />
                  </button>
                ))}
              </div>
            </section>
          )}
          </div>
        )}
      </main>

      {composeOpen && (
        <Portal>
          <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/40" onClick={() => setComposeOpen(false)}>
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="compose-title"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg max-h-[80vh] overflow-y-auto rounded-t-3xl px-4 pt-2 pb-safe flex flex-col gap-3"
              style={{ backgroundColor: theme.mode === 'dark' ? theme.bgSurface : theme.bgCanvas, border: settings.highContrast ? '2px solid #000000' : 'none' }}
            >
              <div className="relative flex items-center justify-center min-h-[44px]">
                <span className="absolute left-0">
                  <NavTextButton onClick={() => setComposeOpen(false)}>Cancel</NavTextButton>
                </span>
                <h2 id="compose-title" className="font-semibold" style={{ fontSize: `${Math.min(scaled(17), 21)}px` }}>
                  New Message
                </h2>
              </div>
              <ul className="rounded-2xl overflow-hidden mb-4" style={{ backgroundColor: theme.mode === 'dark' ? theme.bgSubtle : theme.bgSurface, border: settings.highContrast ? '2px solid #000000' : 'none' }}>
                {user && (
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        setComposeOpen(false);
                        onOpenThread(user.id);
                      }}
                      className="sb-pressable w-full min-h-[56px] px-4 flex items-center gap-3 text-left cursor-pointer"
                    >
                      <NotebookPen size={22} style={{ color: settings.highContrast ? '#000000' : theme.brandPrimary }} aria-hidden="true" />
                      <span className="flex-1 font-medium" style={{ fontSize: `${scaled(16)}px` }}>Notes</span>
                    </button>
                  </li>
                )}
                {partners === null ? (
                  <li className="px-4 py-3" style={{ fontSize: `${scaled(14)}px`, color: theme.inkSecondary }}>Loading people…</li>
                ) : partners.length === 0 ? (
                  <li className="px-4 py-3" style={{ fontSize: `${scaled(14)}px`, color: theme.inkSecondary, borderTop: `${settings.highContrast ? 2 : 0.5}px solid ${settings.highContrast ? '#000000' : theme.borderHairline}` }}>
                    People you swap or book with show up here. To reach a mentor first, open their skill and tap their name.
                  </li>
                ) : (
                  partners.map((p) => (
                    <li key={p.id} style={{ borderTop: `${settings.highContrast ? 2 : 0.5}px solid ${settings.highContrast ? '#000000' : theme.borderHairline}` }}>
                      <button
                        type="button"
                        onClick={() => {
                          setComposeOpen(false);
                          onOpenThread(p.id);
                        }}
                        className="sb-pressable w-full min-h-[60px] px-4 py-2 flex items-center gap-3 text-left cursor-pointer"
                      >
                        <Avatar src={p.avatar} name={p.name} size={36} />
                        <span className="flex-1 min-w-0 flex flex-col">
                          <span className="font-medium" style={{ fontSize: `${scaled(16)}px` }}>{p.name}</span>
                          <span style={{ fontSize: `${scaled(13)}px`, color: theme.inkSecondary }}>{p.skill}</span>
                        </span>
                      </button>
                    </li>
                  ))
                )}
              </ul>
            </div>
          </div>
        </Portal>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Screen 19: In-App Chat Thread                                              */
/* -------------------------------------------------------------------------- */
const LEARNER_ICEBREAKERS = [
  'Hi! What should I prepare beforehand?',
  'Could we keep live captions on?',
  'Does our time still work for you?',
];

// After a session has ended, scheduling questions no longer fit
const AFTER_SESSION_CHIPS = [
  'Thank you for the session!',
  'Want to swap again sometime?',
  'Here is what I will practise next:',
];

const TEACHER_ICEBREAKERS = [
  "Hi! What would you like to focus on?",
  'Anything I should know about how you like to learn?',
  "Here's what to have ready before we start:",
];

const SELF_NOTE_CHIPS = [
  'To-do for next session: ',
  'Key takeaway to practise: ',
  'Link / resource to remember: ',
  'Questions to ask my mentor: ',
];

export function ChatThreadScreen({
  otherUserId,
  onBack,
  onOpenSession,
  onReportUser,
  onReadMessages,
  onOpenProfile,
}: {
  otherUserId: string;
  onBack: () => void;
  onOpenSession: (sessionId: string) => void;
  onReportUser: (userId: string, fullName: string) => void;
  onReadMessages: () => void;
  onOpenProfile?: (userId: string) => void;
}) {
  const { user } = useAuth();
  const { theme, scaled, settings } = useAccessibility();
  const { showToast } = useToast();
  const openMenu = useActionMenu();
  const confirm = useConfirm();
  // "…" opens a menu, as in iOS Messages; reporting is one choice in it, never the default
  const openSafetyMenu = (id: string, fullName: string) => {
    const first = fullName.split(' ')[0];
    openMenu(fullName, [
      ...(onOpenProfile ? [{ text: 'View profile', onSelect: () => onOpenProfile(id) }] : []),
      // The same action as swiping right on the inbox row; leave so the open thread doesn't read it again
      ...(messages.some((m) => m.senderId === id)
        ? [
            {
              text: 'Mark as Unread',
              onSelect: async () => {
                try {
                  await messagesApi.setThreadRead(id, false);
                  onReadMessagesRef.current();
                  onBack();
                } catch (err) {
                  showToast(err instanceof ApiError ? err.message : 'Unable to mark as unread.', 'error');
                }
              },
            },
          ]
        : []),
      {
        text: `Block ${first}`,
        destructive: true,
        onSelect: async () => {
          const ok = await confirm({
            header: `Block ${fullName}?`,
            message: "They won't be able to message you or request sessions. You can unblock them in Safety & Privacy.",
            confirmLabel: 'Block',
            destructive: true,
          });
          if (!ok) return;
          try {
            await safetyApi.blockUser(id);
            showToast(`${first} is blocked`, 'info');
            onBack();
          } catch (err) {
            showToast(err instanceof ApiError ? err.message : 'Unable to block.', 'error');
          }
        },
      },
      { text: `Report ${first}…`, destructive: true, onSelect: () => onReportUser(id, fullName) },
    ]);
  };
  const [otherUser, setOtherUser] = useState<{ id: string; fullName: string; avatarUrl: string } | null>(null);
  const [session, setSession] = useState<SessionItem | undefined>(undefined);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  // The composer floats over the thread and grows with chips and text size; pad the thread by its real height
  const composerRef = useRef<HTMLFormElement>(null);
  const [composerHeight, setComposerHeight] = useState(144);
  useEffect(() => {
    const el = composerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([entry]) => setComposerHeight(Math.ceil(entry.target.getBoundingClientRect().height)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const initialScrolledRef = useRef(false);
  const onReadMessagesRef = useRef(onReadMessages);
  onReadMessagesRef.current = onReadMessages;

  const loadThread = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await messagesApi.getThread(otherUserId);
      setOtherUser(data.otherUser);
      setSession(data.session);
      setMessages(data.messages);
      onReadMessagesRef.current();
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : 'Unable to load conversation.');
    } finally {
      setLoading(false);
    }
  }, [otherUserId]);

  useEffect(() => {
    initialScrolledRef.current = false;
    void loadThread();
    const timer = window.setInterval(async () => {
      // Don't poll while the app is in the background
      if (document.visibilityState !== 'visible') return;
      try {
        const data = await messagesApi.getThread(otherUserId);
        setMessages((prev) => (prev.length !== data.messages.length ? data.messages : prev));
      } catch {
        // Ignore transient polling errors
      }
    }, 3000);
    return () => window.clearInterval(timer);
  }, [loadThread, otherUserId]);

  useEffect(() => {
    if (messages.length === 0) return;
    const behavior: ScrollBehavior =
      initialScrolledRef.current && !settings.reduceMotion ? 'smooth' : 'auto';
    bottomRef.current?.scrollIntoView({ behavior, block: 'end' });
    initialScrolledRef.current = true;
  }, [messages.length, settings.reduceMotion]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed || sending) return;
    setSending(true);
    try {
      const sent = await messagesApi.send({
        receiverId: otherUserId,
        sessionId: session?.id,
        body: trimmed,
      });
      setMessages((prev) => [...prev, sent]);
      setDraft('');
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to send message.', 'error');
    } finally {
      setSending(false);
    }
  };

  const isSelfChat = Boolean(user && otherUserId === user.id);
  // In a session thread you are the teacher when you are its mentor
  const youTeach = Boolean(session && user && session.mentorId === user.id);
  const sessionOver = Boolean(
    session && (session.status === 'COMPLETED' || new Date(session.scheduledAt).getTime() + session.durationMins * 60_000 < Date.now()),
  );
  const chipSuggestions = isSelfChat
    ? SELF_NOTE_CHIPS
    : sessionOver
      ? AFTER_SESSION_CHIPS
      : youTeach
        ? TEACHER_ICEBREAKERS
        : LEARNER_ICEBREAKERS;

  return (
    <div className="relative h-[100dvh] overflow-hidden flex flex-col" style={{ backgroundColor: theme.bgCanvas }}>
      <TopBar
        title={
          isSelfChat
            ? 'Notes'
            : (otherUser?.fullName ?? 'Conversation')
        }
        onBack={onBack}
        rightAction={
          otherUser && !isSelfChat ? (
            <button
              type="button"
              onClick={() => openSafetyMenu(otherUser.id, otherUser.fullName)}
              aria-label={`More options for ${otherUser.fullName}`}
              className="min-w-[48px] min-h-[48px] flex items-center justify-center rounded-lg cursor-pointer"
              style={{ color: theme.inkSecondary }}
            >
              <MoreHorizontal size={22} aria-hidden="true" />
            </button>
          ) : undefined
        }
      />

      {session && (
        <button
          type="button"
          onClick={() => onOpenSession(session.id)}
          aria-label={`Session details: ${session.skillTitle}, ${formatSessionDate(session.scheduledAt)}, ${sessionStatusText(session, user?.id).label}`}
          className="sb-pressable w-full text-left px-4 sm:px-6 py-2.5 cursor-pointer"
          style={{
            backgroundColor: theme.bgSurface,
            borderBottom: `${settings.highContrast ? 2 : 0.5}px solid ${settings.highContrast ? '#000000' : theme.borderHairline}`,
          }}
        >
          <div className="max-w-3xl mx-auto flex items-center gap-3">
            <Calendar size={18} style={{ color: theme.brandPrimary }} className="shrink-0" aria-hidden="true" />
            <div className="flex-1 min-w-0">
              <div className="font-semibold truncate" style={{ fontSize: `${scaled(15)}px`, color: theme.inkPrimary }}>
                {session.skillTitle}
              </div>
              <div className="truncate" style={{ fontSize: `${scaled(13)}px`, color: theme.inkSecondary }}>
                {formatSessionDate(session.scheduledAt)} · {sessionStatusText(session, user?.id).label}
              </div>
            </div>
            <ChevronRight size={18} className="shrink-0" style={{ color: theme.inkSecondary }} aria-hidden="true" />
          </div>
        </button>
      )}

      <main
        className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 pt-4 flex flex-col gap-3 overflow-y-auto"
        style={{ paddingBottom: composerHeight + 16 }}
      >
        {loadError && <OfflineBanner message={loadError} onRetry={() => void loadThread()} />}
        {loading ? (
          <ChatMessagesSkeleton />
        ) : messages.length === 0 ? (
          <div className="mt-auto text-center pt-8 pb-2 px-4">
            <AppText variant="body" muted>
              {isSelfChat
                ? 'Message yourself — save to-dos, study notes, links, or reminders for upcoming sessions.'
                : `Say hello to ${otherUser?.fullName ?? 'your community partner'} and share your learning goals or accessibility preferences.`}
            </AppText>
          </div>
        ) : (
          messages.map((msg, idx) => {
            const isMine = msg.senderId === user?.id;
            const prev = messages[idx - 1];
            const at = new Date(msg.createdAt);
            // iMessage-style centred timestamp when the day changes or after a 1-hour gap
            const showStamp =
              !prev ||
              new Date(prev.createdAt).toDateString() !== at.toDateString() ||
              at.getTime() - new Date(prev.createdAt).getTime() > 60 * 60_000;
            const sameSenderAsPrev = prev && prev.senderId === msg.senderId && !showStamp;
            const isToday = at.toDateString() === new Date().toDateString();
            const stamp = `${isToday ? 'Today' : at.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })} ${at.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })}`;
            return (
              <React.Fragment key={msg.id}>
              {showStamp && (
                <div
                  className="self-center pt-3 pb-1 font-medium"
                  style={{ fontSize: `${scaled(12)}px`, color: theme.inkSecondary }}
                >
                  {stamp}
                </div>
              )}
              <div
                style={sameSenderAsPrev ? { marginTop: '-6px' } : undefined}
                className={`flex flex-col max-w-[82%] sm:max-w-[70%] ${
                  isMine ? 'self-end items-end' : 'self-start items-start'
                }`}
              >
                <div
                  className={`px-4 py-2.5 ${
                    isMine ? 'rounded-2xl rounded-br-sm' : 'rounded-2xl rounded-bl-sm'
                  }`}
                  style={{
                    backgroundColor: isMine ? theme.brandPrimary : theme.bgSurface,
                    color: isMine ? theme.brandPrimaryInk : theme.inkPrimary,
                    border: isMine
                      ? `${theme.borderWidth}px solid ${theme.brandPrimary}`
                      : `${theme.borderWidth}px solid ${theme.borderHairline}`,
                    fontSize: `${scaled(16)}px`,
                    lineHeight: 1.45,
                  }}
                >
                  {msg.body}
                </div>
              </div>
              </React.Fragment>
            );
          })
        )}
        <div ref={bottomRef} />
      </main>

      <form
        ref={composerRef}
        onSubmit={handleSend}
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20 px-4 sm:px-6 flex flex-col gap-2"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)' }}
      >
        {/* 1-Tap Friendly Icebreaker / Personal Note Chips */}
        {!draft.trim() && (isSelfChat || messages.length === 0) && (
          <div className="pointer-events-auto max-w-3xl w-full mx-auto flex flex-wrap justify-center gap-1.5">
            {chipSuggestions.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => setDraft(chip)}
                className={`sb-pressable max-w-full min-h-[38px] px-3.5 py-1.5 rounded-[19px] font-medium text-center leading-snug cursor-pointer ${
                  settings.highContrast ? '' : 'sb-glass-pill'
                }`}
                style={{
                  backgroundColor: settings.highContrast ? '#FFFFFF' : undefined,
                  color: theme.inkPrimary,
                  border: settings.highContrast ? '2px solid #000000' : undefined,
                  fontSize: `${Math.min(scaled(14), 18)}px`,
                }}
              >
                {chip}
              </button>
            ))}
          </div>
        )}

        {/* Floating Liquid Glass Message Composer Dock (Solid in High-Contrast) */}
        <div
          className={`pointer-events-auto max-w-3xl w-full mx-auto flex items-center gap-2 rounded-full p-1.5 pl-4 ${
            settings.highContrast ? '' : 'sb-liquid-glass'
          }`}
          style={
            settings.highContrast
              ? {
                  backgroundColor: '#FFFFFF',
                  border: '2px solid #000000',
                }
              : undefined
          }
        >
          <input
            type="text"
            aria-label="Write a message"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Message…"
            className="flex-1 min-w-0 bg-transparent outline-none py-2"
            style={{
              color: theme.inkPrimary,
              fontSize: `${scaled(15)}px`,
            }}
          />
          <button
            type="submit"
            disabled={!draft.trim() || sending}
            aria-label="Send message"
            className="sb-pressable min-w-[42px] h-[42px] px-3.5 rounded-full font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer disabled:opacity-45 transition-opacity"
            style={{
              backgroundColor: theme.brandPrimary,
              color: theme.brandPrimaryInk,
              border: settings.highContrast ? '2px solid #000000' : 'none',
            }}
          >
            <Send size={17} aria-hidden="true" />
            <span className="hidden sm:inline text-sm">Send</span>
          </button>
        </div>
      </form>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Screen 20: Notifications Feed                                              */
/* -------------------------------------------------------------------------- */
export function NotificationsScreen({
  onBack,
  onNavigateFromNotification,
  onCountChanged,
}: {
  onBack: () => void;
  onNavigateFromNotification: (item: NotificationItem) => void;
  onCountChanged: (unreadCount: number) => void;
}) {
  const { theme, scaled, settings } = useAccessibility();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  // Rows that were unread when this visit began. Viewing Activity clears them on the
  // server (and the badge), but they stay under "New" with their dot until you leave.
  const [newIds, setNewIds] = useState<Set<string>>(() => new Set());

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await notificationsApi.list();
      const unread = res.items.filter((i) => !i.read).map((i) => i.id);
      setNewIds((prev) => new Set([...prev, ...unread]));
      setItems(res.items.map((i) => ({ ...i, read: true })));
      onCountChanged(res.unreadCount);
      if (unread.length) {
        try {
          const cleared = await notificationsApi.markAllRead();
          onCountChanged(cleared.unreadCount);
        } catch {
          // The badge catches up on the next refresh
        }
      }
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : 'Unable to load notifications.');
    } finally {
      setLoading(false);
    }
  }, [onCountChanged]);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  const handleTap = (item: NotificationItem) => {
    onNavigateFromNotification(item);
  };

  // "New" first (unread when you arrived), then by age like iOS: Today, This Week, Earlier
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const weekAgo = startOfToday.getTime() - 6 * 86_400_000;
  const at = (i: NotificationItem) => new Date(i.createdAt).getTime();
  const fresh = items.filter((i) => newIds.has(i.id));
  const seen = items.filter((i) => !newIds.has(i.id));
  const today = seen.filter((i) => at(i) >= startOfToday.getTime());
  const thisWeek = seen.filter((i) => at(i) < startOfToday.getTime() && at(i) >= weekAgo);
  const earlier = seen.filter((i) => at(i) < weekAgo);
  const isNew = (i: NotificationItem) => newIds.has(i.id);
  // Older rows were stored with instructions in the text; the row itself is the action
  const cleanSubtitle = (text: string) => text.replace(/\s*[•·—-]?\s*Tap to [^.]*\.?\s*$/i, '').trim();
  const iconFor = (item: NotificationItem) =>
    item.type === 'REVIEW'
      ? Star
      : item.type === 'ACCEPTED'
        ? CalendarCheck
        : item.type === 'REQUEST'
          ? ArrowLeftRight
          : item.type === 'REMINDER'
            ? Clock
            : item.targetRoute === 'messages'
              ? MessageCircle
              : item.targetRoute === 'credits'
                ? Award
                : Bell;

  const renderGroup = (label: string, groupItems: NotificationItem[]) => {
    if (!groupItems.length) return null;
    return (
      <section className="flex flex-col gap-2">
        <h2 className="px-1 font-semibold" style={{ fontSize: `${scaled(15)}px`, color: theme.inkSecondary }}>
          {label}
        </h2>
        <div className="sb-card overflow-hidden">
        {groupItems.map((item, idx) => (
          <button
            key={item.id}
            type="button"
            onClick={() => handleTap(item)}
            aria-label={`${isNew(item) ? 'New. ' : ''}${item.title.replace(/!+$/, '')}. ${cleanSubtitle(item.subtitle)}`}
            className="sb-pressable w-full px-4 py-3 flex items-start gap-3 text-left cursor-pointer min-h-[64px]"
            style={{ borderTop: idx > 0 ? `${theme.borderWidth}px solid ${theme.borderHairline}` : undefined }}
          >
            {(() => {
              const Icon = iconFor(item);
              return (
                <div
                  className="relative w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                  style={{
                    backgroundColor: theme.brandPrimarySoft,
                    color: theme.brandPrimary,
                    border: settings.highContrast ? '2px solid #000000' : 'none',
                  }}
                  aria-hidden="true"
                >
                  <Icon size={18} />
                  {isNew(item) && (
                    <span
                      className="absolute -top-0.5 -left-0.5 w-3 h-3 rounded-full"
                      style={{ backgroundColor: theme.brandPrimary, border: `2px solid ${theme.bgSurface}` }}
                    />
                  )}
                </div>
              );
            })()}
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline justify-between gap-2">
                <span className={isNew(item) ? 'font-semibold' : 'font-medium'} style={{ fontSize: `${scaled(15)}px` }}>
                  {item.title.replace(/!+$/, '')}
                </span>
                <span className="shrink-0" style={{ fontSize: `${scaled(13)}px`, color: theme.inkSecondary }}>
                  {formatRelativeTime(item.createdAt)}
                </span>
              </div>
              {cleanSubtitle(item.subtitle) && (
                <p className="mt-0.5" style={{ fontSize: `${scaled(14)}px`, color: theme.inkSecondary }}>
                  {cleanSubtitle(item.subtitle)}
                </p>
              )}
            </div>
          </button>
        ))}
        </div>
      </section>
    );
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: theme.bgCanvas }}>
      <TopBar
        title="Activity"
        onBack={onBack}
      />

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-5 flex flex-col gap-6">
        {loadError && <OfflineBanner message={loadError} onRetry={() => void loadNotifications()} />}
        {loading ? (
          <NotificationsRowsSkeleton count={5} />
        ) : items.length === 0 ? (
          <EmptyState icon={BellRing}
            title="All caught up"
            description="Session updates, swap requests, and learner reviews will appear here."
          />
        ) : (
          <>
            {renderGroup('New', fresh)}
            {renderGroup('Today', today)}
            {renderGroup('This Week', thisWeek)}
            {renderGroup('Earlier', earlier)}
          </>
        )}
      </main>
    </div>
  );
}
