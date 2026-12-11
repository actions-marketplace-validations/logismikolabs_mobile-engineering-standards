import type { ReactNode } from 'react';

// App-wide providers live here. Add auth, theme, or query providers as
// features need them; keep the list short and ordered (outermost first).
export function AppProviders({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
