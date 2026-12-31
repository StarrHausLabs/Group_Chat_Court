/** Words someone can read a second on a phone, without rushing. */
const WORDS_PER_SECOND = 3;
/** Past this a still picture feels stuck. */
const MOST = 9;

/** How long to hold a card or line on screen so it can be read once, with a moment to spare. */
export function readingSeconds(text: string, least: number): number {
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.min(MOST, Math.max(least, Math.round((words / WORDS_PER_SECOND + 1) * 10) / 10));
}
