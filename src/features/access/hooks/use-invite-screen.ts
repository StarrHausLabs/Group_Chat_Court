import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { inviteTokenIn } from '@/features/access/utils/invite-token';
import { useAuth } from '@/features/auth/auth-context';
import { ApiError, apiPost } from '@/lib/api';
import { buzz } from '@/lib/haptics';

export function useInviteScreen() {
  const { user, fetchUser } = useAuth();
  const { token } = useLocalSearchParams<{ token?: string }>();
  const [pasted, setPasted] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [accepted, setAccepted] = useState(false);

  const fromLink = inviteTokenIn(token ?? '');

  const accept = async () => {
    setError(null);
    const invite = inviteTokenIn(pasted) ?? fromLink;
    if (!invite) return setError('That doesn’t look like an invite. Copy the whole link from the email.');
    setBusy(true);
    try {
      await apiPost('/access/invites/redeem', { token: invite });
      buzz.success();
      setAccepted(true);
    } catch (e) {
      if (!(e instanceof ApiError)) return setError('You look offline. Check your connection and try again.');
      if (e.body.role === 'admin') return setAccepted(true);
      setError(e.message);
      // Shows the confirm-your-email card if that's what's missing.
      if (e.code === 'email_not_confirmed') await fetchUser();
    } finally {
      setBusy(false);
    }
  };

  const leave = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return { email: user?.email ?? '', fromLink, pasted, setPasted, busy, error, accepted, accept, leave };
}
