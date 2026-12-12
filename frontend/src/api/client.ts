import { Capacitor } from '@capacitor/core';

const ENV_API_BASE = (import.meta as any).env?.VITE_API_BASE_URL as string | undefined;

export const API_BASE_URL =
  ENV_API_BASE && ENV_API_BASE.trim()
    ? ENV_API_BASE.trim().replace(/\/$/, '')
    : typeof window !== 'undefined' &&
        window.location.origin &&
        !Capacitor.isNativePlatform() &&
        !window.location.origin.startsWith('capacitor://')
      ? `${window.location.origin}/api`
      : 'http://localhost:4000/api';

const TOKEN_STORAGE_KEY = 'skillbridge_access_token_v1';

let inMemoryAccessToken: string | null =
  typeof window !== 'undefined' ? window.localStorage.getItem(TOKEN_STORAGE_KEY) : null;
let simulatedOffline = false;
let unauthorizedHandler: (() => void) | null = null;

export function setAuthToken(token: string | null): void {
  inMemoryAccessToken = token;
  if (typeof window !== 'undefined') {
    try {
      if (token) {
        window.localStorage.setItem(TOKEN_STORAGE_KEY, token);
      } else {
        window.localStorage.removeItem(TOKEN_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota errors
    }
  }
}

export function getAuthToken(): string | null {
  return inMemoryAccessToken;
}

export function setUnauthorizedHandler(handler: (() => void) | null): void {
  unauthorizedHandler = handler;
}

export function setSimulatedOffline(offline: boolean): void {
  simulatedOffline = offline;
}

export function isSimulatedOffline(): boolean {
  return simulatedOffline;
}

export class ApiError extends Error {
  status: number;
  isOffline: boolean;

  constructor(message: string, status = 500, isOffline = false) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.isOffline = isOffline;
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | undefined>;
}

const PUBLIC_AUTH_PATHS = new Set([
  '/auth/login',
  '/auth/register',
  '/auth/forgot-password',
  '/auth/reset-password',
]);

/** "fullName must be longer…" -> "Full name must be longer…" */
function humanizeValidatorMessage(msg: string): string {
  const m = msg.trim().match(/^([a-z]+[A-Za-z]*)(\.[\w.]+)?\s+(.*)$/);
  if (!m || !/[A-Z]/.test(m[1]) && !/^(must|should|is|has)\b/.test(m[3])) return msg.trim();
  const names: Record<string, string> = { scheduledAt: 'time', returnScheduledAt: 'teach-back time', avatarUrl: 'photo' };
  const field = names[m[1]] ?? m[1].replace(/([A-Z])/g, ' $1').toLowerCase();
  const rest = m[3]
    .replace(/^must be an email$/, "isn't a valid email address")
    .replace(/^must be a valid ISO 8601 date string$/, "isn't a valid date")
    .replace(/^must be longer than or equal to (\d+) characters$/, 'needs at least $1 characters')
    .replace(/^must be shorter than or equal to (\d+) characters$/, 'can be at most $1 characters')
    .replace(/^should not be empty$/, 'is required')
    .replace(/^must be a string$/, 'is required');
  const text = `${field.charAt(0).toUpperCase()}${field.slice(1)} ${rest}`;
  return text.endsWith('.') ? text : `${text}.`;
}

/** Turn a server error into copy a person can act on; never show status codes or raw validator text. */
function extractErrorMessage(data: unknown, status: number): string {
  if (status >= 500) return 'Something went wrong on our side. Try again in a moment.';
  if (status === 429) return 'Too many tries. Wait a moment, then try again.';

  let message = '';
  if (data && typeof data === 'object' && 'message' in data) {
    const raw = (data as { message?: unknown }).message;
    if (typeof raw === 'string') message = raw.trim();
    else if (Array.isArray(raw)) {
      const first = raw.find((item): item is string => typeof item === 'string' && item.trim().length > 0);
      if (first) message = humanizeValidatorMessage(first);
    }
  }
  // Framework defaults ("Not Found", "Cannot PATCH /api/...", "Bad Request") are not for people
  const generic = !message || /^(not found|bad request|forbidden|unauthorized|cannot (get|post|patch|delete) )/i.test(message);
  if (!generic) return message;
  if (status === 401) return 'Please sign in again.';
  if (status === 403) return "You don't have access to that.";
  if (status === 404) return "That's no longer available. It may have been removed.";
  return "That didn't work. Check the details and try again.";
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  if (simulatedOffline || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    throw new ApiError("You're offline. Reconnect, then try again.", 0, true);
  }

  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = new URL(`${API_BASE_URL}${normalizedPath}`);
  if (options.query) {
    for (const [key, value] of Object.entries(options.query)) {
      if (value !== undefined && value !== '') {
        url.searchParams.set(key, value);
      }
    }
  }

  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const hadToken = Boolean(inMemoryAccessToken);
  if (inMemoryAccessToken) {
    headers.Authorization = `Bearer ${inMemoryAccessToken}`;
  }

  let response: Response;
  try {
    response = await fetch(url.toString(), {
      method: options.method ?? 'GET',
      headers,
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError("You're offline. Reconnect, then try again.", 0, true);
  }

  const contentType = response.headers.get('content-type') ?? '';
  const isJson = contentType.includes('application/json');
  let data: unknown = null;
  if (isJson) {
    try {
      data = await response.json();
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    if (response.status === 401 && hadToken && !PUBLIC_AUTH_PATHS.has(normalizedPath)) {
      setAuthToken(null);
      unauthorizedHandler?.();
    }
    throw new ApiError(extractErrorMessage(data, response.status), response.status, false);
  }

  if (response.status !== 204 && !isJson) {
    throw new ApiError('Unexpected non-JSON response from SkillBridge API.', response.status, false);
  }

  return data as T;
}
