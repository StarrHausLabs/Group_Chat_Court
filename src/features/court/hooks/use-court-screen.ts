import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useCourtStore } from '@/features/court/store/court-store';
import { useExtrasStore } from '@/features/court/store/extras-store';
import { useRewardsStore } from '@/features/rewards/store/rewards-store';
import { useNotifications } from '@/features/notifications/notification-context';
import type { Choice, Scale } from '@/features/court/types/court';

const text = (e: unknown, fallback: string) => (e instanceof Error ? e.message : fallback);

export function useCourtScreen() {
  const dailyID = useCourtStore((s) => s.dailyID);
  const daily = useCourtStore((s) => (s.dailyID ? s.cases[s.dailyID] : undefined));
  const docket = useCourtStore((s) => s.docket);
  const { offerOnce } = useNotifications();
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
    useRewardsStore.getState().load().catch(() => {});
  }, []);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    const { loadHot } = useCourtStore.getState();
    await Promise.all([refresh(), loadHot('juicy').catch(() => {}), loadHot('trending').catch(() => {}), useExtrasStore.getState().loadStories().catch(() => {})]);
    setRefreshing(false);
  };

  const send = async (fn: (id: string) => Promise<void>, fallback: string) => {
    if (!dailyID) return;
    setVoting(true);
    setError(null);
    try {
      await fn(dailyID);
      // Guilty still has the mountain or molehill call to go: the offer waits for it.
      if (!useCourtStore.getState().cases[dailyID]?.needsScale) offerOnce();
    } catch (e) {
      setError(text(e, fallback));
    } finally {
      setVoting(false);
    }
  };

  const castVote = (choice: Choice) => send((id) => useCourtStore.getState().vote(id, choice), 'Your vote didn’t reach the court.');

  const pickScale = (scale: Scale) => send((id) => useCourtStore.getState().callScale(id, scale), 'That didn’t send. Try again.');

  return { daily, news: docket.filter((d) => d.news).slice(0, 3), voting, refreshing, error, castVote, pickScale, onRefresh };
}
