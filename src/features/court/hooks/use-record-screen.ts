import { useFocusEffect } from 'expo-router';
import { useState } from 'react';

import { useAuth } from '@/features/auth/auth-context';
import { useCourtStore } from '@/features/court/store/court-store';
import { authClient } from '@/lib/auth';
import { confirmDelete } from '@/lib/confirm';

export function useRecordScreen() {
  const { user, signOut } = useAuth();
  const record = useCourtStore((s) => s.record);
  const [refreshing, setRefreshing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      await useCourtStore.getState().loadRecord();
    } catch {
      // keep the last record on screen
    }
  };

  useFocusEffect(() => {
    load();
  });

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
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
          await useCourtStore.getState().wipe();
          const { error: authError } = await authClient.deleteUser({ password });
          if (authError) throw new Error(authError.message ?? 'That password didn’t match.');
          await signOut();
        } catch (e) {
          setError(e instanceof Error ? e.message : 'The account couldn’t be deleted.');
        }
      },
    });
  };

  return { user, record, refreshing, onRefresh, signOut, deleting, setDeleting, password, setPassword, error, closeAccount };
}
