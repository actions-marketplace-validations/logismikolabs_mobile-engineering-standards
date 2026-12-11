// Centralized networking: timeouts with AbortController, single-flight token
// hook, bounded retries for idempotent methods only, typed errors.
// Replace the token hooks with your auth provider; keep the shape.
import { getEnv } from './env';
import { AppError } from './errors';
import { logger } from './logger';

export interface TokenHooks {
  getAccessToken: () => Promise<string | null>;
  refreshAccessToken: () => Promise<string | null>;
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' | 'HEAD';
  body?: unknown;
  tokenHooks?: TokenHooks;
  timeoutMs?: number;
  signal?: AbortSignal;
  // Test seams (not for app code paths):
  fetchImpl?: typeof fetch;
  sleepImpl?: (ms: number) => Promise<void>;
}

const IDEMPOTENT = new Set(['GET', 'HEAD']);
const sleepDefault = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export async function requestJson<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const {
    method = 'GET',
    body,
    tokenHooks,
    timeoutMs = 15000,
    signal,
    fetchImpl = fetch,
    sleepImpl = sleepDefault,
  } = options;
  const url = path.startsWith('http') ? path : `${getEnv().apiBaseUrl}${path}`;
  const maxAttempts = IDEMPOTENT.has(method) ? 3 : 1;
  let lastError: unknown;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    if (signal?.aborted) throw new AppError('Request cancelled.');
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const onAbort = () => controller.abort();
    signal?.addEventListener('abort', onAbort, { once: true });
    try {
      const headers: Record<string, string> = { Accept: 'application/json' };
      if (body !== undefined) headers['Content-Type'] = 'application/json';
      const token = tokenHooks ? await tokenHooks.getAccessToken() : null;
      if (token) headers.Authorization = `Bearer ${token}`;

      let res = await fetchImpl(url, {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
        signal: controller.signal,
      });

      if (res.status === 401 && tokenHooks) {
        const refreshed = await tokenHooks.refreshAccessToken();
        if (refreshed) {
          headers.Authorization = `Bearer ${refreshed}`;
          res = await fetchImpl(url, {
            method,
            headers,
            body: body !== undefined ? JSON.stringify(body) : undefined,
            signal: controller.signal,
          });
        }
      }

      if (!res.ok) {
        throw new AppError(`Request failed (${res.status}).`, { status: res.status, path });
      }
      return (await res.json()) as T;
    } catch (error) {
      lastError = error;
      if (error instanceof AppError && error.message.startsWith('Request failed')) throw error;
      const aborted = controller.signal.aborted || signal?.aborted;
      logger.warn('network attempt failed', { path, attempt, aborted });
      if (attempt + 1 < maxAttempts && !aborted) {
        await sleepImpl(250 * 2 ** attempt);
        continue;
      }
      throw new AppError(aborted ? 'Request cancelled.' : 'Network unavailable. Check your connection and try again.', { path });
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort', onAbort);
    }
  }
  throw lastError instanceof Error ? lastError : new AppError('Network unavailable.');
}
