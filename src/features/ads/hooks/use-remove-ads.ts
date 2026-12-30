import type { Purchase } from 'expo-iap';
import { useEffect, useState } from 'react';

import { useCourtStore } from '@/features/court/store/court-store';
import type { Judge } from '@/features/court/types/court';
import { useAdsStore } from '@/features/ads/store/ads-store';
import type { AdsConfig } from '@/features/ads/types/ads';
import { apiPost } from '@/lib/api';
import { STORE, storeModule } from '@/lib/judge-store';

export const REMOVE_ADS = 'remove_ads';

const text = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback);

/** The server checks the purchase with the store, then turns banner and feed ads off for this account for good. */
export async function confirmRemoveAds(purchase: Purchase): Promise<void> {
  const ids = purchase as Purchase & { transactionId?: string | null };
  const config = await apiPost<AdsConfig>('/ads/purchase', {
    store: STORE,
    transactionId: ids.transactionId ?? purchase.id,
    token: STORE === 'google' ? purchase.purchaseToken : undefined,
  });
  useAdsStore.getState().setConfig(config);
  await storeModule()?.finishTransaction({ purchase, isConsumable: false });
}

/** The earlier one-time Remove Ads isn't sold any more. Anyone who has it keeps it, and can restore it. */
export function useRemoveAds() {
  const config = useAdsStore((s) => s.config);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    useAdsStore.getState().load().catch(() => {
      // Offline: the last known answer stays on screen.
    });
  }, []);

  /** Restores Remove Ads and every judge bought on this store account. */
  const restore = async () => {
    const store = storeModule();
    if (!store) return setMessage('Purchases can be restored in the app on your phone.');
    setMessage(null);
    setBusy(true);
    try {
      await store.initConnection();
      await store.restorePurchases();
      const past = (await store.getAvailablePurchases()).filter((p) => p.purchaseState === 'purchased');
      let restored = 0;
      for (const purchase of past) {
        if (purchase.productId === REMOVE_ADS) {
          await confirmRemoveAds(purchase);
          restored += 1;
          continue;
        }
        if (!purchase.productId.startsWith('judge_')) continue;
        const { owned } = await apiPost<{ owned: Judge[] }>('/judges/purchase', {
          store: STORE,
          productId: purchase.productId,
          transactionId: (purchase as Purchase & { transactionId?: string | null }).transactionId ?? purchase.id,
          token: STORE === 'google' ? purchase.purchaseToken : undefined,
        });
        useCourtStore.getState().setOwnedJudges(owned);
        await store.finishTransaction({ purchase, isConsumable: false });
        restored += 1;
      }
      setMessage(restored ? 'Your purchases are restored.' : 'There are no purchases to restore on this store account.');
    } catch (e) {
      setMessage(text(e, 'Your purchases couldn’t be restored. Try again.'));
    } finally {
      setBusy(false);
    }
  };

  return { owned: config?.removeAds === true, busy, message, restore };
}
