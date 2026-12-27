import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { hotKey, useCourtStore } from '@/features/court/store/court-store';
import type { HotSort } from '@/features/court/types/court';

export function useHotCases(sort: HotSort, bothOnly = false) {
  const cases = useCourtStore((s) => s.hot[hotKey(sort, bothOnly)]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      await useCourtStore.getState().loadHot(sort, bothOnly);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Public cases couldn’t load.');
    }
  }, [sort, bothOnly]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return { cases, error, load };
}
