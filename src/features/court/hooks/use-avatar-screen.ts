import { useEffect, useState } from 'react';
import { Presets } from 'react-native-pulsar';

import { useCourtStore } from '@/features/court/store/court-store';
import type { AvatarPart, AvatarParts } from '@/features/court/types/avatar';
import { DEFAULT_AVATAR, randomAvatar } from '@/features/court/utils/avatar';

export function useAvatarScreen() {
  const saved = useCourtStore((s) => s.avatar);
  const [draft, setDraft] = useState<AvatarParts>(saved ?? DEFAULT_AVATAR);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    useCourtStore
      .getState()
      .loadAvatar()
      .then(() => {
        const fresh = useCourtStore.getState().avatar;
        if (fresh) setDraft(fresh);
      })
      .catch(() => {});
  }, []);

  const set = (part: AvatarPart, value: number) => {
    setMessage(null);
    setDraft((d) => ({ ...d, [part]: value }));
  };

  const randomize = () => {
    Presets.System.impactMedium();
    setMessage(null);
    setDraft(randomAvatar());
  };

  const save = async () => {
    setBusy(true);
    setMessage(null);
    try {
      await useCourtStore.getState().saveAvatar(draft);
      Presets.System.notificationSuccess();
      setMessage('Saved. You’ll show up like this on the leaderboard.');
    } catch (e) {
      setMessage(e instanceof Error && e.message ? e.message : 'That avatar couldn’t be saved. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const changed = JSON.stringify(draft) !== JSON.stringify(saved);
  return { draft, set, randomize, save, busy, message, changed, hasSaved: Boolean(saved) };
}
