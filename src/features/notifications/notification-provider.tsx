import type { ReactNode } from 'react';

import { NO_NOTIFICATIONS, NotificationContext } from '@/features/notifications/notification-context';

/** Web has no push, so react-native-onesignal is never loaded there. Phones get notification-provider.native.tsx. */
export function NotificationProvider({ children }: { children: ReactNode }) {
  return <NotificationContext.Provider value={NO_NOTIFICATIONS}>{children}</NotificationContext.Provider>;
}
