import { router } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { useEffect, useRef, useState } from 'react';

import { useNow } from '@/features/court/hooks/use-now';
import { shareText } from '@/features/court/hooks/use-share-case';
import { useCourtStore } from '@/features/court/store/court-store';
import type { Choice, Review } from '@/features/court/types/court';
import { isClosed } from '@/features/court/utils/deadline';
import { inviteLink, summonsLink } from '@/features/court/utils/links';
import { confirmAction, confirmDelete, explain } from '@/lib/confirm';

function message(e: unknown, fallback: string) {
  return e instanceof Error ? e.message : fallback;
}

export function useCaseScreen(id: string) {
  const courtCase = useCourtStore((s) => s.cases[id]);
  const seatedCelebrated = useCourtStore((s) => s.seatedCelebrated);
  const store = useCourtStore.getState();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [justRuled, setJustRuled] = useState(false);
  const [seated, setSeated] = useState(false);
  const [draft, setDraft] = useState('');
  const [removal, setRemoval] = useState<string | null>(null);
  const [summonsCopied, setSummonsCopied] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const refresh = async () => {
    try {
      await store.loadCase(id);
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

  const now = useNow();
  const closed = courtCase ? courtCase.closed || isClosed(courtCase.closesAt, now) : false;

  // The deadline passed with the case on screen: the server has the ruling now.
  const justClosed = Boolean(courtCase && closed && !courtCase.closed);
  useEffect(() => {
    if (justClosed) refresh();
  }, [justClosed]);

  const rule = async () => {
    const ok = await run('verdict', () => store.callVerdict(id), 'The judge stepped out. Try again.');
    if (ok) setJustRuled(true);
  };

  // The first person to open a case after voting closes, or after jurors reject the sentence,
  // brings the judge in. Once per visit, so a judge who is out isn't called in a loop; the button retries.
  const judgeDue = courtCase?.judgeDue ?? false;
  const called = useRef(false);
  useEffect(() => {
    if (!judgeDue || called.current) return;
    called.current = true;
    rule();
  }, [judgeDue]);

  const withMajority = Boolean(courtCase?.ruling && courtCase.ruling === courtCase.myVote);
  useEffect(() => {
    if (!withMajority || seatedCelebrated) return;
    setSeated(true);
    store.markSeated();
  }, [withMajority, seatedCelebrated]);

  const castVote = (choice: Choice) => run('vote', () => store.vote(id, choice), 'Your vote didn’t reach the court.');

  const review = (choice: Review) => run('review', () => store.reviewSentence(id, choice), 'Your rating didn’t send.');

  const closeVoting = () =>
    confirmAction({
      title: 'Close the voting?',
      message: 'No one can vote after this. Fewer than 3 votes, or a tie, is a hung jury.',
      confirmLabel: 'Close voting',
      onConfirm: rule,
    });

  const sendDefense = async () => {
    if (draft.trim().length < 20) return setError('Give the court at least a couple of sentences.');
    if (await run('defense', () => store.submitDefense(id, draft.trim()), 'Your side didn’t send.')) setDraft('');
  };

  const sendRebuttal = async () => {
    if (!draft.trim()) return setError('Write your rebuttal first.');
    if (await run('rebuttal', () => store.sendRebuttal(id, draft.trim()), 'Your rebuttal didn’t send.')) setDraft('');
  };

  const invite = () => {
    if (!courtCase?.code) return;
    shareText(`Court is in session: “${courtCase.title}” Be on my jury in The Group Chat Court. Case code ${courtCase.code}\n${inviteLink(courtCase.code)}`);
  };

  const summonsURL = courtCase?.summons ? summonsLink(courtCase.summons.token) : null;

  const copySummons = async () => {
    if (!summonsURL) return;
    await Clipboard.setStringAsync(summonsURL);
    setSummonsCopied(true);
  };

  const sendSummons = async () => {
    if (!courtCase || !summonsURL) return;
    if (!(await shareText(`You’ve been summoned. Tell your side of “${courtCase.title}” within 48 hours:\n${summonsURL}`))) await copySummons();
  };

  const goOn = () =>
    confirmAction({
      title: 'Continue with one side?',
      message: 'Voting opens now. The case is marked “One Side Only” and the judge goes easier.',
      confirmLabel: 'Open voting',
      onConfirm: () => run('continue', () => store.continueOneSided(id), 'The case didn’t open. Try again.'),
    });

  const takePrivate = () =>
    confirmAction({
      title: 'Make this case private?',
      message: 'It leaves the public lists, shared links stop working and strangers can’t open it. You can’t make it public again.',
      confirmLabel: 'Make private',
      onConfirm: () => run('private', () => store.makePrivate(id), 'The case is still public. Try again.'),
    });

  const leave = async (key: string, fn: () => Promise<void>, fallback: string) => {
    if (!(await run(key, fn, fallback))) return;
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };

  const removeCase = () =>
    confirmDelete({
      title: courtCase?.summons ? 'Cancel this case?' : 'Delete this case?',
      message: 'Its votes go too, and every link to it stops working.',
      confirmLabel: courtCase?.summons ? 'Cancel case' : 'Delete case',
      onConfirm: () => leave('delete', () => store.deleteCase(id), 'The case wasn’t deleted. Try again.'),
    });

  const reportCase = () =>
    confirmDelete({
      title: 'Report this case?',
      message: 'You won’t see it again. Use this for harassment, real names of outsiders or anything unsafe. Several reports hide a case until the court reviews it.',
      confirmLabel: 'Report',
      onConfirm: () => leave('report', () => store.report(id), 'The report didn’t send.'),
    });

  const blockPerson = () =>
    confirmDelete({
      title: courtCase?.role === 'plaintiff' ? 'Block the other side?' : 'Block whoever filed this?',
      message: 'You won’t see each other’s cases. They aren’t told.',
      confirmLabel: 'Block',
      onConfirm: () => leave('block', () => store.block(id), 'The block didn’t go through.'),
    });

  const askRemoval = async () => {
    if ((removal ?? '').trim().length < 5) return setError('Say briefly why this case is about you.');
    if (!(await run('removal', () => store.requestRemoval(id, (removal ?? '').trim()), 'The request didn’t send.'))) return;
    setRemoval(null);
    explain('Request sent', 'The court will review this case. If it’s removed, every link to it stops working.');
    refresh();
  };

  const onRefresh = async () => {
    setRefreshing(true);
    setError(null);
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
    seated,
    draft,
    setDraft,
    removal,
    setRemoval,
    refreshing,
    onRefresh,
    castVote,
    review,
    rule,
    closeVoting,
    sendDefense,
    sendRebuttal,
    invite,
    sendSummons,
    copySummons,
    summonsCopied,
    goOn,
    takePrivate,
    removeCase,
    reportCase,
    blockPerson,
    askRemoval,
  };
}
