import * as Linking from 'expo-linking';
import { router, type Href } from 'expo-router';
import { useEffect, useRef } from 'react';

/** The case, invite or summons a link points to, in this app's own paths. */
function targetOf(url: string): Href | null {
  const { hostname, path, scheme } = Linking.parse(url);
  const full = /^https?$/.test(scheme ?? '') ? path : [hostname, path].filter(Boolean).join('/');
  return /^(case|join|claim)\/[\w-]+$/.test(full ?? '') ? (`/${full}` as Href) : null;
}

/** Someone who opens a link while signed out lands on the case once they've signed in. */
export function usePendingLink(signedIn: boolean) {
  const url = Linking.useLinkingURL();
  const waiting = useRef<string | null>(null);
  const seen = useRef<string | null>(null);

  useEffect(() => {
    if (!url || seen.current === url) return;
    if (!signedIn) {
      waiting.current = url;
      return;
    }
    seen.current = url;
    // Opened while signed in: the router has already gone there.
    if (waiting.current !== url) return;
    waiting.current = null;
    const target = targetOf(url);
    if (!target) return;
    // The signed-in screens mount after this effect.
    const timer = setTimeout(() => router.push(target), 0);
    return () => clearTimeout(timer);
  }, [url, signedIn]);
}
