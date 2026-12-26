const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export function isClosed(closesAt: string | null, now: number): boolean {
  return closesAt !== null && Date.parse(closesAt) <= now;
}

/** "Closes in 3h 24m", "Closes in 2d 4h", "Voting closed". */
export function closesIn(closesAt: string, now: number): string {
  const left = Date.parse(closesAt) - now;
  if (left <= 0) return 'Voting closed';
  if (left < MINUTE) return 'Closes in under a minute';
  const days = Math.floor(left / DAY);
  const hours = Math.floor((left % DAY) / HOUR);
  const minutes = Math.floor((left % HOUR) / MINUTE);
  if (days) return `Closes in ${days}d ${hours}h`;
  return hours ? `Closes in ${hours}h ${minutes}m` : `Closes in ${minutes}m`;
}

export function closingTime(closesAt: string): string {
  return new Date(closesAt).toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}
