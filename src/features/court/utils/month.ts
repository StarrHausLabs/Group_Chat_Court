import type { Month } from '@/features/court/types/extras';

/** "December", from "2026-12". */
export function monthName(month: string): string {
  const [y, m] = month.split('-').map(Number);
  return new Date(y, m - 1, 15).toLocaleString('en-US', { month: 'long' });
}

/** The line that sums a month up. It reads their calls, never whether they agreed with anyone. */
export function monthLine(m: Month): string {
  if (m.votes === 0) return 'The bench was empty.';
  if (m.mountain === null || m.calls < 3) return 'Just getting comfortable on the bench.';
  if (m.mountain >= 70) return 'Everything was a mountain.';
  if (m.mountain <= 30) return 'Nothing could rattle you.';
  return 'Fair, balanced and a little nosy.';
}

/** Votes it takes before last month's recap is offered on Home. */
export const MONTH_MIN_VOTES = 5;
/** Days into a new month that Home offers it. */
export const MONTH_CARD_DAYS = 7;
