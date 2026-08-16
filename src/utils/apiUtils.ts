/**
 * Safe API and JSON response parsing utilities
 * Guarantees that unexpected HTML proxy responses, 502/504 gateway fallbacks, 
 * or network disconnects never trigger JSON syntax errors.
 */

export async function parseJsonSafe<T = any>(
  response: Response | null | undefined,
  defaultValue: T | null = null
): Promise<T | null> {
  if (!response) return defaultValue;
  try {
    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    const text = await response.text();
    if (!text || text.trim().startsWith('<')) {
      return defaultValue;
    }
    // Only attempt JSON parse if content is not HTML-like
    if (contentType && contentType.includes('text/html')) {
      return defaultValue;
    }
    return JSON.parse(text) as T;
  } catch {
    return defaultValue;
  }
}

export async function fetchJsonSafe<T = any>(
  input: RequestInfo | URL,
  init?: RequestInit,
  defaultValue: T | null = null
): Promise<{ ok: boolean; status: number; data: T | null; error?: string }> {
  try {
    const headers = new Headers(init?.headers);
    if (!headers.has('Accept')) {
      headers.set('Accept', 'application/json');
    }
    const response = await fetch(input, { ...init, headers });
    const data = await parseJsonSafe<T>(response, defaultValue);
    return {
      ok: response.ok,
      status: response.status,
      data,
      error: !response.ok && data && (data as any).error ? (data as any).error : undefined
    };
  } catch (err: any) {
    return {
      ok: false,
      status: 0,
      data: defaultValue,
      error: err?.message || 'Network fetch failed'
    };
  }
}
