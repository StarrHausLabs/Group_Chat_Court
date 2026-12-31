import type { CourtCase } from '@/features/court/types/court';

/** A made-up case for previewing card styles in the shop. Only the fields the card reads. */
export const SAMPLE_CASE = {
  id: 'sample',
  title: 'Who ate the last slice of birthday cake?',
  sideA: 'CakeKeeper',
  sideB: 'MidnightFork',
  story: 'I saved the last slice for later and it vanished overnight.',
  ruling: 'side_b',
  counts: { side_a: 4, side_b: 14, both: 2, no_one: 1 },
  total: 21,
  verdict: { sentence: 'MidnightFork bakes a whole new cake and writes “sorry” on it in icing.' },
  flipStats: null,
  closesAt: null,
} as unknown as CourtCase;
