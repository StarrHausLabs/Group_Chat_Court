import * as Linking from 'expo-linking';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, Share } from 'react-native';

import { useCourtStore } from '@/features/court/store/court-store';
import { useNow } from '@/features/court/hooks/use-now';
import type { Choice } from '@/features/court/types/court';
import { isClosed } from '@/features/court/utils/deadline';
import { rulingToChoice, share, shareLine } from '@/features/court/utils/verdicts';

function message(e: unknown, fallback: string) {
  return e instanceof Error ? e.message : fallback;
}

export function useCaseScreen(id: string) {
  const courtCase = useCourtStore((s) => s.cases[id]);
  const { loadCase, vote, callVerdict, submitDefense, appeal, report, makePrivate } = useCourtStore.getState();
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

  // Past the deadline the verdict is due: the first person to open the case brings it in.
  // Once per visit, so a judge who is out isn't called in a loop; the button retries.
  const now = useNow();
  const closed = courtCase ? isClosed(courtCase.closesAt, now) : false;
  const verdictDue = closed && !courtCase?.verdict;
  const called = useRef(false);
  useEffect(() => {
    if (!verdictDue || called.current) return;
    called.current = true;
    rule();
  }, [verdictDue]);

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

  const inviteLink = courtCase?.code ? Linking.createURL(`join/${courtCase.code}`) : '';

  const invite = () => {
    if (!courtCase?.code) return;
    Share.share({
      message: `Court is in session: “${courtCase.title}” Be on my jury in The Group Chat Court. Case code ${courtCase.code} · ${inviteLink}`,
    });
  };

  const shareVerdict = () => {
    if (!courtCase?.verdict) return;
    const pct = share(courtCase.counts, courtCase.total, rulingToChoice(courtCase.verdict.ruling));
    Share.share({
      message: `THE COURT HAS RULED: ${shareLine(courtCase.title, courtCase.verdict.ruling, pct)}\n“${courtCase.verdict.headline}”\nSentence: ${courtCase.verdict.sentence}\n\nThe Group Chat Court${courtCase.code ? ` · case code ${courtCase.code}` : ''}`,
    });
  };

  const takePrivate = () => {
    Alert.alert('Make this case private?', 'It leaves Hot Cases and strangers can’t open it. You can’t make it public again.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Make private', onPress: () => run('private', () => makePrivate(id), 'The case is still public. Try again.') },
    ]);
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

  const onRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
  };

  return {
    courtCase,
    now,
    closed,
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
    takePrivate,
    reportCase,
  };
}
