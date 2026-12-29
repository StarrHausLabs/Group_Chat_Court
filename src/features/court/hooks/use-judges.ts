import type { Purchase } from 'expo-iap';
import { useEffect, useRef, useState } from 'react';

import { confirmRemoveAds, REMOVE_ADS } from '@/features/ads/hooks/use-remove-ads';
import { useCourtStore } from '@/features/court/store/court-store';
import type { Judge } from '@/features/court/types/court';
import { apiGet, apiPost } from '@/lib/api';
import { STORE, storeModule } from '@/lib/judge-store';

interface JudgesReply {
  owned: Judge[];
  nicknames?: Partial<Record<Judge, string>>;
  products: { judge: Judge; productId: string }[];
  ready: Record<'apple' | 'google', boolean>;
}

const text = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback);

/** The server asks the store about each purchase; only then is the judge theirs. */
async function confirm(purchase: Purchase): Promise<void> {
  const ids = purchase as Purchase & { transactionId?: string | null };
  const { owned } = await apiPost<{ owned: Judge[] }>('/judges/purchase', {
    store: STORE,
    productId: purchase.productId,
    transactionId: ids.transactionId ?? purchase.id,
    token: STORE === 'google' ? purchase.purchaseToken : undefined,
  });
  useCourtStore.getState().setOwnedJudges(owned);
  await storeModule()?.finishTransaction({ purchase, isConsumable: false });
}

export function useJudges() {
  const owned = useCourtStore((s) => s.ownedJudges);
  const [products, setProducts] = useState<JudgesReply['products']>([]);
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const known = useRef<string[]>([]);
  const [nicknames, setNicknames] = useState<Partial<Record<Judge, string>>>({});

  useEffect(() => {
    const store = storeModule();
    let live = true;
    let subscriptions: { remove: () => void }[] = [];
    const start = async () => {
      try {
        const reply = await apiGet<JudgesReply>('/judges');
        if (!live) return;
        useCourtStore.getState().setOwnedJudges(reply.owned);
        setProducts(reply.products);
        setNicknames(reply.nicknames ?? {});
        known.current = reply.products.map((p) => p.productId);
        // Nothing is offered unless the server could confirm the purchase afterwards.
        if (!store || !reply.ready[STORE]) return;
        await store.initConnection();
        if (!live) return;
        subscriptions = [
          store.purchaseUpdatedListener(async (purchase) => {
            // Remove Ads shares the store listener; it is confirmed elsewhere.
            if (!known.current.includes(purchase.productId)) return;
            if (purchase.purchaseState === 'pending') {
              setBusy(null);
              return setMessage('Your purchase is waiting for approval. The judge arrives once it goes through.');
            }
            try {
              await confirm(purchase);
              setMessage('Your new judge has taken the bench.');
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
        const found = await store.fetchProducts({ skus: known.current, type: 'in-app' });
        if (live) setPrices(Object.fromEntries((found ?? []).map((p) => [p.id, p.displayPrice])));
      } catch (e) {
        if (live) setMessage(text(e, 'The judges couldn’t be reached.'));
      } finally {
        if (live) setLoading(false);
      }
    };
    start();
    return () => {
      live = false;
      for (const s of subscriptions) s.remove();
      if (subscriptions.length) store?.endConnection().catch(() => {});
    };
  }, []);

  const buy = async (productId: string) => {
    const store = storeModule();
    if (!store) return;
    setMessage(null);
    setBusy(productId);
    try {
      // The result arrives through the purchase listeners.
      await store.requestPurchase({ request: { apple: { sku: productId }, google: { skus: [productId] } }, type: 'in-app' });
    } catch (e) {
      setBusy(null);
      if ((e as { code?: unknown }).code !== store.ErrorCode.UserCancelled) setMessage(text(e, 'The purchase didn’t go through.'));
    }
  };

  const restore = async () => {
    const store = storeModule();
    if (!store) return;
    setMessage(null);
    setBusy('restore');
    try {
      await store.restorePurchases();
      const all = (await store.getAvailablePurchases()).filter((p) => p.purchaseState === 'purchased');
      const past = all.filter((p) => known.current.includes(p.productId));
      for (const purchase of past) await confirm(purchase);
      const noAds = all.find((p) => p.productId === REMOVE_ADS);
      if (noAds) await confirmRemoveAds(noAds);
      setMessage(past.length || noAds ? 'Your judges are back on the bench.' : 'There are no purchases to restore on this store account.');
    } catch (e) {
      setMessage(text(e, 'Your purchases couldn’t be restored. Try again.'));
    } finally {
      setBusy(null);
    }
  };

  /** Returns null when saved, or the reason the name was turned down. */
  const rename = async (judge: Judge, name: string): Promise<string | null> => {
    setBusy(`name-${judge}`);
    try {
      const reply = await apiPost<{ nicknames: Partial<Record<Judge, string>> }>('/judges/nickname', { judge, name: name.trim() });
      setNicknames(reply.nicknames ?? {});
      return null;
    } catch (e) {
      return text(e, 'That name couldn’t be saved. Try again.');
    } finally {
      setBusy(null);
    }
  };

  return { owned, nicknames, rename, products, prices, loading, busy, message, buy, restore, onSale: Object.keys(prices).length > 0 };
}
