export async function shareNative(payload: {
  title: string;
  text: string;
  url?: string;
}): Promise<'shared' | 'copied' | 'cancelled'> {
  const shareUrl = payload.url ?? (typeof window !== 'undefined' ? window.location.href : '');
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({
        title: payload.title,
        text: payload.text,
        url: shareUrl,
      });
      return 'shared';
    } catch {
      return 'cancelled';
    }
  }

  if (typeof navigator !== 'undefined' && navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(`${payload.title} — ${payload.text} ${shareUrl}`.trim());
      return 'copied';
    } catch {
      return 'cancelled';
    }
  }
  return 'cancelled';
}
