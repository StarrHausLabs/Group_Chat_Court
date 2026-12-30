import { useEffect, useState } from 'react';

import { refreshJudges } from '@/features/purchases/utils/apply-purchases';
import { useRewardsStore } from '@/features/rewards/store/rewards-store';

const MINUTE = 60_000;

/** Whole minutes left on the Court Pass, or 0 without one. Counts down on its own. */
export function useCourtPass(): number {
  const until = useRewardsStore((s) => s.rewards?.passUntil ?? null);
  const [now, setNow] = useState(() => Date.now());
  const left = until ? Date.parse(until) - now : 0;

  useEffect(() => {
    if (!until) return;
    const remaining = Date.parse(until) - Date.now();
    setNow(Date.now());
    if (remaining <= 0) return;
    // On the minute, and once more right as it ends.
    const timer = setTimeout(
      () => {
        setNow(Date.now());
        if (Date.parse(until) <= Date.now()) refreshJudges().catch(() => {});
      },
      Math.min((remaining % MINUTE) + 50, remaining + 50),
    );
    return () => clearTimeout(timer);
  }, [until, now]);

  return left > 0 ? Math.ceil(left / MINUTE) : 0;
}

/** "24 minutes", "3 hours", "6 days". */
export function passLength(minutes: number): string {
  if (minutes < 90) return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `${hours} hours`;
  return `${Math.round(hours / 24)} days`;
}
