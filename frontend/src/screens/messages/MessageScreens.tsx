import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bell,
  Bookmark,
  Calendar,
  CheckCheck,
  Flag,
  Search,
  Send,
  Star,
} from 'lucide-react';
import { messagesApi, notificationsApi } from '../../api/endpoints';
import { ApiError } from '../../api/client';
import {
  ChatMessagesSkeleton,
  InboxRowsSkeleton,
  NotificationsRowsSkeleton,
} from '../../components/PageSkeletons';
import {
  AppButton,
  AppText,
  Avatar,
  EmptyState,
  OfflineBanner,
  StatusBadge,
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
import { formatRelativeTime, formatSessionDate } from '../../utils/logic';

/* -------------------------------------------------------------------------- */
/* Screen 18: Messages Inbox                                                  */
/* -------------------------------------------------------------------------- */
export function MessagesInboxScreen({
  onOpenThread,
  onExplore,
}: {
  onOpenThread: (otherUserId: string) => void;
  onExplore: () => void;
}) {
  const { user } = useAuth();
  const { theme, scaled, settings } = useAccessibility();
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadInbox = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await messagesApi.getInbox();
      setConversations(data);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Unable to load messages.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInbox();
  }, [loadInbox]);

  const filtered = conversations.filter((conv) => {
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
      <header
        className="sb-header-glass sticky top-0 z-20 px-4 sm:px-6 pt-3 pb-3"
        style={{
          borderBottom: `${theme.borderWidth}px solid ${theme.borderHairline}`,
        }}
      >
        <div className="max-w-3xl mx-auto flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <AppText variant="screenTitle" as="h1">
              Messages
            </AppText>
            {user && (
              <button
                type="button"
                onClick={() => onOpenThread(user.id)}
                className={`sb-pressable inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-full font-semibold cursor-pointer ${
                  settings.highContrast ? '' : 'sb-glass-pill'
                }`}
                style={{
                  backgroundColor: settings.highContrast ? '#FFFFFF' : undefined,
                  color: theme.inkPrimary,
                  border: settings.highContrast ? '2px solid #000000' : undefined,
                  fontSize: `${scaled(12.5)}px`,
                }}
              >
                <Bookmark size={14} style={{ color: theme.brandPrimary }} aria-hidden="true" />
                <span>Notes (You)</span>
              </button>
            )}
          </div>
          <div className="relative">
            <Search
              size={18}
              className="absolute left-3.5 top-1/2 -translate-y-1/2"
              style={{ color: theme.inkSecondary }}
              aria-hidden="true"
            />
            <input
              type="search"
              aria-label="Search conversations"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search people or skills…"
              className="sb-input w-full pl-11 pr-4"
              style={{ fontSize: `${scaled(14)}px` }}
            />
          </div>
        </div>
      </header>

      {error && <OfflineBanner message={error} onRetry={loadInbox} retrying={loading} />}

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-4">
        {loading ? (
          <InboxRowsSkeleton count={5} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No messages yet"
            description="When you propose a swap or message a mentor, your conversation appears right here."
            actionLabel="Explore Skills"
            onAction={onExplore}
          />
        ) : (
          <div className="sb-card overflow-hidden divide-y" style={{ borderColor: theme.borderHairline }}>
            {filtered.map((conv) => (
              <button
                key={conv.otherUser.id}
                type="button"
                onClick={() => onOpenThread(conv.otherUser.id)}
                className="sb-pressable w-full p-4 flex items-center gap-3.5 text-left cursor-pointer min-h-[78px] transition-colors"
                style={{
                  backgroundColor: conv.unreadCount > 0 ? theme.brandPrimarySoft : theme.bgSurface,
                  borderColor: theme.borderHairline,
                }}
              >
                <div className="relative shrink-0">
                  <Avatar src={conv.otherUser.avatarUrl} name={conv.otherUser.fullName} size={50} />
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
                      {user && conv.otherUser.id === user.id
                        ? `${conv.otherUser.fullName} (You)`
                        : conv.otherUser.fullName}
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
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Screen 19: In-App Chat Thread                                              */
/* -------------------------------------------------------------------------- */
const CHAT_ICEBREAKERS = [
  'Hi! What should I prepare beforehand?',
  'Could we keep live captions enabled?',
  'Excited for our skill swap!',
  'Does our scheduled time still work?',
];

const SELF_NOTE_CHIPS = [
  'To-do for next session: ',
  'Key takeaway to practice: ',
  'Link / resource to remember: ',
  'Questions to ask my mentor: ',
];

export function ChatThreadScreen({
  otherUserId,
  onBack,
  onOpenSession,
  onReportUser,
  onReadMessages,
}: {
  otherUserId: string;
  onBack: () => void;
  onOpenSession: (sessionId: string) => void;
  onReportUser: (userId: string, fullName: string) => void;
  onReadMessages: () => void;
}) {
  const { user } = useAuth();
  const { theme, scaled, settings } = useAccessibility();
  const { showToast } = useToast();
  const [otherUser, setOtherUser] = useState<{ id: string; fullName: string; avatarUrl: string } | null>(null);
  const [session, setSession] = useState<SessionItem | undefined>(undefined);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);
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
  const chipSuggestions = isSelfChat ? SELF_NOTE_CHIPS : CHAT_ICEBREAKERS;

  return (
    <div className="relative h-[100dvh] overflow-hidden flex flex-col" style={{ backgroundColor: theme.bgCanvas }}>
      <TopBar
        title={
          isSelfChat
            ? `${otherUser?.fullName ?? user?.fullName ?? 'Saved Notes'} (You)`
            : (otherUser?.fullName ?? 'Conversation')
        }
        onBack={onBack}
        rightAction={
          otherUser && !isSelfChat ? (
            <button
              type="button"
              onClick={() => onReportUser(otherUser.id, otherUser.fullName)}
              aria-label={`Safety options for ${otherUser.fullName}`}
              className="min-w-[48px] min-h-[48px] flex items-center justify-center rounded-lg cursor-pointer"
              style={{ color: theme.inkSecondary }}
            >
              <Flag size={20} />
            </button>
          ) : undefined
        }
      />

      {session && (
        <div
          className="px-4 sm:px-6 py-2.5"
          style={{
            backgroundColor: theme.brandPrimarySoft,
            borderBottom: `${theme.borderWidth}px solid ${theme.borderHairline}`,
          }}
        >
          <div className="max-w-3xl mx-auto flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-2 min-w-0">
              <Calendar size={17} style={{ color: theme.brandPrimary }} className="shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <div className="font-semibold truncate" style={{ fontSize: `${scaled(13)}px`, color: theme.inkPrimary }}>
                  {session.skillTitle}
                </div>
                <div style={{ fontSize: `${scaled(12)}px`, color: theme.inkSecondary }}>
                  {formatSessionDate(session.scheduledAt)}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge status={session.status} />
              <button
                type="button"
                onClick={() => onOpenSession(session.id)}
                className="min-h-[38px] px-3 rounded-full font-semibold cursor-pointer"
                style={{
                  backgroundColor: theme.bgSurface,
                  color: theme.brandPrimary,
                  border: `${theme.borderWidth}px solid ${theme.brandPrimary}`,
                  fontSize: `${scaled(12)}px`,
                }}
              >
                Details
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 pt-4 pb-36 flex flex-col gap-3 overflow-y-auto">
        {loadError && <OfflineBanner message={loadError} onRetry={() => void loadThread()} />}
        {loading ? (
          <ChatMessagesSkeleton />
        ) : messages.length === 0 ? (
          <div className="my-auto text-center py-8 px-4">
            <AppText variant="body" muted>
              {isSelfChat
                ? 'Message yourself — save to-dos, study notes, links, or reminders for upcoming sessions.'
                : `Say hello to ${otherUser?.fullName ?? 'your community partner'} and share your learning goals or accessibility preferences.`}
            </AppText>
          </div>
        ) : (
          messages.map((msg) => {
            const isMine = msg.senderId === user?.id;
            return (
              <div
                key={msg.id}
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
                    boxShadow: 'var(--sb-shadow-card)',
                    fontSize: `${scaled(15)}px`,
                    lineHeight: 1.45,
                  }}
                >
                  {msg.body}
                </div>
                <span className="mt-1 px-1.5" style={{ fontSize: `${scaled(12)}px`, color: theme.inkSecondary }}>
                  {formatRelativeTime(msg.createdAt)}
                </span>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </main>

      <form
        onSubmit={handleSend}
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20 px-4 sm:px-6 flex flex-col gap-2"
        style={{ paddingBottom: 'calc(env(safe-area-inset-bottom, 0px) + 12px)' }}
      >
        {/* 1-Tap Friendly Icebreaker / Personal Note Chips */}
        {!draft.trim() && (
          <div className="pointer-events-auto max-w-3xl w-full mx-auto flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {chipSuggestions.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => setDraft(chip)}
                className={`sb-pressable shrink-0 min-h-[38px] px-3.5 rounded-full font-medium whitespace-nowrap cursor-pointer ${
                  settings.highContrast ? '' : 'sb-glass-pill'
                }`}
                style={{
                  backgroundColor: settings.highContrast ? '#FFFFFF' : undefined,
                  color: theme.inkPrimary,
                  border: settings.highContrast ? '2px solid #000000' : undefined,
                  fontSize: `${scaled(12)}px`,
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
  const { theme, scaled } = useAccessibility();
  const { showToast } = useToast();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await notificationsApi.list();
      setItems(res.items);
      onCountChanged(res.unreadCount);
    } catch (err) {
      setLoadError(err instanceof ApiError ? err.message : 'Unable to load notifications.');
    } finally {
      setLoading(false);
    }
  }, [onCountChanged]);

  useEffect(() => {
    void loadNotifications();
  }, [loadNotifications]);

  const handleMarkAll = async () => {
    try {
      const res = await notificationsApi.markAllRead();
      setItems((prev) => prev.map((i) => ({ ...i, read: true })));
      onCountChanged(res.unreadCount);
    } catch (err) {
      showToast(err instanceof ApiError ? err.message : 'Unable to mark notifications read.', 'error');
    }
  };

  const handleTap = async (item: NotificationItem) => {
    if (!item.read) {
      try {
        const res = await notificationsApi.markRead(item.id);
        setItems((prev) => prev.map((i) => (i.id === item.id ? { ...i, read: true } : i)));
        onCountChanged(res.unreadCount);
      } catch {
        // Navigate even if mark-read fails transiently
      }
    }
    onNavigateFromNotification(item);
  };

  const today = items.filter((i) => i.group === 'Today');
  const earlier = items.filter((i) => i.group !== 'Today');

  const renderGroup = (label: string, groupItems: NotificationItem[]) => {
    if (!groupItems.length) return null;
    return (
      <section className="flex flex-col gap-2.5">
        <AppText variant="cardTitle" as="h2" muted>
          {label}
        </AppText>
        {groupItems.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => handleTap(item)}
            className="sb-card p-4 flex items-start gap-3 text-left cursor-pointer min-h-[68px]"
            style={{
              backgroundColor: item.read ? theme.bgSurface : theme.brandPrimarySoft,
              border: `${theme.borderWidth}px solid ${item.read ? theme.borderHairline : theme.brandPrimary}`,
            }}
          >
            <div
              className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
              style={{
                backgroundColor: theme.bgSurface,
                border: `${theme.borderWidth}px solid ${theme.borderHairline}`,
                color: theme.brandPrimary,
              }}
            >
              {item.type === 'REVIEW' ? (
                <Star size={18} aria-hidden="true" />
              ) : item.type === 'ACCEPTED' || item.type === 'REMINDER' ? (
                <Calendar size={18} aria-hidden="true" />
              ) : (
                <Bell size={18} aria-hidden="true" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold" style={{ fontSize: `${scaled(14)}px` }}>
                  {item.title}
                </span>
                <span className="shrink-0" style={{ fontSize: `${scaled(12)}px`, color: theme.inkSecondary }}>
                  {formatRelativeTime(item.createdAt)}
                </span>
              </div>
              <AppText variant="body" muted className="mt-0.5">
                {item.subtitle}
              </AppText>
            </div>
          </button>
        ))}
      </section>
    );
  };

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: theme.bgCanvas }}>
      <TopBar
        title="Notifications"
        onBack={onBack}
        rightAction={
          items.some((i) => !i.read) ? (
            <button
              type="button"
              onClick={handleMarkAll}
              className="inline-flex items-center gap-1.5 min-h-[44px] px-3 font-semibold cursor-pointer"
              style={{ color: theme.brandPrimary, fontSize: `${scaled(13)}px` }}
            >
              <CheckCheck size={17} aria-hidden="true" />
              <span>Mark all read</span>
            </button>
          ) : null
        }
      />

      <main className="flex-1 w-full max-w-3xl mx-auto px-4 sm:px-6 py-5 flex flex-col gap-6">
        {loadError && <OfflineBanner message={loadError} onRetry={() => void loadNotifications()} />}
        {loading ? (
          <NotificationsRowsSkeleton count={5} />
        ) : items.length === 0 ? (
          <EmptyState
            title="All caught up"
            description="Session updates, swap requests, and learner reviews will appear here."
          />
        ) : (
          <>
            {renderGroup('Today', today)}
            {renderGroup('Earlier', earlier)}
          </>
        )}
      </main>
    </div>
  );
}
