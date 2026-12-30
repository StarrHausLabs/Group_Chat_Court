import type { Choice, CourtRecord, Judge, Ruling, Scale, Stamp, Standing } from '@/features/court/types/court';

export interface SideNames {
  sideA: string;
  sideB: string;
}

export const CHOICES: Choice[] = ['side_a', 'side_b', 'both', 'no_one'];

export const CATEGORIES = ['Food', 'Roommates', 'Friends', 'Family', 'Couples', 'Work', 'Pets', 'Other'] as const;

/** The two categories that need a reminder of what fits. */
export const CATEGORY_HINT: Partial<Record<(typeof CATEGORIES)[number], string>> = {
  Couples: 'Couples (silly stuff only)',
  Work: 'Work (petty only)',
};

export const PETTY_NOTE = 'Keep it petty. Nothing serious, private or intimate.';

export const DISCLAIMER = 'For entertainment only. Not legal advice.';

/** The one line that explains the whole app. */
export const HOW_IT_WORKS = 'Your friends decide who’s guilty. The judge decides what they owe.';

/** Shown under every sentence. */
export const AI_NOTE = 'The jury decides the verdict. Sentences are written by AI.';

export function sentenceLabel(ruling: Ruling): string {
  return ruling === 'no_one' ? 'The judge’s peace order' : 'The judge’s sentence';
}

export const SCALE_LABEL: Record<Scale, string> = { mountain: 'Mountain', molehill: 'Molehill' };

/** "71% say molehill" under the stamp. */
export function stampSplit(stamp: Stamp): string {
  if (stamp.percent === null) return 'No one made the call. That counts as a molehill.';
  if (stamp.mountain === stamp.molehill) return 'A tie. That counts as a molehill.';
  return `${stamp.percent}% say ${stamp.scale}`;
}

/** The big line of the Verdict Clip. */
export function clipHeadline(ruling: Ruling, names: SideNames): { lead: string; word: string } {
  if (ruling === 'both') return { lead: 'You’re', word: 'BOTH guilty!' };
  if (ruling === 'no_one') return { lead: 'The jury says no one did it.', word: 'Case dismissed!' };
  if (ruling === 'hung') return { lead: 'The jury couldn’t agree.', word: 'Hung jury!' };
  const who = ruling === 'side_a' ? names.sideA : names.sideB;
  return { lead: `A jury of your peers found ${who}`, word: 'GUILTY!' };
}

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
  side_a: 'text-gold',
  side_b: 'text-gold',
  both: 'text-gold',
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

/** One name per judge, the same for everybody. */
export const JUDGES: { value: Judge; name: string; blurb: string; line: string }[] = [
  { value: 'main', name: 'Judge Moe Hill', blurb: 'Firm but funny. Dry, blunt, unimpressed.', line: 'The court has heard enough. Apologize and replace the fries.' },
  { value: 'sassy', name: 'Judge Sassafras', blurb: 'Sassy. Quick, dramatic, playful side-eye.', line: 'Not you stealing leftovers with a whole job.' },
  { value: 'rude', name: 'Judge Harsh Mellow', blurb: 'Rude. Harsh roasts of what you did, never who you are.', line: 'I’ve seen raccoons with more self-control.' },
  { value: 'mom', name: 'Judge Ima Letdown', blurb: 'Disappointed mom. Guilt trips and sighs. Never yells.', line: 'I’m not mad. I just thought I raised you better than lid theft.' },
  { value: 'grandma', name: 'Judge Honey Biscuit', blurb: 'Southern grandma. Sweet on the surface, sharp underneath.', line: 'Well, bless your heart. You’re going to cook that child a casserole.' },
  { value: 'hr', name: 'Judge Memo Randum', blurb: 'HR manager. Passive-aggressive office language.', line: 'Per my last message, the leftovers were not a shared resource.' },
  { value: 'reunion', name: 'Judge Dee Tails', blurb: 'Reality reunion host. Dramatic. Wants receipts.', line: 'Roll the footage. Now tell me that wasn’t your fork.' },
  { value: 'king', name: 'Judge Rex Tantrum', blurb: 'Medieval king. Grand royal decrees.', line: 'By royal decree, thou shalt return the charger by sundown.' },
  { value: 'sports', name: 'Judge Buzz Beater', blurb: 'Sports announcer. Play-by-play of the offense.', line: 'And he goes for the last slice. Unbelievable. Nobody saw it coming.' },
  { value: 'therapist', name: 'Judge Calm Downe', blurb: 'Overly calm therapist. Soothing voice, brutal conclusions.', line: 'Let’s sit with that. You were wrong, and that’s okay to say out loud.' },
];

export function judgeName(judge: Judge): string {
  return JUDGES.find((j) => j.value === judge)?.name ?? 'Judge Moe Hill';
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

const RANK_STEPS: { at: number; rank: string }[] = [
  { at: 50, rank: 'Juror' },
  { at: 70, rank: 'Foreperson' },
  { at: 85, rank: 'Legend' },
];

/** Where the progress bar on Ranks points next, from 0 to 1. */
export function rankProgress(s: Standing): { progress: number; hint: string } {
  if (s.rank === null || s.match === null) {
    const left = Math.max(RANKED_VOTES - s.counted, 0);
    return { progress: Math.min(s.counted / RANKED_VOTES, 1), hint: `${left} more counted ${left === 1 ? 'vote' : 'votes'} to get ranked` };
  }
  const match = s.match;
  const next = RANK_STEPS.find((step) => match < step.at);
  if (!next) return { progress: 1, hint: 'Top rank. The bench salutes you.' };
  return { progress: match / next.at, hint: `Reach ${next.at}% match to become ${next.rank}` };
}

/** "72% of the jury blamed Sam", under the verdict. */
export function blameLine(c: SideNames, ruling: Ruling, pct: number | null): string {
  if (pct === null) return findingLine(ruling, c);
  if (ruling === 'side_a') return `${pct}% of the jury blamed ${c.sideA}`;
  if (ruling === 'side_b') return `${pct}% of the jury blamed ${c.sideB}`;
  if (ruling === 'both') return `${pct}% of the jury blamed both of them`;
  return `${pct}% of the jury called it a misunderstanding`;
}
