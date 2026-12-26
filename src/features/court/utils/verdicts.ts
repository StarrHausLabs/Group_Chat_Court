import type { Choice, CourtRecord, Judge, Review, Ruling } from '@/features/court/types/court';

export interface SideNames {
  sideA: string;
  sideB: string;
}

export const CHOICES: Choice[] = ['side_a', 'side_b', 'both', 'no_one'];

export const CATEGORIES = ['Dating', 'Marriage', 'Family', 'Roommates', 'Friendships', 'Work', 'Money'] as const;

export const DISCLAIMER = 'For entertainment only. Not legal advice.';

export const NICKNAME_MAX = 24;
export const REBUTTAL_MAX = 200;
export const RANKED_VOTES = 10;

export const RULING_STAMP: Record<Ruling, string> = {
  side_a: 'GUILTY',
  side_b: 'GUILTY',
  both: 'BOTH GUILTY',
  no_one: 'CASE DISMISSED',
  hung: 'HUNG JURY',
};

export const RULING_INK: Record<Ruling, string> = {
  side_a: 'text-guilty',
  side_b: 'text-guilty',
  both: 'text-split',
  no_one: 'text-innocent',
  hung: 'text-muted',
};

/** "Fry Thief is guilty", as the ballot reads. */
export function choiceLabel(choice: Choice, { sideA, sideB }: SideNames): string {
  return { side_a: `${sideA} is guilty`, side_b: `${sideB} is guilty`, both: 'Both are guilty', no_one: 'No one is guilty' }[choice];
}

export function findingLine(ruling: Ruling, names: SideNames): string {
  if (ruling === 'hung') return 'A tie, or fewer than 3 votes. No sentence.';
  if (ruling === 'no_one') return 'No one is guilty. It was a misunderstanding.';
  if (ruling === 'both') return `${names.sideA} and ${names.sideB} are both guilty.`;
  return `${choiceLabel(ruling, names)}.`;
}

export const REVIEWS: { value: Review; label: string }[] = [
  { value: 'too_soft', label: 'Too Soft' },
  { value: 'fair', label: 'Fair' },
  { value: 'too_harsh', label: 'Too Harsh' },
];

export const JUDGES: { value: Judge; name: string; blurb: string }[] = [
  { value: 'main', name: 'The Judge', blurb: 'Firm but funny.' },
  { value: 'sassy', name: 'Sassy', blurb: 'Raised eyebrow, sharp manners.' },
  { value: 'rude', name: 'Rude', blurb: 'Roasts what you did, never who you are.' },
  { value: 'lighthearted', name: 'Lighthearted', blurb: 'Everyone’s friends by dinner.' },
];

export function judgeName(judge: Judge): string {
  return JUDGES.find((j) => j.value === judge)?.name ?? 'The Judge';
}

export function share<T extends string>(counts: Record<T, number>, total: number, choice: T): number {
  if (!total) return 0;
  return Math.round((counts[choice] / total) * 100);
}

export function caseNumber(id: string): string {
  let hash = 0;
  for (const ch of id) hash = (hash * 31 + ch.charCodeAt(0)) % 10000;
  return `CASE NO. ${String(hash).padStart(4, '0')}`;
}

/** One line of the story for the share card. */
export function teaser(story: string): string {
  const line = story.replace(/\s+/g, ' ').trim();
  if (line.length <= 90) return line;
  const cut = line.slice(0, 89);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(' '), 40))}…`;
}

export function juryPersonality(record: CourtRecord): { title: string; blurb: string } {
  if (record.votes < 3) return { title: 'Juror in training', blurb: 'Vote on three cases and the court will size you up.' };
  const { side_a, side_b, both, no_one } = record.split;
  const top = Math.max(side_a, side_b, both, no_one);
  if (top === side_a) return { title: 'The Skeptic', blurb: 'Whoever files the case had better come with clean hands.' };
  if (top === side_b) return { title: 'The Loyal Friend', blurb: 'You hear a story and you take that person’s side.' };
  if (top === both) return { title: 'The Diplomat', blurb: 'In your courtroom, nobody walks out clean.' };
  return { title: 'The Peacemaker', blurb: 'Most fights are misunderstandings, and you can prove it.' };
}
