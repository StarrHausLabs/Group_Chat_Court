import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useAuth } from '@/features/auth/auth-context';
import { useCourtStore } from '@/features/court/store/court-store';
import { authClient } from '@/lib/auth';
import { apiGet } from '@/lib/api';
import { confirmDelete } from '@/lib/confirm';

export function useRecordScreen() {
  const { user, signOut } = useAuth();
  const record = useCourtStore((s) => s.record);
  const [refreshing, setRefreshing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isAdmin, setAdmin] = useState(false);
  const [nickname, setNickname] = useState<string | null>(null);
  const [nicknameError, setNicknameError] = useState<string | null>(null);

  // Memoized: an unstable callback makes useFocusEffect refetch after every render.
  const load = useCallback(async () => {
    try {
      await useCourtStore.getState().loadRecord();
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

  const saveNickname = async () => {
    if (nickname === null) return;
    setNicknameError(null);
    try {
      await useCourtStore.getState().saveNickname(nickname);
      setNickname(null);
    } catch (e) {
      setNicknameError(e instanceof Error ? e.message : 'Your nickname didn’t save.');
    }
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

  return { isAdmin, nickname, setNickname, saveNickname, nicknameError, user, record, refreshing, onRefresh, signOut, deleting, setDeleting, password, setPassword, error, closeAccount };
}
