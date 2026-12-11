import { Stack } from 'expo-router';
import { logger } from '../src/core/logger';
import { ErrorState } from '../src/ui/StateViews';
import { AppProviders } from '../src/core/AppProviders';

// Expo Router picks up this named export as the root error boundary.
export function ErrorBoundary({ error, retry }: { error: Error; retry: () => void }) {
  logger.error('render error', { name: error.name, message: error.message });
  return <ErrorState message="This screen hit an unexpected problem." onRetry={retry} />;
}

export default function RootLayout() {
  return (
    <AppProviders>
      <Stack screenOptions={{ headerShown: false }} />
    </AppProviders>
  );
}
