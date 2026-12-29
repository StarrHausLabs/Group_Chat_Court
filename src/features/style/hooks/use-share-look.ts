import { useStyleStore } from '@/features/style/store/style-store';
import type { CardLook } from '@/features/style/types/style';
import { CARD_LOOKS, isOwned } from '@/features/style/utils/catalog';

/** The card style shared pictures use: the chosen one if it's owned, otherwise Classic. */
export function useShareLook(): CardLook {
  const look = useStyleStore((s) => s.cardLook);
  const owned = useStyleStore((s) => s.owned);
  const item = CARD_LOOKS.find((l) => l.id === look);
  return item && isOwned(item, owned) ? look : 'classic';
}
