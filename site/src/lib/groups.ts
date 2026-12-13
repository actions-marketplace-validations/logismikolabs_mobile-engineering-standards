export const STACK_STATUS: Record<string, 'Piloted' | 'Draft'> = {
  'stacks/expo-react-native': 'Piloted',
  'stacks/capacitor': 'Piloted',
  'stacks/native-android': 'Draft',
  'stacks/native-ios': 'Draft',
  'stacks/flutter': 'Draft',
};

export interface GuideGroup {
  title: string;
  description: string;
}

export const GUIDE_GROUPS: Record<string, GuideGroup> = {
  core: {
    title: 'Core standards',
    description: 'Universal rules for every platform and stack: budgets, dependency policy, security, accessibility, testing, networking, data, and assets.',
  },
  platforms: {
    title: 'Platforms',
    description: 'Store and operating system rules: Play and AAB on Android; signing, privacy manifest, review, and TestFlight on iOS.',
  },
  stacks: {
    title: 'Stacks',
    description: 'The five framework tracks: Expo/React Native, Capacitor, native Android, native iOS, and Flutter, with deep Expo guides.',
  },
  tooling: {
    title: 'Tooling',
    description: 'Size baselines, CI gates, dependency audits, SBOM generation, bundle analysis, and the asset pipeline.',
  },
  release: {
    title: 'Release',
    description: 'Shared release gates and the acceptance checklist every app passes before rollout.',
  },
  templates: {
    title: 'Templates',
    description: 'Copy-ready workflows, configurations, and the tooling scripts behind the gates.',
  },
  agents: {
    title: 'Agent ruleset',
    description: 'The condensed core instructions coding agents follow in adopting projects, plus the platform and stack selector.',
  },
};

export const STACK_DESCRIPTORS: Record<string, string> = {
  'stacks/expo-react-native': 'Both stores from one TypeScript codebase. Best when the team builds in React and needs store builds plus over-the-air fixes.',
  'stacks/capacitor': 'Ships an existing web app inside native shells. Best when the web codebase is the product and store presence is the goal. Size budgets piloted on a shipped app; startup verification pending.',
  'stacks/native-android': 'Kotlin and Jetpack Compose for Android only. Best for platform-deep features and the smallest runtime footprint.',
  'stacks/native-ios': 'Swift and SwiftUI for iOS only. Best when the Apple platform experience is the product.',
  'stacks/flutter': 'One Dart codebase drawing its own UI on both stores. Best when identical custom design matters more than platform-native look.',
};

// Canonical reading order for documentation pages (learning graph):
// budgets first, then architecture, dependencies, assets, data, security,
// accessibility, testing, and reference material last within each group.
export const DOC_ORDER: string[] = [
  'core/performance-principles',
  'core/architecture-principles',
  'core/dependency-policy',
  'core/asset-management',
  'core/networking-and-data',
  'core/security',
  'core/accessibility',
  'core/localization',
  'core/observability',
  'core/games',
  'core/testing',
  'core/glossary',
  'platforms/android',
  'platforms/ios',
  'stacks/expo-react-native',
  'stacks/capacitor',
  'stacks/capacitor-pilot',
  'stacks/native-android',
  'stacks/native-ios',
  'stacks/flutter',
  'stacks/expo/architecture',
  'stacks/expo/app-size',
  'stacks/expo/performance',
  'stacks/expo/asset-management',
  'stacks/expo/animations-and-games',
  'stacks/expo/offline-and-storage',
  'stacks/expo/upgrades-and-migrations',
  'stacks/expo/expo-updates',
  'tooling/ci-gates',
  'tooling/bundle-analysis',
  'tooling/dependency-audit',
  'tooling/sbom',
  'tooling/asset-pipeline',
  'tooling/reference',
  'release/requirements-calendar',
  'release/release-checklist',
  'templates/index',
  'agents',
];

export function docOrderIndex(id: string): number {
  const i = DOC_ORDER.indexOf(id);
  return i < 0 ? 999 : i;
}
