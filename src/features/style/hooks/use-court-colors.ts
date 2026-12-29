import { useCSSVariable } from 'uniwind';

import { Court } from '@/constants/theme';

const pick = (value: string | number | undefined, fallback: string) => (typeof value === 'string' && value.startsWith('#') ? value : fallback);

/**
 * The live theme's colors for native props Uniwind can't style (icons, gradients, glows,
 * spinners). Inside a card look's ScopedTheme these resolve to that look instead.
 */
export function useCourtColors() {
  const [bg, card, fg, muted, gold, violet, goldDeep, violetDeep, violetMid] = useCSSVariable([
    '--background',
    '--surface',
    '--foreground',
    '--muted',
    '--gold',
    '--violet',
    '--gold-deep',
    '--violet-deep',
    '--violet-mid',
  ]);
  const c = {
    bg: pick(bg, Court.bg),
    card: pick(card, Court.card),
    fg: pick(fg, Court.white),
    muted: pick(muted, Court.muted),
    gold: pick(gold, Court.gold),
    violet: pick(violet, Court.violet),
    goldDeep: pick(goldDeep, Court.goldDeep),
    violetDeep: pick(violetDeep, Court.violetDeep),
    violetMid: pick(violetMid, Court.violetMid),
  };
  return {
    ...c,
    goldGlow: `0 0 24px ${c.gold}59`,
    goldGlowSoft: `0 0 18px ${c.gold}2e`,
    violetGlow: `0 0 24px ${c.violet}4d`,
    /** Light themes (Soft Launch) need dark status-bar icons. */
    light: parseInt(c.bg.slice(1, 3), 16) > 0x99,
  };
}
