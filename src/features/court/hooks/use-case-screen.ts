import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Share } from 'react-native';

import { useCourtStore } from '@/features/court/store/court-store';
import type { Choice } from '@/features/court/types/court';
import { rulingToChoice, share, shareLine } from '@/features/court/utils/verdicts';

function message(e: unknown, fallback: string) {
  return e instanceof Error ? e.message : fallback;
}

export function useCaseScreen(id: string) {
  const courtCase = useCourtStore((s) => s.cases[id]);
  const { loadCase, vote, callVerdict, submitDefense, appeal, report, block } = useCourtStore.getState();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [justRuled, setJustRuled] = useState(false);
  const [defense, setDefense] = useState('');
  const [evidence, setEvidence] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const refresh = async () => {
    try {
      await loadCase(id);
    } catch (e) {
      setError(message(e, 'This case couldn’t be opened.'));
    }
  };

  useEffect(() => {
    refresh();
  }, [id]);

  const run = async (key: string, fn: () => Promise<unknown>, fallback: string) => {
    setBusy(key);
    setError(null);
    try {
      await fn();
      return true;
    } catch (e) {
      setError(message(e, fallback));
      return false;
    } finally {
      setBusy(null);
    }
  };

  const castVote = (choice: Choice) => run(choice, () => vote(id, choice), 'Your vote didn’t reach the court.');

  const rule = async () => {
    const ok = await run('verdict', () => callVerdict(id), 'The judge stepped out. Try again.');
    if (ok) setJustRuled(true);
  };

  const sendDefense = async () => {
    if (defense.trim().length < 20) return setError('Give the court at least a couple of sentences.');
    const ok = await run('defense', () => submitDefense(id, defense.trim()), 'Your side didn’t send.');
    if (ok) setDefense('');
  };

  const sendAppeal = async () => {
    if (evidence.trim().length < 10) return setError('New evidence needs a little more detail.');
    const ok = await run('appeal', () => appeal(id, evidence.trim()), 'The appeal didn’t go through.');
    if (!ok) return;
    setEvidence('');
    setJustRuled(true);
  };

  const inviteLink = courtCase ? Linking.createURL(`join/${courtCase.code}`) : '';

  const invite = () => {
    if (!courtCase) return;
    Share.share({
      message: `Court is in session: “${courtCase.title}” Be on my jury in The Group Chat Court. Case code ${courtCase.code} · ${inviteLink}`,
    });
  };

  const shareVerdict = () => {
    if (!courtCase?.verdict) return;
    const pct = share(courtCase.counts, courtCase.total, rulingToChoice(courtCase.verdict.ruling));
    Share.share({
      message: `THE COURT HAS RULED: ${shareLine(courtCase.title, courtCase.verdict.ruling, pct)}\n“${courtCase.verdict.headline}”\nSentence: ${courtCase.verdict.sentence}\n\nThe Group Chat Court · case code ${courtCase.code}`,
    });
  };

  const reportCase = () => {
    Alert.alert('Report this case?', 'It leaves your docket and the court reviews it. Use this for harassment, real names of outsiders or anything unsafe.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Report',
        style: 'destructive',
        onPress: async () => {
          const ok = await run('report', () => report(id), 'The report didn’t send.');
          if (ok) router.back();
        },
      },
    ]);
  };

  const blockParty = () => {
    if (!courtCase) return;
    const who = courtCase.role === 'plaintiff' ? courtCase.defendantName : 'the plaintiff';
    Alert.alert(`Block ${who}?`, 'You won’t see each other’s cases again, and they can’t join yours. The court is told too.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Block',
        style: 'destructive',
        onPress: async () => {
          let left = false;
          const ok = await run('block', async () => {
            left = await block(id);
          }, 'The block didn’t go through.');
          if (!ok) return;
          if (left) return router.back();
          Alert.alert('Blocked', `${who} can’t see this case anymore.`);
        },
      },
    ]);
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  return {
    courtCase,
    error,
    busy,
    justRuled,
    defense,
    setDefense,
    evidence,
    setEvidence,
    refreshing,
    onRefresh,
    castVote,
    rule,
    sendDefense,
    sendAppeal,
    invite,
    shareVerdict,
    reportCase,
    blockParty,
  };
}
