import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useCourtStore } from '@/features/court/store/court-store';
import type { Choice, CourtCase } from '@/features/court/types/court';
import { rulingToChoice } from '@/features/court/utils/verdicts';

export function useCourtScreen() {
  const dailyID = useCourtStore((s) => s.dailyID);
  const daily = useCourtStore((s) => (s.dailyID ? s.cases[s.dailyID] : undefined));
  const seatedCelebrated = useCourtStore((s) => s.seatedCelebrated);
  const { vote, callVerdict, markSeated } = useCourtStore.getState();
  const [pending, setPending] = useState<Choice | null>(null);
  const [ruling, setRuling] = useState(false);
  const [justRuled, setJustRuled] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [seated, setSeated] = useState(false);

  const refresh = useCallback(async () => {
    setError(null);
    try {
      await useCourtStore.getState().loadDaily();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The court is unreachable right now.');
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await Promise.all([refresh(), useCourtStore.getState().loadHot('trending').catch(() => {})]);
    setRefreshing(false);
  };

  const rule = async (c: CourtCase) => {
    setRuling(true);
    setError(null);
    try {
      const ruled = c.verdict ? c : await callVerdict(c.id);
      setJustRuled(true);
      if (ruled.verdict && rulingToChoice(ruled.verdict.ruling) === c.myVote && !seatedCelebrated) {
        setSeated(true);
        markSeated();
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The judge stepped out. Try again.');
    } finally {
      setRuling(false);
    }
  };

  const castVote = async (choice: Choice) => {
    if (!dailyID) return;
    setPending(choice);
    setError(null);
    try {
      const voted = await vote(dailyID, choice);
      setPending(null);
      // With a deadline, the verdict waits until voting closes.
      if (!voted.closesAt) await rule(voted);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Your vote didn’t reach the court.');
    } finally {
      setPending(null);
    }
  };

  return { daily, pending, ruling, justRuled, refreshing, error, seated, castVote, rule, onRefresh };
}
