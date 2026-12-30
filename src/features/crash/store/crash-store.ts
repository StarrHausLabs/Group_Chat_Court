import { create } from 'zustand';

import type { Crash } from '@/features/crash/types/crash';

const started = Date.now();

interface CrashState {
  /** The first fatal error. Later ones are usually knock-on effects, so they never replace it. */
  crash: Crash | null;
}

export const useCrashStore = create<CrashState>()(() => ({ crash: null }));

export function reportCrash(error: unknown, caughtBy: Crash['caughtBy'], components = '') {
  if (useCrashStore.getState().crash) return;
  const e = error instanceof Error ? error : new Error(String(error));
  useCrashStore.setState({
    crash: { caughtBy, name: e.name, message: e.message, stack: e.stack ?? '', components, after: Date.now() - started },
  });
}

// A released app closes on any fatal error without saying why. This keeps it open so CrashGate can
// show the error. In development the usual red error screen stays in charge.
if (!__DEV__) {
  const previous = ErrorUtils.getGlobalHandler();
  ErrorUtils.setGlobalHandler((error: unknown, isFatal?: boolean) => {
    if (isFatal) return reportCrash(error, 'code');
    previous(error, isFatal);
  });
}
