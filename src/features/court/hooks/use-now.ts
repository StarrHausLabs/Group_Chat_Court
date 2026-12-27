import { useEffect, useState } from 'react';

const TICK = 15_000;

/** The current time, refreshed often enough for a countdown in minutes. */
export function useNow(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), TICK);
    return () => clearInterval(timer);
  }, []);
  return now;
}
