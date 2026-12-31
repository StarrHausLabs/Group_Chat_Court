import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useAuth } from '@/features/auth/auth-context';
import { useCourtStore } from '@/features/court/store/court-store';
import { askForConsent } from '@/features/court/utils/refusal';
import { useRewardsStore } from '@/features/rewards/store/rewards-store';
import { authClient } from '@/lib/auth';
import { apiGet } from '@/lib/api';
import { confirmAction, confirmDelete, explain } from '@/lib/confirm';

export function useRecordScreen() {
  const { user, signOut } = useAuth();
  const record = useCourtStore((s) => s.record);
  const [refreshing, setRefreshing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isAdmin, setAdmin] = useState(false);
  const notices = useCourtStore((s) => s.notices);
  const [appealing, setAppealing] = useState<string | null>(null);
  const [appealText, setAppealText] = useState('');
  const [appealError, setAppealError] = useState<string | null>(null);

  // Memoized: an unstable callback makes useFocusEffect refetch after every render.
  const load = useCallback(async () => {
    try {
      await Promise.all([useCourtStore.getState().loadRecord(), useCourtStore.getState().loadNotices(), useCourtStore.getState().loadAvatar().catch(() => {}), useRewardsStore.getState().load().catch(() => {})]);
    } catch {
      // keep the last record on screen
    }
    // Only an admin sees the review queue; the server checks again on every request.
    const access = await apiGet<{ role: string | null }>('/access/me').catch(() => null);
    setAdmin(access?.role === 'admin');
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  /** `appealing` is a notice id, or 'account' for an account pause. */
  const sendAppeal = async () => {
    if (!appealing) return;
    setAppealError(null);
    if (appealText.trim().length < 5) return setAppealError('Tell the owner in a sentence why this should come back.');
    try {
      await useCourtStore.getState().appeal(appealText.trim(), appealing === 'account' ? null : appealing);
      setAppealing(null);
      setAppealText('');
      explain('Appeal sent', 'The owner of the court reviews every appeal personally.');
    } catch (e) {
      setAppealError(e instanceof Error ? e.message : 'Your appeal didn’t send.');
    }
  };

  const openAppeal = (id: string) => {
    setAppealError(null);
    setAppealText('');
    setAppealing(appealing === id ? null : id);
  };

  const setAiConsent = async (on: boolean) => {
    const court = useCourtStore.getState();
    const save = (send: () => Promise<void>) => send().catch(() => explain('That didn’t save', 'Check your connection and try again.'));
    if (on) {
      if (await askForConsent()) await save(court.giveConsent);
      return;
    }
    confirmAction({
      title: 'Stop sending to OpenAI?',
      message: 'You’ll be asked again before you post anything or change your username. You can still read cases and vote.',
      confirmLabel: 'Turn off',
      onConfirm: () => void save(court.withdrawConsent),
    });
  };

  const closeAccount = () => {
    setError(null);
    if (!password) return setError('Enter your password to confirm it’s you.');
    confirmDelete({
      title: 'Delete your account?',
      message: 'Your cases, votes and record are erased for good.',
      confirmLabel: 'Delete account',
      onConfirm: async () => {
        try {
          // Check the password before erasing anything: the wipe can't be undone.
          const { error: passwordError } = await authClient.signIn.email({ email: user?.email ?? '', password });
          if (passwordError) throw new Error(passwordError.message ?? 'That password didn’t match.');
          await useCourtStore.getState().wipe();
          const { error: authError } = await authClient.deleteUser({ password });
          if (authError) throw new Error(authError.message ?? 'The account couldn’t be deleted.');
          await signOut();
        } catch (e) {
          setError(e instanceof Error ? e.message : 'The account couldn’t be deleted.');
        }
      },
    });
  };

  return { notices, setAiConsent, appealing, openAppeal, appealText, setAppealText, appealError, sendAppeal, isAdmin, user, record, refreshing, onRefresh, signOut, deleting, setDeleting, password, setPassword, error, closeAccount };
}
