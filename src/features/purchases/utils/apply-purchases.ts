import type { CustomerInfo } from 'react-native-purchases';

import { useAdFreeStore } from '@/features/ads/store/ad-free-store';
import { useCourtStore } from '@/features/court/store/court-store';
import { useExtrasStore } from '@/features/court/store/extras-store';
import type { Judge } from '@/features/court/types/court';
import { useStyleStore } from '@/features/style/store/style-store';
import { apiGet } from '@/lib/api';
import { hasAdFree, hasAllAccess, ownedStyles } from '@/lib/purchases';

/** Puts everything the store says this account owns in place. Judges are checked by the server instead. */
export function applyPurchases(info: CustomerInfo) {
  useStyleStore.getState().setOwned(ownedStyles(info), hasAllAccess(info));
  useAdFreeStore.getState().setActive(hasAdFree(info));
}

/** A paid judge can only take a case once the server has seen the purchase too. */
export async function refreshJudges() {
  const { owned, week, weekEnds } = await apiGet<{ owned: Judge[]; week?: Judge | null; weekEnds?: string }>('/judges');
  useExtrasStore.getState().setWeekJudge(week, weekEnds);
  useCourtStore.getState().setOwnedJudges(owned);
}
