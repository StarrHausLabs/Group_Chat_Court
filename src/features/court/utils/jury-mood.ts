import type { Choice, Ruling } from '@/features/court/types/court';

/** Same line as the server's STRONG_AT: from here up, it wasn't close. */
const STRONG_AT = 0.65;

/** How the jury behaved, as a name and a line. Every closed case has one. */
export function juryMood(counts: Record<Choice, number> | null, ruling: Ruling): { title: string; line: string } {
  const total = counts ? counts.side_a + counts.side_b + counts.both + counts.no_one : 0;
  if (ruling === 'hung') return { title: 'Hung Jury', line: total < 3 ? 'Not enough votes to decide.' : 'A perfect tie. Nobody would budge.' };
  if (!counts || !total) return { title: 'Case Closed', line: 'The jury has made up its mind.' };
  const share = counts[ruling] / total;
  if (share === 1) return { title: 'The Jury Has Spoken', line: `All ${total} jurors agreed. Every single one.` };
  if (share >= STRONG_AT) return { title: 'Case Closed', line: 'It wasn’t close.' };
  return { title: 'Divided Court', line: 'It was close. People will argue about this one.' };
}
