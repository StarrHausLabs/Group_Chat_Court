import { router } from 'expo-router';
import { useState } from 'react';

import { useAuth } from '@/features/auth/auth-context';
import { useCourtStore } from '@/features/court/store/court-store';
import type { Deadline } from '@/features/court/types/court';
import { CATEGORIES } from '@/features/court/utils/verdicts';

export function useFileCaseScreen() {
  const { user } = useAuth();
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [title, setTitle] = useState('Am I wrong for ');
  const [story, setStory] = useState('');
  const [defendantName, setDefendantName] = useState('');
  const [anonymous, setAnonymous] = useState(true);
  const [isPublic, setIsPublic] = useState(false);
  const [deadline, setDeadline] = useState<Deadline>(24);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setError(null);
    if (title.trim().length < 8) return setError('Give your case a question the jury can answer.');
    if (story.trim().length < 20) return setError('Tell the court what happened in a few sentences.');
    if (!defendantName.trim()) return setError('Who’s on the other side? A first name or nickname is enough.');
    setBusy(true);
    try {
      const c = await useCourtStore.getState().fileCase({
        title: title.trim(),
        story: story.trim(),
        category,
        defendantName: defendantName.trim(),
        anonymous,
        authorName: user?.name || 'A plaintiff',
        isPublic,
        deadlineHours: deadline,
      });
      router.replace(`/case/${c.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'The case didn’t file. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return { category, setCategory, title, setTitle, story, setStory, defendantName, setDefendantName, anonymous, setAnonymous, isPublic, setIsPublic, deadline, setDeadline, error, busy, submit };
}
