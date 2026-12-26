import { useEffect, useState } from 'react';

import { useCourtStore } from '@/features/court/store/court-store';
import type { Choice } from '@/features/court/types/court';
import { rulingToChoice } from '@/features/court/utils/verdicts';

export function useCourtScreen() {
  const dailyID = useCourtStore((s) => s.dailyID);
  const daily = useCourtStore((s) => (s.dailyID ? s.cases[s.dailyID] : undefined));
  const hot = useCourtStore((s) => s.hot);
  const featured = useCourtStore((s) => (s.featuredID ? s.cases[s.featuredID] : undefined));
  const seatedCelebrated = useCourtStore((s) => s.seatedCelebrated);
  const { loadDaily, loadHot, loadFeatured, vote, callVerdict, markSeated } = useCourtStore.getState();
  const [pending, setPending] = useState<Choice | null>(null);
  const [ruling, setRuling] = useState(false);
  const [justRuled, setJustRuled] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [seated, setSeated] = useState(false);

  const refresh = async () => {
    setError(null);
    try {
      await Promise.all([loadDaily(), loadHot(), loadFeatured()]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The court is unreachable right now.');
    }
  };

  useEffect(() => {
    refresh();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  const castVote = async (choice: Choice) => {
    if (!dailyID) return;
    setPending(choice);
    setError(null);
    try {
      const voted = await vote(dailyID, choice);
      setPending(null);
      setRuling(true);
      const ruled = voted.verdict ? voted : await callVerdict(dailyID);
      setJustRuled(true);
      if (ruled.verdict && rulingToChoice(ruled.verdict.ruling) === choice && !seatedCelebrated) {
        setSeated(true);
        markSeated();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Your vote didn’t reach the court.');
    } finally {
      setPending(null);
      setRuling(false);
    }
  };

  return { daily, hot, featured, pending, ruling, justRuled, refreshing, error, seated, castVote, onRefresh };
}
