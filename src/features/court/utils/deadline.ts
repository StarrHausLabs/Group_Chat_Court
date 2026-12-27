const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

export function isClosed(closesAt: string | null, now: number): boolean {
  return closesAt !== null && Date.parse(closesAt) <= now;
}

/** "2d 4h", "3h 24m", "12m", "under a minute". */
export function duration(until: string, now: number): string {
  const left = Date.parse(until) - now;
  if (left < MINUTE) return 'under a minute';
  const days = Math.floor(left / DAY);
  const hours = Math.floor((left % DAY) / HOUR);
  const minutes = Math.floor((left % HOUR) / MINUTE);
  if (days) return `${days}d ${hours}h`;
  return hours ? `${hours}h ${minutes}m` : `${minutes}m`;
}

/** "Closes in 3h 24m", "Voting closed". */
export function closesIn(closesAt: string, now: number): string {
  return isClosed(closesAt, now) ? 'Voting closed' : `Closes in ${duration(closesAt, now)}`;
}

export function closingTime(closesAt: string): string {
  return new Date(closesAt).toLocaleString(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}
