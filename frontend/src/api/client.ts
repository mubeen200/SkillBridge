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

function extractErrorMessage(data: unknown, status: number): string {
  if (data && typeof data === 'object' && 'message' in data) {
    const raw = (data as { message?: unknown }).message;
    if (typeof raw === 'string' && raw.trim()) {
      return raw.trim();
    }
    if (Array.isArray(raw)) {
      const parts = raw
        .filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
        .map((item) => item.trim());
      if (parts.length > 0) {
        return parts.join('. ');
      }
    }
  }
  return `Request failed (${status})`;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  if (simulatedOffline || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    throw new ApiError("You're offline — unable to reach SkillBridge servers.", 0, true);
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
