import type { ExpoConfig } from 'expo/config';

// Single native configuration source (CNG). Secrets never live here:
// use EXPO_PUBLIC_* env vars for client-visible config and EAS secrets
// for build-time credentials.
const config: ExpoConfig = {
  name: 'MobileEngineeringStarter',
  slug: 'mobile-engineering-starter',
  version: '1.0.0',
  orientation: 'portrait',
  scheme: 'mobileengineeringstarter',
  userInterfaceStyle: 'automatic',
  icon: './assets/icon.png',
  ios: {
    bundleIdentifier: 'com.example.mobileengineeringstarter',
    supportsTablet: true,
  },
  android: {
    package: 'com.example.mobileengineeringstarter',
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#0f172a',
    },
  },
  plugins: [
    'expo-router',
    'expo-secure-store',
    'expo-sqlite',
  ],
  experiments: {
    typedRoutes: true,
  },
  // Runtime version policy lives at the top level (SDK 52+):
  // see stacks/expo/expo-updates.md in the standards repo.
  runtimeVersion: { policy: 'fingerprint' },
  updates: {
    url: 'https://u.expo.dev/REPLACE-WITH-EAS-UPDATE-URL',
  },
  extra: {
    eas: {
      projectId: 'REPLACE-WITH-EAS-PROJECT-ID',
    },
  },
};

export default config;
