import { describe, expect, it } from '@jest/globals';
import { requestJson } from '../src/core/network';

function mockFetch(impl: (url: string, init?: RequestInit) => Promise<Response>) {
  return impl as unknown as typeof fetch;
}

const okResponse = (data: unknown) =>
  ({ ok: true, status: 200, json: async () => data }) as Response;

describe('requestJson', () => {
  it('returns parsed JSON on success', async () => {
    const fetchImpl = mockFetch(async () => okResponse({ hello: 'world' }));
    const out = await requestJson<{ hello: string }>('https://test.local/data', { fetchImpl });
    expect(out.hello).toBe('world');
  });

  it('retries idempotent GETs with backoff, then succeeds', async () => {
    let calls = 0;
    const fetchImpl = mockFetch(async () => {
      calls++;
      if (calls < 3) throw new Error('socket reset');
      return okResponse({ attempts: calls });
    });
    const sleeps: number[] = [];
    const out = await requestJson<{ attempts: number }>('https://test.local/flaky', {
      fetchImpl,
      sleepImpl: async (ms) => {
        sleeps.push(ms);
      },
    });
    expect(out.attempts).toBe(3);
    expect(sleeps).toEqual([250, 500]);
  });

  it('does not retry non-idempotent POSTs', async () => {
    let calls = 0;
    const fetchImpl = mockFetch(async () => {
      calls++;
      throw new Error('down');
    });
    await expect(
      requestJson('https://test.local/submit', { method: 'POST', body: { a: 1 }, fetchImpl }),
    ).rejects.toThrow(/Network unavailable/);
    expect(calls).toBe(1);
  });

  it('surfaces HTTP status without retrying auth-style failures as network errors', async () => {
    const fetchImpl = mockFetch(async () => ({ ok: false, status: 503, json: async () => ({}) }) as Response);
    await expect(requestJson('https://test.local/broken', { fetchImpl })).rejects.toThrow(/503/);
  });
});
