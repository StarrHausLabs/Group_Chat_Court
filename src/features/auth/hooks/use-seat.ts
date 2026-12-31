import type { Href } from 'expo-router';

import { useAuth } from '@/features/auth/auth-context';
import { useUsernameStore } from '@/features/username/store/username-store';
import { useWelcomeStore } from '@/features/welcome/store/welcome-store';

/**
 * How far in someone is, and the one screen they can start from. The router ignores a move to a
 * screen that's closed to them, so a button that means "take me in" goes to `start`, never to '/'.
 */
export function useSeat() {
  const signedIn = !!useAuth().user;
  const welcomed = useWelcomeStore((s) => s.seen);
  const unnamed = useUsernameStore((s) => s.status === 'needed');

  const needsWelcome = signedIn && !welcomed;
  const needsName = signedIn && welcomed && unnamed;
  const ready = signedIn && !needsWelcome && !needsName;

  const startRoute = (): Href => {
    if (!signedIn) return '/sign-in?account=1';
    if (needsWelcome) return '/welcome';
    return needsName ? '/username' : '/';
  };

  return { signedIn, needsWelcome, needsName, ready, start: startRoute() };
}
