/**
 * Hardened API Client for Job Matcher Suisse
 * - Automatically sends HttpOnly session cookies (credentials: 'include')
 * - Maintains in-memory CSRF token + Bearer fallback (never stored in localStorage)
 * - Auto-refreshes CSRF token on 403 mismatch
 */

let cachedCsrfToken: string | null = null;
let memoryBearerToken: string | null = null;

export function setAuthTokens(params: { csrfToken?: string | null; bearerToken?: string | null }) {
  if (params.csrfToken !== undefined) {
    cachedCsrfToken = params.csrfToken;
  }
  if (params.bearerToken !== undefined) {
    memoryBearerToken = params.bearerToken;
  }
}

export function clearAuthTokens() {
  cachedCsrfToken = null;
  memoryBearerToken = null;
}

export async function ensureCsrfToken(forceRefresh = false): Promise<string> {
  if (cachedCsrfToken && !forceRefresh) {
    return cachedCsrfToken;
  }
  const resp = await fetch('/api/auth/csrf', {
    method: 'GET',
    credentials: 'include',
    headers: { 'X-Requested-With': 'XMLHttpRequest' }
  });
  if (resp.ok) {
    const data = await resp.json();
    if (typeof data.csrfToken === 'string') {
      cachedCsrfToken = data.csrfToken;
      return data.csrfToken;
    }
  }
  return cachedCsrfToken || '';
}

export async function secureFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const method = (init.method || 'GET').toUpperCase();
  const isStateChanging = method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS';

  const headers = new Headers(init.headers || {});
  headers.set('X-Requested-With', 'XMLHttpRequest');

  if (memoryBearerToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${memoryBearerToken}`);
  }

  if (isStateChanging) {
    const token = await ensureCsrfToken();
    if (token) {
      headers.set('X-CSRF-Token', token);
    }
  }

  const response = await fetch(input, {
    ...init,
    credentials: 'include',
    headers
  });

  // One-shot automatic retry if CSRF token rotated
  if (response.status === 403 && isStateChanging) {
    const cloned = response.clone();
    try {
      const errBody = await cloned.json();
      if (typeof errBody?.error === 'string' && errBody.error.toLowerCase().includes('csrf')) {
        const freshToken = await ensureCsrfToken(true);
        if (freshToken) {
          headers.set('X-CSRF-Token', freshToken);
          return fetch(input, {
            ...init,
            credentials: 'include',
            headers
          });
        }
      }
    } catch {
      // Ignore parse errors
    }
  }

  return response;
}
