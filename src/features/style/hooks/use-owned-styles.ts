import { useCourtPass } from '@/features/rewards/hooks/use-court-pass';
import { useStyleStore } from '@/features/style/store/style-store';
import type { StyleProductID } from '@/features/style/types/style';
import { STYLE_PRODUCT_IDS } from '@/features/style/utils/catalog';

/** What they can use right now: everything while a Court Pass runs, otherwise what they bought. */
export function useOwnedStyles(): StyleProductID[] {
  const bought = useStyleStore((s) => s.owned);
  const pass = useCourtPass() > 0;
  return pass ? STYLE_PRODUCT_IDS : bought;
}
