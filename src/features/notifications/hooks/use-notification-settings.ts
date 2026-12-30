import { useEffect, useState } from 'react';

import { useNotifications } from '@/features/notifications/notification-context';
import type { PushKind, PushPrefs } from '@/features/notifications/types/notifications';
import { apiGet, apiPut } from '@/lib/api';

export function useNotificationSettings() {
  const { hasPermission, permissionDenied, loading, isWeb, requestPermission } = useNotifications();
  const [prefs, setPrefs] = useState<PushPrefs | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setError(null);
    try {
      setPrefs((await apiGet<{ prefs: PushPrefs }>('/court/notifications')).prefs);
    } catch {
      setError('Your choices didn’t load. Check your connection and try again.');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const change = async (kind: PushKind, on: boolean) => {
    if (!prefs) return;
    setError(null);
    setPrefs({ ...prefs, [kind]: on });
    try {
      await apiPut('/court/notifications', { [kind]: on });
    } catch {
      setPrefs((now) => (now ? { ...now, [kind]: !on } : now));
      setError('That didn’t save. Try again.');
    }
  };

  return { hasPermission, permissionDenied, loading, isWeb, requestPermission, prefs, error, load, change };
}
