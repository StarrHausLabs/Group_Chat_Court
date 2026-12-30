import { Component, type ErrorInfo, type ReactNode } from 'react';

import { CrashScreen } from '@/features/crash/components/crash-screen';
import { reportCrash, useCrashStore } from '@/features/crash/store/crash-store';

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown, info: ErrorInfo) {
    reportCrash(error, 'screen', info.componentStack ?? '');
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

/** Wraps the whole app: a fatal error shows what went wrong instead of closing it. */
export function CrashGate({ children }: { children: ReactNode }) {
  const crash = useCrashStore((s) => s.crash);
  return crash ? <CrashScreen crash={crash} /> : <Boundary>{children}</Boundary>;
}
