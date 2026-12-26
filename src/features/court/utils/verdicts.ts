import type { Choice, CourtRecord, Ruling } from '@/features/court/types/court';

export const CHOICES: { value: Choice; label: string; hint: string; tone: string }[] = [
  { value: 'guilty', label: 'Guilty', hint: 'They’re in the wrong', tone: 'guilty' },
  { value: 'not_guilty', label: 'Not guilty', hint: 'They’re in the right', tone: 'innocent' },
  { value: 'both', label: 'Both wrong', hint: 'Everyone’s to blame', tone: 'split' },
  { value: 'evidence', label: 'Need proof', hint: 'Can’t rule yet', tone: 'rule' },
];

export const CATEGORIES = ['Dating', 'Marriage', 'Family', 'Roommates', 'Friendships', 'Work', 'Money'] as const;

export const RULING_STAMP: Record<Ruling, string> = {
  guilty: 'GUILTY',
  not_guilty: 'NOT GUILTY',
  both: 'BOTH GUILTY',
  dismissed: 'DISMISSED',
};

export function rulingToChoice(ruling: Ruling): Choice {
  if (ruling === 'dismissed') return 'evidence';
  return ruling;
}

export function choiceLabel(choice: Choice): string {
  return CHOICES.find((c) => c.value === choice)?.label ?? choice;
}

export function share(counts: Record<Choice, number>, total: number, choice: Choice): number {
  if (!total) return 0;
  return Math.round((counts[choice] / total) * 100);
}

export function caseNumber(id: string): string {
  let hash = 0;
  for (const ch of id) hash = (hash * 31 + ch.charCodeAt(0)) % 10000;
  return `CASE NO. ${String(hash).padStart(4, '0')}`;
}

export function shareLine(title: string, ruling: Ruling, pct: number): string {
  const subject = title.replace(/^am i wrong for\s*/i, '').replace(/\?$/, '');
  if (ruling === 'not_guilty') return `${pct}% of the jury says I’m NOT wrong for ${subject}.`;
  if (ruling === 'guilty') return `The court found me GUILTY of ${subject}. ${pct}% of the jury agreed.`;
  if (ruling === 'both') return `The court says we’re BOTH wrong about ${subject}.`;
  return `The court dismissed my case about ${subject}.`;
}

export function juryPersonality(record: CourtRecord): { title: string; blurb: string } {
  if (record.votes < 3) return { title: 'Juror in training', blurb: 'Vote on three cases and the court will size you up.' };
  const { guilty, not_guilty, both, evidence } = record.split;
  const top = Math.max(guilty, not_guilty, both, evidence);
  if (top === guilty) return { title: 'The Hanging Judge', blurb: 'You’ve rarely met a plaintiff you couldn’t convict.' };
  if (top === not_guilty) return { title: 'The Public Defender', blurb: 'Everyone deserves fries, and the benefit of the doubt.' };
  if (top === both) return { title: 'The Diplomat', blurb: 'In your courtroom, nobody walks out clean.' };
  return { title: 'The Skeptic', blurb: 'Receipts, screenshots, timestamps. Then we’ll talk.' };
}

export function timeLeft(closesAt: string | null | undefined): string | null {
  if (!closesAt) return null;
  const ms = new Date(closesAt).getTime() - Date.now();
  if (ms <= 0) return 'Voting closed';
  const hours = Math.floor(ms / 3_600_000);
  if (hours >= 48) return `Closes in ${Math.floor(hours / 24)} days`;
  if (hours >= 1) return `Closes in ${hours}h`;
  return `Closes in ${Math.max(1, Math.floor(ms / 60_000))}m`;
}
