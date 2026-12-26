import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useCourtStore } from '@/features/court/store/court-store';
import type { HotSort } from '@/features/court/types/court';

export function useHotCases() {
  const [sort, setSort] = useState<HotSort>('trending');
  const cases = useCourtStore((s) => s.hot[sort]);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      setError(null);
      useCourtStore
        .getState()
        .loadHot(sort)
        .catch((e: unknown) => setError(e instanceof Error ? e.message : 'Hot cases couldn’t load.'));
    }, [sort]),
  );

  return { sort, setSort, cases, error };
}
