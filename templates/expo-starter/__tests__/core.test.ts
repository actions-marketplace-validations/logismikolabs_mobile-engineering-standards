import { afterEach, describe, expect, it } from '@jest/globals';
import { redact } from '../src/core/logger';
import { getEnv } from '../src/core/env';

describe('logger redaction', () => {
  it('redacts secret-looking keys at any depth', () => {
    const out = redact({ token: 'abc', nested: { apiKey: 'xyz', keep: 1 }, list: [{ password: 'p' }] }) as Record<
      string,
      unknown
    >;
    expect(out.token).toBe('[redacted]');
    const nested = out.nested as Record<string, unknown>;
    expect(nested.apiKey).toBe('[redacted]');
    expect(nested.keep).toBe(1);
    const list = out.list as Record<string, unknown>[];
    expect(list[0].password).toBe('[redacted]');
  });
});

describe('env', () => {
  const original = process.env.EXPO_PUBLIC_API_URL;
  afterEach(() => {
    if (original === undefined) delete process.env.EXPO_PUBLIC_API_URL;
    else process.env.EXPO_PUBLIC_API_URL = original;
  });

  it('falls back to a safe default', () => {
    delete process.env.EXPO_PUBLIC_API_URL;
    expect(getEnv().apiBaseUrl).toBe('https://api.example.com');
  });

  it('rejects non-https API URLs', () => {
    process.env.EXPO_PUBLIC_API_URL = 'http://insecure.example.com';
    expect(() => getEnv()).toThrow(/https/);
  });

  it('strips a trailing slash', () => {
    process.env.EXPO_PUBLIC_API_URL = 'https://api.example.com/';
    expect(getEnv().apiBaseUrl).toBe('https://api.example.com');
  });
});
