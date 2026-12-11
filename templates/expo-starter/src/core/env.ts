// Typed environment access. Only EXPO_PUBLIC_* variables are exposed to
// client code; never put secrets in them (see core/security.md).
// Accesses stay static so Expo can inline them at build time.
export interface Env {
  apiBaseUrl: string;
  appChannel: string;
}

export function getEnv(): Env {
  const rawApiUrl = process.env.EXPO_PUBLIC_API_URL;
  const apiBaseUrl = rawApiUrl && rawApiUrl.trim().length > 0 ? rawApiUrl : 'https://api.example.com';
  if (!/^https:\/\//.test(apiBaseUrl)) {
    throw new Error('EXPO_PUBLIC_API_URL must be an https URL');
  }
  const rawChannel = process.env.EXPO_PUBLIC_UPDATE_CHANNEL;
  return {
    apiBaseUrl: apiBaseUrl.replace(/\/$/, ''),
    appChannel: rawChannel && rawChannel.trim().length > 0 ? rawChannel : 'production',
  };
}
