import { router } from 'expo-router';
import { useEffect, useState } from 'react';

import { useCourtStore } from '@/features/court/store/court-store';
import { freeJudge, useExtrasStore } from '@/features/court/store/extras-store';
import type { Judge } from '@/features/court/types/court';
import { CATEGORIES, JUDGES } from '@/features/court/utils/verdicts';
import { explainRefusal, withConsent } from '@/features/court/utils/refusal';
import { useNotifications } from '@/features/notifications/notification-context';
import { useUsernameStore } from '@/features/username/store/username-store';
import { confirmAction, explain } from '@/lib/confirm';

const DEFAULT_PUBLIC_HOURS = 72;

export function useFileCaseScreen() {
  const owned = useCourtStore((s) => s.ownedJudges);
  const week = useExtrasStore((s) => s.weekJudge);
  const loadWeekJudge = useExtrasStore((s) => s.loadWeekJudge);
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [title, setTitle] = useState('Am I wrong for ');
  const [story, setStory] = useState('');
  const [evidence, setEvidence] = useState('');
  const username = useUsernameStore((s) => s.name);
  const [sideB, setSideB] = useState('');
  const { offerOnce } = useNotifications();
  const [twoSided, setTwoSided] = useState(true);
  const [flip, setFlip] = useState(true);
  const [isPublic, setPublic] = useState(false);
  const [anonymous, setAnonymous] = useState(false);
  const [comments, setComments] = useState(true);
  const [votingHours, setVotingHours] = useState<number | null>(null);
  const [judge, setJudge] = useState<Judge>('main');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    loadWeekJudge().catch(() => {});
  }, [loadWeekJudge]);

  // Judge of the Week is free for everyone, next to the ones they own.
  const free = freeJudge(week);
  const judges = JUDGES.filter((j) => j.value === 'main' || j.value === free || owned.includes(j.value)).map((j) => ({
    value: j.value,
    name: j.value === free && !owned.includes(j.value) ? `${j.name} · Free this week` : j.name,
  }));

  // A public case always has a deadline; a private one can stay open.
  const choosePublic = (next: boolean) => {
    setPublic(next);
    if (next && votingHours === null) setVotingHours(DEFAULT_PUBLIC_HOURS);
  };

  const file = async () => {
    setBusy(true);
    try {
      const input = {
        title: title.trim(),
        story: story.trim(),
        evidence: evidence.trim(),
        category,
        sideB: sideB.trim(),
        twoSided,
        flip,
        isPublic,
        anonymous,
        comments,
        votingHours,
        judge,
      };
      const { courtCase, held } = await withConsent(() => useCourtStore.getState().fileCase(input));
      router.replace(`/case/${courtCase.id}`);
      if (held) explain('Waiting for a quick review', held);
      else offerOnce();
    } catch (e) {
      setError(explainRefusal(e, 'The case didn’t file. Try again.'));
    } finally {
      setBusy(false);
    }
  };

  const submit = () => {
    setError(null);
    if (title.trim().length < 8) return setError('Give your case a question the jury can answer.');
    if (story.trim().length < 20) return setError('Tell the court what happened in a few sentences.');
    if (!sideB.trim()) return setError('Give the other side a silly name.');
    if (username && username.toLowerCase() === sideB.trim().toLowerCase()) return setError('Give the other side a name that isn’t yours.');
    confirmAction({
      title: 'Before you post',
      message: 'Check that you left out real names, phone numbers, addresses, workplaces and schools, for you and for everyone in the story.',
      confirmLabel: 'It’s clean, file it',
      onConfirm: file,
    });
  };

  return {
    category,
    setCategory,
    title,
    setTitle,
    story,
    setStory,
    evidence,
    setEvidence,
    username,
    sideB,
    setSideB,
    twoSided,
    setTwoSided,
    flip,
    setFlip,
    isPublic,
    choosePublic,
    anonymous,
    setAnonymous,
    comments,
    setComments,
    votingHours,
    setVotingHours,
    judge,
    setJudge,
    judges,
    error,
    busy,
    submit,
  };
}
