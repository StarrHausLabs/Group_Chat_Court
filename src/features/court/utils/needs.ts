import type { CaseInfo, Need } from '@/features/court/types/court';

/** What a juror can say is missing. Matches NEEDS on the server. */
export const NEED_LABELS: Record<Need, string> = {
  start: 'How it started',
  proof: 'Proof, like a text or receipt',
  often: 'How often this happens',
  agreed: 'What was agreed',
};

export const NEEDS = Object.keys(NEED_LABELS) as Need[];

export const DETAIL_MAX = 500;

export function totalAsks(info: CaseInfo): number {
  return info.needs ? NEEDS.reduce((sum, need) => sum + (info.needs?.[need] ?? 0), 0) : 0;
}
