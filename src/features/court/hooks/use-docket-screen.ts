import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useCourtStore } from '@/features/court/store/court-store';

export function useDocketScreen() {
  const docket = useCourtStore((s) => s.docket);
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Memoized: an unstable callback makes useFocusEffect refetch after every render.
  const load = useCallback(async () => {
    try {
      await useCourtStore.getState().loadDocket();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Your docket couldn’t load.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      setError(null);
      load();
    }, [load]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const changeCode = (next: string) => {
    setError(null);
    setCode(next);
  };

  const join = async () => {
    if (joining) return;
    setError(null);
    if (code.trim().length < 4) return setError('Case codes are six letters and numbers.');
    setJoining(true);
    try {
      const id = await useCourtStore.getState().join(code);
      setCode('');
      router.push(`/case/${id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'No case has that code.');
    } finally {
      setJoining(false);
    }
  };

  return { docket, code, setCode: changeCode, error, joining, join, refreshing, onRefresh };
}
