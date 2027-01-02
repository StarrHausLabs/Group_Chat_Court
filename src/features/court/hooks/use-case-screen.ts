import { router } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { useEffect, useRef, useState } from 'react';

import { useNow } from '@/features/court/hooks/use-now';
import { shareText } from '@/features/court/hooks/use-share-case';
import { useCourtStore } from '@/features/court/store/court-store';
import type { Choice, Scale, Statement, UpdateKind } from '@/features/court/types/court';
import { isClosed } from '@/features/court/utils/deadline';
import { inviteLink, summonsLink } from '@/features/court/utils/links';
import { NEEDS, NEED_LABELS } from '@/features/court/utils/needs';
import { REPORT_REASONS, explainRefusal, withConsent } from '@/features/court/utils/refusal';
import { useNotifications } from '@/features/notifications/notification-context';
import { ApiError } from '@/lib/api';
import { chooseOne, confirmAction, confirmDelete, explain } from '@/lib/confirm';
import { buzz } from '@/lib/haptics';
import { countFinishedVote } from '@/lib/rating';

function message(e: unknown, fallback: string) {
  if (e instanceof ApiError && e.code === 'paused') return 'This case is paused while the court reviews it.';
  return explainRefusal(e, fallback);
}

/** The Flip: first vote on one story, the other side revealed, then keep or flip. */
type FlipStage = 'first' | 'confirm' | 'repick';

/** Forms that show their own message beside their button. Every other message goes at the foot of the case. */
const FORMS = ['defense', 'rebuttal', 'add-info', 'statement', 'aftermath', 'verdict'];

export function useCaseScreen(id: string) {
  const courtCase = useCourtStore((s) => s.cases[id]);
  const seatedCelebrated = useCourtStore((s) => s.seatedCelebrated);
  const { offerOnce } = useNotifications();
  const store = useCourtStore.getState();
  const [problem, setProblem] = useState<{ text: string; at: string | null } | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [justRuled, setJustRuled] = useState(false);
  const [seated, setSeated] = useState(false);
  const [draft, setDraft] = useState('');
  const [infoDraft, setInfoDraft] = useState('');
  const [aftermathDraft, setAftermathDraft] = useState('');
  const [updateKind, setUpdateKind] = useState<UpdateKind>('aftermath');
  const [removal, setRemoval] = useState<string | null>(null);
  const [summonsCopied, setSummonsCopied] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [firstVote, setFirstVote] = useState<Choice | null>(null);
  const [flipStage, setFlipStage] = useState<FlipStage>('first');

  const setError = (text: string | null, at: string | null = null) => setProblem(text ? { text, at } : null);
  const formError = (form: string) => (problem?.at === form ? problem.text : null);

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
      setError(message(e, fallback), key);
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

  // Any vote seats you. Being with the majority isn't what makes a juror.
  const judged = Boolean(courtCase?.ruling && courtCase.myVote);
  useEffect(() => {
    if (!judged || seatedCelebrated) return;
    setSeated(true);
    store.markSeated();
  }, [judged, seatedCelebrated]);

  /** Sends a vote or a scale call, then offers notifications once nothing is left to decide. */
  const decide = async (key: string, fn: () => Promise<unknown>, fallback: string) => {
    const ok = await run(key, fn, fallback);
    if (ok && !useCourtStore.getState().cases[id]?.needsScale) {
      offerOnce();
      countFinishedVote();
    }
    return ok;
  };

  const castVote = (choice: Choice) => decide('vote', () => store.vote(id, choice), 'Your vote didn’t reach the court.');

  const flipping = Boolean(courtCase && courtCase.flip && courtCase.role === 'juror' && !courtCase.myVote && !closed && !courtCase.paused);

  const castFirst = (choice: Choice) => {
    buzz.heavy();
    setFirstVote(choice);
    setFlipStage('confirm');
  };

  const keepVote = () => (firstVote ? decide('vote', () => store.vote(id, firstVote, firstVote), 'Your vote didn’t reach the court.') : null);

  const flipVote = () => setFlipStage('repick');

  const castFinal = (choice: Choice) => decide('vote', () => store.vote(id, choice, firstVote), 'Your vote didn’t reach the court.');

  const pickScale = (scale: Scale) => decide('scale', () => store.callScale(id, scale), 'That didn’t send. Try again.');

  const sendStatement = async (text: string) => {
    if (text.length < 2) return false;
    let held: string | null = null;
    const ok = await run(
      'statement',
      async () => {
        held = await withConsent(() => store.makeStatement(id, text));
      },
      'Your comment didn’t send.',
    );
    if (ok && held) explain('Waiting for a quick review', held);
    return ok;
  };

  const deleteStatement = () =>
    confirmDelete({
      title: 'Delete your comment?',
      message: 'You can’t add another one to this case.',
      onConfirm: () => run('statement-delete', () => store.deleteStatement(id), 'Your comment wasn’t deleted.'),
    });

  const agreeStatement = (key: string) => run(`agree-${key}`, () => store.agreeStatement(id, key), 'That didn’t count. Try again.');

  const reportStatement = (st: Statement) =>
    chooseOne({
      title: 'Why are you reporting it?',
      message: 'The juror isn’t told who reported it.',
      options: REPORT_REASONS,
      onPick: async (reason) => {
        if (await run('statement-report', () => store.reportStatement(id, st.key, reason), 'The report didn’t send.')) {
          explain('Thanks for reporting', 'The court will review it. Comments with several reports are hidden until then.');
        }
      },
    });

  const blockJuror = (st: Statement) =>
    confirmDelete({
      title: 'Block this juror?',
      message: 'You won’t see their comments or cases. They aren’t told.',
      confirmLabel: 'Block',
      onConfirm: () => run('statement-block', () => store.blockStatement(id, st.key), 'The block didn’t go through.'),
    });

  const statementMore = (st: Statement) =>
    chooseOne({ title: 'This comment', options: ['Report it', 'Block this juror'], onPick: (o) => (o === 'Report it' ? reportStatement(st) : blockJuror(st)) });

  const toggleStatements = () => {
    const off = !courtCase?.statementsOff;
    confirmAction({
      title: off ? 'Turn comments off?' : 'Turn comments back on?',
      message: off ? 'Jurors can’t add comments and the ones already here are hidden.' : 'Jurors can explain their votes again.',
      confirmLabel: off ? 'Turn off' : 'Turn on',
      onConfirm: () => run('statements-off', () => store.setStatementsOff(id, off), 'That didn’t change. Try again.'),
    });
  };

  const closeVoting = () =>
    confirmAction({
      title: 'Close the voting?',
      message: 'No one can vote after this. Fewer than 3 votes, or a tie, is a hung jury.',
      confirmLabel: 'Close voting',
      onConfirm: rule,
    });

  const sendDefense = async () => {
    if (draft.trim().length < 20) return setError('Give the court at least a couple of sentences.', 'defense');
    if (await run('defense', () => withConsent(() => store.submitDefense(id, draft.trim())), 'Your side didn’t send.')) setDraft('');
  };

  const sendRebuttal = async () => {
    if (!draft.trim()) return setError('Write your rebuttal first.', 'rebuttal');
    if (await run('rebuttal', () => withConsent(() => store.sendRebuttal(id, draft.trim())), 'Your rebuttal didn’t send.')) setDraft('');
  };

  const askInfo = () =>
    chooseOne({
      title: 'What’s missing?',
      message: 'Both sides are told what’s needed, not who asked. This isn’t a vote, and you can still vote any time.',
      options: NEEDS.map((need) => NEED_LABELS[need]),
      onPick: async (label) => {
        const need = NEEDS.find((n) => NEED_LABELS[n] === label);
        if (!need) return;
        if (await run('ask-info', () => store.askInfo(id, need), 'That didn’t send. Try again.')) {
          explain('Sent to both sides', 'If they add something, you’ll see it on this case.');
        }
      },
    });

  const addInfo = async () => {
    if (!infoDraft.trim()) return setError('Write the missing details first.', 'add-info');
    if (await run('add-info', () => withConsent(() => store.addInfo(id, infoDraft.trim())), 'Your details didn’t send.')) setInfoDraft('');
  };

  const tellAftermath = async () => {
    if (aftermathDraft.trim().length < 10) return setError('Tell the jury what happened in a sentence or two.', 'aftermath');
    if (await run('aftermath', () => withConsent(() => store.tellAftermath(id, updateKind, aftermathDraft.trim())), 'That didn’t send. Try again.')) setAftermathDraft('');
  };

  const invite = () => {
    if (!courtCase?.code) return;
    shareText(`Court is in session: “${courtCase.title}” Be on my jury in Mountain v. Molehill. Case code ${courtCase.code}\n${inviteLink(courtCase.code)}`);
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
    chooseOne({
      title: 'Why are you reporting this case?',
      message: 'You won’t see it again, and no one is told who reported it.',
      options: REPORT_REASONS,
      onPick: (reason) => leave('report', () => store.report(id, reason), 'The report didn’t send.'),
    });

  /** The filer keeps their case, so this one goes to the owner without leaving the screen. */
  const reportSentence = () =>
    confirmAction({
      title: 'Report the judge’s sentence?',
      message: 'AI wrote it, and it can get things wrong. The owner of the app will review it.',
      confirmLabel: 'Report it',
      onConfirm: async () => {
        if (await run('report', () => store.reportSentence(id), 'The report didn’t send.')) explain('Thanks for reporting', 'The owner will review the sentence.');
      },
    });

  const flagMadeUp = () =>
    confirmAction({
      title: 'Think this story is made up?',
      message: 'Only flag it if you really think it never happened. It’s not for stories or people you don’t like. If enough jurors agree, it leaves public view and the owner reviews it.',
      confirmLabel: 'Flag it',
      onConfirm: async () => {
        let hidden = false;
        const ok = await run(
          'made-up',
          async () => {
            hidden = await store.flagMadeUp(id);
          },
          'The flag didn’t send. Try again.',
        );
        if (!ok) return;
        explain('Thanks, it’s flagged', hidden ? 'Enough jurors agreed, so this case just left public view.' : 'It stays up unless enough jurors agree with you.');
        if (hidden) refresh();
      },
    });

  const explainVerified = () => router.push('/rules?part=truth');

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
    error: problem && !FORMS.includes(problem.at ?? '') ? problem.text : null,
    formError,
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
    flipping,
    flipStage,
    firstVote,
    castFirst,
    keepVote,
    flipVote,
    castFinal,
    pickScale,
    sendStatement,
    deleteStatement,
    agreeStatement,
    statementMore,
    toggleStatements,
    rule,
    closeVoting,
    sendDefense,
    sendRebuttal,
    infoDraft,
    setInfoDraft,
    askInfo,
    addInfo,
    aftermathDraft,
    setAftermathDraft,
    updateKind,
    setUpdateKind,
    tellAftermath,
    invite,
    sendSummons,
    copySummons,
    summonsCopied,
    goOn,
    takePrivate,
    removeCase,
    reportCase,
    reportSentence,
    flagMadeUp,
    explainVerified,
    blockPerson,
    askRemoval,
  };
}
