const ENV_API_BASE = (import.meta as any).env?.VITE_API_BASE_URL as string | undefined;

export const API_BASE_URL =
  ENV_API_BASE && ENV_API_BASE.trim()
    ? ENV_API_BASE.trim().replace(/\/$/, '')
    : typeof window !== 'undefined' &&
        window.location.origin &&
        !window.location.origin.startsWith('capacitor://')
      ? `${window.location.origin}/api`
      : 'http://localhost:4000/api';

const TOKEN_STORAGE_KEY = 'skillbridge_access_token_v1';

let inMemoryAccessToken: string | null =
  typeof window !== 'undefined' ? window.localStorage.getItem(TOKEN_STORAGE_KEY) : null;
let simulatedOffline = false;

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

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  if (simulatedOffline || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    throw new ApiError("You're offline — unable to reach SkillBridge servers.", 0, true);
  }

  const url = new URL(`${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`);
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
    throw new ApiError("You're offline — showing saved data.", 0, true);
  }

  const contentType = response.headers.get('content-type') ?? '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    const message =
      (data && typeof data.message === 'string' && data.message) ||
      `Request failed (${response.status})`;
    throw new ApiError(message, response.status, false);
  }

  return data as T;
}
