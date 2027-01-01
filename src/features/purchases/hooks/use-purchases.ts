import { useEffect, useState } from 'react';
import Purchases, { PRODUCT_CATEGORY, type PurchasesStoreProduct } from 'react-native-purchases';

import { applyPurchases, refreshJudges } from '@/features/purchases/utils/apply-purchases';
import { purchaseProblem } from '@/features/purchases/utils/purchase-problem';
import { purchasesReady } from '@/lib/purchases';

const cancelled = (e: unknown) => (e as { userCancelled?: boolean }).userCancelled === true;
const pending = (e: unknown) => (e as { code?: unknown }).code === Purchases.PURCHASES_ERROR_CODE.PAYMENT_PENDING_ERROR;
/** Apple can take the payment before the purchase is confirmed, so this never says nobody was charged. */
const UNFINISHED = 'This purchase couldn’t be finished. If you were charged, tap Restore purchases in Profile in a few minutes.';

/** Prices, buying and restoring for every one-time purchase in the app, all through RevenueCat. */
export function usePurchases(productIDs: string[] = []) {
  const [products, setProducts] = useState<Record<string, PurchasesStoreProduct>>({});
  const [priced, setPriced] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const key = productIDs.join(',');

  useEffect(() => {
    let live = true;
    if (!key || !purchasesReady()) {
      setPriced(key);
      return;
    }
    Purchases.getProducts(key.split(','), PRODUCT_CATEGORY.NON_SUBSCRIPTION)
      .then((found) => {
        if (live) setProducts(Object.fromEntries(found.map((p) => [p.identifier, p])));
      })
      .catch(() => {
        // No price means no buy button; everything else still works.
      })
      .finally(() => {
        if (live) setPriced(key);
      });
    return () => {
      live = false;
    };
  }, [key]);

  const price = (id: string | null) => (id ? (products[id]?.priceString ?? null) : null);

  const buy = async (id: string): Promise<boolean> => {
    const product = products[id];
    if (!product) {
      setMessage('This item isn’t in the store yet. Try again later.');
      return false;
    }
    setMessage(null);
    setBusy(id);
    try {
      const { customerInfo } = await Purchases.purchaseStoreProduct(product);
      applyPurchases(customerInfo);
      await refreshJudges().catch(() => setMessage('Your purchase went through. New judges can take a minute to arrive.'));
      return true;
    } catch (e) {
      if (pending(e)) setMessage('Your purchase is waiting for approval. It arrives once it goes through.');
      else if (!cancelled(e)) setMessage(purchaseProblem(e, UNFINISHED));
      return false;
    } finally {
      setBusy(null);
    }
  };

  /** Brings back judges, themes, card styles, All Access and Ad-Free in one go. */
  const restore = async () => {
    if (!purchasesReady()) return setMessage('Purchases can be restored in the app on your phone.');
    setMessage(null);
    setBusy('restore');
    try {
      const info = await Purchases.restorePurchases();
      applyPurchases(info);
      await refreshJudges();
      setMessage(Object.keys(info.entitlements.active).length ? 'Your purchases are restored.' : 'There are no purchases to restore on this store account.');
    } catch (e) {
      setMessage(purchaseProblem(e, 'Your purchases couldn’t be restored. Try again.'));
    } finally {
      setBusy(null);
    }
  };

  return { loaded: priced === key, price, busy, message, buy, restore };
}
