import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useCourtStore } from '@/features/court/store/court-store';
import type { Choice } from '@/features/court/types/court';

const text = (e: unknown, fallback: string) => (e instanceof Error ? e.message : fallback);

export function useCourtScreen() {
  const dailyID = useCourtStore((s) => s.dailyID);
  const daily = useCourtStore((s) => (s.dailyID ? s.cases[s.dailyID] : undefined));
  const docket = useCourtStore((s) => s.docket);
  const [voting, setVoting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setError(null);
    // The docket only feeds the news card, so losing it isn't an error here.
    const news = useCourtStore.getState().loadDocket().catch(() => {});
    try {
      await useCourtStore.getState().loadDaily();
    } catch (e) {
      setError(text(e, 'The court is unreachable right now.'));
    }
    await news;
  }, []);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    const { loadHot } = useCourtStore.getState();
    await Promise.all([refresh(), loadHot('juicy').catch(() => {}), loadHot('trending').catch(() => {})]);
    setRefreshing(false);
  };

  const castVote = async (choice: Choice) => {
    if (!dailyID) return;
    setVoting(true);
    setError(null);
    try {
      await useCourtStore.getState().vote(dailyID, choice);
    } catch (e) {
      setError(text(e, 'Your vote didn’t reach the court.'));
    } finally {
      setVoting(false);
    }
  };

  return { daily, news: docket.filter((d) => d.news).slice(0, 3), voting, refreshing, error, castVote, onRefresh };
}
