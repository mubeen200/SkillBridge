import React, { useEffect, useState } from 'react';

export type PageSkeletonVariant =
  | 'explore'
  | 'skillDetail'
  | 'mentorProfile'
  | 'circles'
  | 'sessions'
  | 'sessionDetail'
  | 'inbox'
  | 'chat'
  | 'notifications'
  | 'profile'
  | 'credits'
  | 'saved'
  | 'form';

/**
 * Delays showing a Suspense fallback by `delayMs` so already-fast chunk loads
 * never flash a loading state — only renders the custom skeleton when loading
 * actually takes noticeable time.
 */
export function DeferredSkeleton({
  variant,
  delayMs = 110,
}: {
  variant: PageSkeletonVariant;
  delayMs?: number;
}) {
  const [visible, setVisible] = useState(delayMs <= 0);

  useEffect(() => {
    if (delayMs <= 0) return;
    const timer = window.setTimeout(() => setVisible(true), delayMs);
    return () => window.clearTimeout(timer);
  }, [delayMs]);

  if (!visible) {
    return <div className="min-h-full w-full" aria-busy="true" />;
  }

  return <PageSkeleton variant={variant} />;
}

function SkeletonTopBar({ showAction = false }: { showAction?: boolean }) {
  return (
    <div
      className="sticky top-0 z-10 px-4 sm:px-6 py-3 flex items-center justify-between gap-3"
      style={{
        backgroundColor: 'var(--sb-canvas)',
        borderBottom: 'var(--sb-border-width) solid var(--sb-border)',
      }}
    >
      <div className="flex items-center gap-3">
        <div className="sb-skeleton w-8 h-8 rounded-full" />
        <div className="sb-skeleton h-6 w-36 rounded-lg" />
      </div>
      {showAction && <div className="sb-skeleton h-9 w-24 rounded-full" />}
    </div>
  );
}

export function CirclesListSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="flex flex-col gap-3.5" aria-busy="true" aria-label="Loading community circles">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="sb-card p-4 sm:p-5 flex flex-col gap-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="sb-skeleton h-5 w-16 rounded-full" />
              <div className="sb-skeleton h-4 w-24 rounded-md" />
            </div>
            <div className="sb-skeleton h-4 w-16 rounded-md" />
          </div>
          <div className="flex flex-col gap-2">
            <div className="sb-skeleton h-5 w-3/4 rounded-md" />
            <div className="sb-skeleton h-3.5 w-full rounded-md" />
            <div className="sb-skeleton h-3.5 w-5/6 rounded-md" />
          </div>
          <div className="sb-skeleton h-1.5 w-full rounded-full" />
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="sb-skeleton w-7 h-7 rounded-full" />
              <div className="sb-skeleton h-3.5 w-28 rounded-md" />
            </div>
            <div className="sb-skeleton h-3.5 w-24 rounded-md" />
          </div>
          <div className="flex items-center gap-2 pt-2">
            <div className="sb-skeleton h-10 flex-1 rounded-full" />
            <div className="sb-skeleton h-10 w-24 rounded-full" />
            <div className="sb-skeleton h-10 w-20 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SessionsCardsSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="flex flex-col gap-3.5" aria-busy="true" aria-label="Loading sessions">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="sb-card p-4 flex flex-col gap-3.5">
          <div className="flex items-start gap-3.5">
            <div className="sb-skeleton w-14 h-16 rounded-2xl shrink-0" />
            <div className="flex-1 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <div className="sb-skeleton h-5 w-20 rounded-full" />
                <div className="sb-skeleton h-4 w-16 rounded-md" />
              </div>
              <div className="sb-skeleton h-5 w-4/5 rounded-md" />
              <div className="flex items-center gap-2">
                <div className="sb-skeleton w-6 h-6 rounded-full" />
                <div className="sb-skeleton h-3.5 w-32 rounded-md" />
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2 pt-1">
            <div className="sb-skeleton h-10 flex-1 rounded-full" />
            <div className="sb-skeleton h-10 w-24 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function InboxRowsSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="flex flex-col divide-y" style={{ borderColor: 'var(--sb-border)' }} aria-busy="true">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="py-3.5 px-1 flex items-center gap-3.5">
          <div className="sb-skeleton w-12 h-12 rounded-full shrink-0" />
          <div className="flex-1 min-w-0 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <div className="sb-skeleton h-4 w-32 rounded-md" />
              <div className="sb-skeleton h-3 w-12 rounded-md" />
            </div>
            <div className="sb-skeleton h-3.5 w-4/5 rounded-md" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function NotificationsRowsSkeleton({ count = 5 }: { count?: number }) {
  return (
    <div className="flex flex-col gap-2.5" aria-busy="true">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="sb-card p-4 flex items-start gap-3">
          <div className="sb-skeleton w-10 h-10 rounded-full shrink-0" />
          <div className="flex-1 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <div className="sb-skeleton h-4 w-2/5 rounded-md" />
              <div className="sb-skeleton h-3 w-14 rounded-md" />
            </div>
            <div className="sb-skeleton h-3.5 w-11/12 rounded-md" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function ChatMessagesSkeleton() {
  return (
    <div className="flex flex-col gap-3 py-4 px-4" aria-busy="true">
      <div className="flex justify-start">
        <div className="sb-skeleton h-12 w-3/5 rounded-2xl rounded-bl-sm" />
      </div>
      <div className="flex justify-end">
        <div className="sb-skeleton h-10 w-1/2 rounded-2xl rounded-br-sm" />
      </div>
      <div className="flex justify-start">
        <div className="sb-skeleton h-16 w-2/3 rounded-2xl rounded-bl-sm" />
      </div>
      <div className="flex justify-end">
        <div className="sb-skeleton h-11 w-2/5 rounded-2xl rounded-br-sm" />
      </div>
    </div>
  );
}

export function PageSkeleton({ variant }: { variant: PageSkeletonVariant }) {
  if (variant === 'chat') {
    return (
      <div
        className="h-[100dvh] flex flex-col overflow-hidden"
        style={{ backgroundColor: 'var(--sb-canvas)' }}
        aria-busy="true"
      >
        <div
          className="px-4 py-3 flex items-center gap-3"
          style={{ borderBottom: 'var(--sb-border-width) solid var(--sb-border)' }}
        >
          <div className="sb-skeleton w-8 h-8 rounded-full" />
          <div className="sb-skeleton w-10 h-10 rounded-full" />
          <div className="flex flex-col gap-1.5">
            <div className="sb-skeleton h-4 w-28 rounded-md" />
            <div className="sb-skeleton h-3 w-20 rounded-md" />
          </div>
        </div>
        <div className="flex-1 overflow-hidden">
          <ChatMessagesSkeleton />
        </div>
        <div
          className="p-3 flex items-center gap-2"
          style={{ borderTop: 'var(--sb-border-width) solid var(--sb-border)' }}
        >
          <div className="sb-skeleton h-11 flex-1 rounded-full" />
          <div className="sb-skeleton w-11 h-11 rounded-full" />
        </div>
      </div>
    );
  }

  if (variant === 'skillDetail') {
    return (
      <div className="min-h-screen flex flex-col" style={{ backgroundColor: 'var(--sb-canvas)' }} aria-busy="true">
        <div className="sb-skeleton w-full h-64 rounded-none" />
        <div className="max-w-3xl w-full mx-auto px-4 sm:px-6 py-5 flex flex-col gap-4">
          <div className="flex gap-2">
            <div className="sb-skeleton h-6 w-20 rounded-full" />
            <div className="sb-skeleton h-6 w-24 rounded-full" />
          </div>
          <div className="sb-skeleton h-7 w-4/5 rounded-lg" />
          <div className="sb-card p-4 flex items-center gap-3">
            <div className="sb-skeleton w-12 h-12 rounded-full" />
            <div className="flex-1 flex flex-col gap-2">
              <div className="sb-skeleton h-4 w-36 rounded-md" />
              <div className="sb-skeleton h-3 w-24 rounded-md" />
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <div className="sb-skeleton h-4 w-full rounded-md" />
            <div className="sb-skeleton h-4 w-11/12 rounded-md" />
            <div className="sb-skeleton h-4 w-3/4 rounded-md" />
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'circles') {
    return (
      <div className="min-h-full flex flex-col" style={{ backgroundColor: 'var(--sb-canvas)' }} aria-busy="true">
        <SkeletonTopBar showAction />
        <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-4 flex flex-col gap-4">
          <div className="sb-skeleton h-12 w-full rounded-2xl" />
          <div className="flex items-center gap-2">
            <div className="sb-skeleton h-12 flex-1 rounded-[14px]" />
            <div className="sb-skeleton h-12 w-28 rounded-[14px]" />
          </div>
          <div className="flex gap-2 overflow-hidden">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="sb-skeleton h-9 w-20 rounded-full shrink-0" />
            ))}
          </div>
          <CirclesListSkeleton count={2} />
        </div>
      </div>
    );
  }

  if (variant === 'sessions') {
    return (
      <div className="min-h-full flex flex-col" style={{ backgroundColor: 'var(--sb-canvas)' }} aria-busy="true">
        <SkeletonTopBar />
        <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-4 flex flex-col gap-4">
          <div className="sb-skeleton h-12 w-full rounded-2xl" />
          <SessionsCardsSkeleton count={3} />
        </div>
      </div>
    );
  }

  if (variant === 'sessionDetail') {
    return (
      <div className="min-h-full flex flex-col" style={{ backgroundColor: 'var(--sb-canvas)' }} aria-busy="true">
        <SkeletonTopBar />
        <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-5 flex flex-col gap-4">
          <div className="sb-card p-5 flex flex-col gap-3">
            <div className="sb-skeleton h-6 w-28 rounded-full" />
            <div className="sb-skeleton h-6 w-3/4 rounded-md" />
            <div className="sb-skeleton h-4 w-1/2 rounded-md" />
          </div>
          <div className="sb-card p-5 flex items-center gap-3.5">
            <div className="sb-skeleton w-12 h-12 rounded-full" />
            <div className="flex-1 flex flex-col gap-2">
              <div className="sb-skeleton h-4 w-36 rounded-md" />
              <div className="sb-skeleton h-3.5 w-28 rounded-md" />
            </div>
          </div>
          <div className="sb-skeleton h-12 w-full rounded-full" />
        </div>
      </div>
    );
  }

  if (variant === 'inbox') {
    return (
      <div className="min-h-full flex flex-col" style={{ backgroundColor: 'var(--sb-canvas)' }} aria-busy="true">
        <SkeletonTopBar />
        <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-4">
          <InboxRowsSkeleton count={5} />
        </div>
      </div>
    );
  }

  if (variant === 'notifications') {
    return (
      <div className="min-h-full flex flex-col" style={{ backgroundColor: 'var(--sb-canvas)' }} aria-busy="true">
        <SkeletonTopBar showAction />
        <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-4">
          <NotificationsRowsSkeleton count={5} />
        </div>
      </div>
    );
  }

  if (variant === 'profile' || variant === 'mentorProfile') {
    return (
      <div className="min-h-full flex flex-col" style={{ backgroundColor: 'var(--sb-canvas)' }} aria-busy="true">
        <SkeletonTopBar showAction />
        <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-5 flex flex-col gap-4">
          <div className="sb-card p-5 flex flex-col gap-4">
            <div className="flex items-center gap-4">
              <div className="sb-skeleton w-16 h-16 rounded-full shrink-0" />
              <div className="flex-1 flex flex-col gap-2">
                <div className="sb-skeleton h-5 w-40 rounded-md" />
                <div className="sb-skeleton h-3.5 w-32 rounded-md" />
              </div>
            </div>
            <div className="sb-skeleton h-4 w-full rounded-md" />
            <div className="grid grid-cols-3 gap-3 pt-2">
              <div className="sb-skeleton h-12 rounded-xl" />
              <div className="sb-skeleton h-12 rounded-xl" />
              <div className="sb-skeleton h-12 rounded-xl" />
            </div>
          </div>
          <div className="sb-card p-4 flex flex-col gap-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-center gap-3 py-1">
                <div className="sb-skeleton w-10 h-10 rounded-xl shrink-0" />
                <div className="flex-1 flex flex-col gap-1.5">
                  <div className="sb-skeleton h-4 w-40 rounded-md" />
                  <div className="sb-skeleton h-3 w-52 rounded-md" />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'credits') {
    return (
      <div className="min-h-full flex flex-col" style={{ backgroundColor: 'var(--sb-canvas)' }} aria-busy="true">
        <SkeletonTopBar />
        <div className="w-full max-w-3xl mx-auto px-4 sm:px-6 py-5 flex flex-col gap-4">
          <div className="sb-card p-6 flex flex-col gap-3">
            <div className="sb-skeleton h-4 w-28 rounded-md" />
            <div className="sb-skeleton h-10 w-36 rounded-lg" />
            <div className="sb-skeleton h-3.5 w-3/4 rounded-md" />
          </div>
          <NotificationsRowsSkeleton count={4} />
        </div>
      </div>
    );
  }

  if (variant === 'form') {
    return (
      <div className="min-h-screen flex flex-col" style={{ backgroundColor: 'var(--sb-canvas)' }} aria-busy="true">
        <SkeletonTopBar />
        <div className="w-full max-w-2xl mx-auto px-4 sm:px-6 py-5 flex flex-col gap-4">
          <div className="sb-card p-5 flex flex-col gap-4">
            <div className="sb-skeleton h-5 w-1/3 rounded-md" />
            <div className="sb-skeleton h-12 w-full rounded-xl" />
            <div className="sb-skeleton h-5 w-1/4 rounded-md" />
            <div className="sb-skeleton h-28 w-full rounded-xl" />
            <div className="grid grid-cols-2 gap-3">
              <div className="sb-skeleton h-12 rounded-xl" />
              <div className="sb-skeleton h-12 rounded-xl" />
            </div>
          </div>
          <div className="sb-skeleton h-12 w-full rounded-full" />
        </div>
      </div>
    );
  }

  // Default: 'explore' or 'saved'
  return (
    <div className="min-h-full flex flex-col" style={{ backgroundColor: 'var(--sb-canvas)' }} aria-busy="true">
      <SkeletonTopBar showAction />
      <div className="w-full max-w-5xl mx-auto px-4 sm:px-6 py-5 flex flex-col gap-5">
        {variant === 'explore' && <div className="sb-skeleton w-full h-56 rounded-3xl" />}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="sb-card overflow-hidden">
              <div className="sb-skeleton w-full h-40 rounded-none" />
              <div className="p-4 flex flex-col gap-3">
                <div className="sb-skeleton h-5 w-3/4 rounded-md" />
                <div className="flex items-center gap-2.5">
                  <div className="sb-skeleton w-8 h-8 rounded-full" />
                  <div className="sb-skeleton h-3.5 w-28 rounded-md" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
