/** How long a theme can be tried for free, once a day each. */
export const PREVIEW_MS = 2 * 60_000;

/** The phone's own calendar day. */
export const today = (now = Date.now()) => new Date(now).toDateString();

/** Time left, or 0 when it's over. A clock turned back doesn't buy more time. */
export function previewLeft(ends: number | null, now = Date.now()): number {
  if (ends === null) return 0;
  const left = ends - now;
  return left > PREVIEW_MS || left <= 0 ? 0 : left;
}

/** "1:05" */
export function clock(ms: number): string {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
