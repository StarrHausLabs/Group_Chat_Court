import type { Judge } from '@/features/court/types/court';

/** Today's theme, shown only when the Case of the Day fits it. */
export interface DayTheme {
  id: string;
  name: string;
  blurb: string;
}

export interface CalendarDay extends DayTheme {
  at: string;
  today: boolean;
}

/** One paid judge, free for everyone until `ends`. */
export interface WeekJudge {
  judge: Judge;
  ends: string;
}

export interface AftermathCase {
  id: string;
  title: string;
  category: string;
  /** This juror voted on it. */
  voted: boolean;
}

/** The closest call among public cases decided in the last week, in percent. */
export interface Divide {
  id: string;
  title: string;
  votes: number;
  top: number;
  second: number;
}

/** One juror's calendar month. */
export interface Month {
  /** "2026-12" */
  month: string;
  votes: number;
  days: number;
  filed: number;
  comments: number;
  flipped: number;
  topCategory: string | null;
  calls: number;
  /** Percent of their calls that went Mountain, or null without any. */
  mountain: number | null;
}
