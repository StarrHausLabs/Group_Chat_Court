import { useEffect, useState } from 'react';
import Purchases, { PRODUCT_CATEGORY, type PurchasesStoreProduct } from 'react-native-purchases';

import { useStyleStore } from '@/features/style/store/style-store';
import type { StyleProductID } from '@/features/style/types/style';
import { STYLE_PRODUCT_IDS } from '@/features/style/utils/catalog';
import { ownedStyles, purchasesReady } from '@/lib/purchases';

const cancelled = (e: unknown) => (e as { userCancelled?: boolean }).userCancelled === true;
const text = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback);

/** Store prices, buying and restoring for the Style Shop, all through RevenueCat. */
export function useStyleShop() {
  const owned = useStyleStore((s) => s.owned);
  const [products, setProducts] = useState<Partial<Record<StyleProductID, PurchasesStoreProduct>>>({});
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState<StyleProductID | 'restore' | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    if (!purchasesReady()) {
      setLoaded(true);
      return;
    }
    Purchases.getProducts(STYLE_PRODUCT_IDS, PRODUCT_CATEGORY.NON_SUBSCRIPTION)
      .then((found) => {
        if (!live) return;
        setProducts(Object.fromEntries(found.map((p) => [p.identifier, p])));
      })
      .catch(() => {
        // No price means no buy button; previews still work.
      })
      .finally(() => {
        if (live) setLoaded(true);
      });
    return () => {
      live = false;
    };
  }, []);

  const price = (id: StyleProductID | null) => (id ? (products[id]?.priceString ?? null) : null);

  const buy = async (id: StyleProductID) => {
    const product = products[id];
    if (!product) return setMessage('This item isn’t in the store yet. Try again later.');
    setMessage(null);
    setBusy(id);
    try {
      const { customerInfo } = await Purchases.purchaseStoreProduct(product);
      useStyleStore.getState().setOwned(ownedStyles(customerInfo));
      return true;
    } catch (e) {
      if (!cancelled(e)) setMessage(text(e, 'The purchase didn’t go through. You weren’t charged.'));
      return false;
    } finally {
      setBusy(null);
    }
  };

  const restore = async () => {
    if (!purchasesReady()) return setMessage('Purchases can be restored in the app on your phone.');
    setMessage(null);
    setBusy('restore');
    try {
      const restored = ownedStyles(await Purchases.restorePurchases());
      useStyleStore.getState().setOwned(restored);
      setMessage(restored.length ? 'Your styles are restored.' : 'There are no styles to restore on this account.');
    } catch (e) {
      setMessage(text(e, 'Your styles couldn’t be restored. Try again.'));
    } finally {
      setBusy(null);
    }
  };

  return { owned, loaded, price, busy, message, buy, restore };
}
