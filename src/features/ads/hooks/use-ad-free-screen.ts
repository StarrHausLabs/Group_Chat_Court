// @newly-subscriptions
import { useEffect, useState } from 'react';
import { Linking, Platform } from 'react-native';
import Purchases from 'react-native-purchases';

import { useAdFreeStore } from '@/features/ads/store/ad-free-store';
import { hasAdFree, purchasesReady } from '@/lib/purchases';

const MANAGE = Platform.select({
  android: 'https://play.google.com/store/account/subscriptions',
  default: 'https://apps.apple.com/account/subscriptions',
});

const cancelled = (e: unknown) => (e as { userCancelled?: boolean }).userCancelled === true;
const text = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback);

export function useAdFreeScreen() {
  const active = useAdFreeStore((s) => s.active);
  const product = useAdFreeStore((s) => s.product);
  const [busy, setBusy] = useState<'buy' | 'restore' | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    useAdFreeStore.getState().loadProduct().catch(() => {});
  }, []);

  const subscribe = async () => {
    if (!product) return;
    setMessage(null);
    setBusy('buy');
    try {
      const { customerInfo } = await Purchases.purchaseStoreProduct(product);
      const on = hasAdFree(customerInfo);
      useAdFreeStore.getState().setActive(on);
      if (!on) setMessage('Your subscription is waiting for approval. Ads go once it goes through.');
    } catch (e) {
      if (!cancelled(e)) setMessage(text(e, 'The subscription didn’t go through. You weren’t charged.'));
    } finally {
      setBusy(null);
    }
  };

  const restore = async () => {
    if (!purchasesReady()) return setMessage('Purchases can be restored in the app on your phone.');
    setMessage(null);
    setBusy('restore');
    try {
      const on = hasAdFree(await Purchases.restorePurchases());
      useAdFreeStore.getState().setActive(on);
      setMessage(on ? 'Ad-Free is back on.' : 'There is no active Ad-Free subscription on this store account.');
    } catch (e) {
      setMessage(text(e, 'Your subscription couldn’t be restored. Try again.'));
    } finally {
      setBusy(null);
    }
  };

  const manage = () => Linking.openURL(MANAGE).catch(() => setMessage('Your subscriptions couldn’t be opened. Find them in your store settings.'));

  return { active, price: product?.priceString ?? null, busy, message, subscribe, restore, manage };
}
