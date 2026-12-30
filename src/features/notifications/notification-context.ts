import { createContext, useContext } from 'react';

import type { NotificationState } from '@/features/notifications/types/notifications';

export const NO_NOTIFICATIONS: NotificationState = {
  hasPermission: false,
  permissionDenied: false,
  loading: false,
  isWeb: true,
  requestPermission: async () => false,
  offerOnce: () => {},
  sendTag: () => {},
  deleteTag: () => {},
};

export const NotificationContext = createContext<NotificationState>(NO_NOTIFICATIONS);

export const useNotifications = () => useContext(NotificationContext);
