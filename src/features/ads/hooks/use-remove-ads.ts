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

export function useRemoveAds() {
  const config = useAdsStore((s) => s.config);
  const [price, setPrice] = useState<string | null>(null);
  const [busy, setBusy] = useState<'buy' | 'restore' | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    const store = storeModule();
    let live = true;
    let subs: { remove: () => void }[] = [];
    const start = async () => {
      try {
        const reply = await useAdsStore.getState().load();
        // Offered only when the server can confirm the purchase afterwards.
        if (!store || !reply.ready[STORE] || !live) return;
        await store.initConnection();
        if (!live) return;
        subs = [
          store.purchaseUpdatedListener(async (purchase) => {
            if (purchase.productId !== REMOVE_ADS) return;
            if (purchase.purchaseState === 'pending') {
              setBusy(null);
              return setMessage('Your purchase is waiting for approval. Ads go once it goes through.');
            }
            try {
              await confirmRemoveAds(purchase);
              setMessage('Banner and feed ads are gone for good.');
            } catch (e) {
              setMessage(text(e, 'We couldn’t confirm the purchase. Tap Restore Purchases to try again.'));
            } finally {
              setBusy(null);
            }
          }),
          store.purchaseErrorListener((e) => {
            setBusy(null);
            if (e.code !== store.ErrorCode.UserCancelled) setMessage(e.message || 'The purchase didn’t go through. You weren’t charged.');
          }),
        ];
        const found = await store.fetchProducts({ skus: [REMOVE_ADS], type: 'in-app' });
        const product = (found ?? []).find((p) => p.id === REMOVE_ADS);
        if (live && product) setPrice(product.displayPrice);
      } catch {
        // No price means no button; the rest of the screen works.
      }
    };
    start();
    return () => {
      live = false;
      for (const s of subs) s.remove();
      if (subs.length) store?.endConnection().catch(() => {});
    };
  }, []);

  const buy = async () => {
    const store = storeModule();
    if (!store) return;
    setMessage(null);
    setBusy('buy');
    try {
      await store.requestPurchase({ request: { apple: { sku: REMOVE_ADS }, google: { skus: [REMOVE_ADS] } }, type: 'in-app' });
    } catch (e) {
      setBusy(null);
      if ((e as { code?: unknown }).code !== store.ErrorCode.UserCancelled) setMessage(text(e, 'The purchase didn’t go through.'));
    }
  };

  /** Restores Remove Ads and every judge bought on this store account. */
  const restore = async () => {
    const store = storeModule();
    if (!store) return setMessage('Purchases can be restored in the app on your phone.');
    setMessage(null);
    setBusy('restore');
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
      setBusy(null);
    }
  };

  return { owned: config?.removeAds === true, price, busy, message, buy, restore };
}
