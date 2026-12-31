import type { ClipBeat, ClipShot } from '@/features/court/types/clip';
import { readingSeconds } from '@/features/court/utils/reading-time';

/** The sentence split into at most three lines for the clip, one sentence each. */
export function sentenceLines(sentence: string): string[] {
  const parts = sentence.match(/[^.!?]+[.!?]+["”’)]*|[^.!?]+$/g)?.map((p) => p.trim()).filter(Boolean) ?? [];
  if (parts.length <= 3) return parts.length ? parts : [sentence.trim()];
  return [parts[0], parts[1], parts.slice(2).join(' ')];
}

const START: ClipBeat = { gavel: 'up', shake: 0, headline: false, lines: 0, stamp: 'none', outro: false };

/**
 * The clip as held stills: the gavel swing and slam, the headline, each sentence line, the stamp
 * landing, then the name and address. Live playback and the exported video share this timeline.
 */
export function clipShots(lines: string[], stamped: boolean): ClipShot[] {
  const lineCount = lines.length;
  const down = { ...START, gavel: 'down' as const };
  const said = { ...down, headline: true, lines: lineCount };
  const shots: ClipShot[] = [
    { beat: START, seconds: 0.4, fade: 0 },
    { beat: { ...START, gavel: 'mid' }, seconds: 0.1, fade: 0 },
    { beat: { ...down, shake: 10 }, seconds: 0.07, fade: 0 },
    { beat: { ...down, shake: -8 }, seconds: 0.07, fade: 0 },
    { beat: { ...down, shake: 4 }, seconds: 0.07, fade: 0 },
    { beat: down, seconds: 0.3, fade: 0 },
    { beat: { ...down, headline: true }, seconds: 3, fade: 6 },
    ...lines.map((line, i) => ({ beat: { ...down, headline: true, lines: i + 1 }, seconds: readingSeconds(line, 2.5), fade: 6 })),
  ];
  if (stamped) {
    shots.push(
      { beat: { ...said, stamp: 'big' }, seconds: 0.08, fade: 0 },
      { beat: { ...said, stamp: 'landed', shake: 6 }, seconds: 0.07, fade: 0 },
      { beat: { ...said, stamp: 'landed', shake: -4 }, seconds: 0.07, fade: 0 },
      { beat: { ...said, stamp: 'landed' }, seconds: 2.5, fade: 0 },
    );
  }
  const end = { ...said, stamp: stamped ? ('landed' as const) : ('none' as const), outro: true };
  shots.push({ beat: end, seconds: 3, fade: 9 });
  return shots;
}

export const CLIP_FINAL = (lineCount: number, stamped: boolean): ClipBeat => ({
  gavel: 'down',
  shake: 0,
  headline: true,
  lines: lineCount,
  stamp: stamped ? 'landed' : 'none',
  outro: true,
});
