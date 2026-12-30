// @newly-subscriptions
import Purchases, { PRODUCT_CATEGORY, type PurchasesStoreProduct } from 'react-native-purchases';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { AD_FREE_PRODUCT, purchasesReady } from '@/lib/purchases';
import { zustandStorage } from '@/lib/storage';

interface AdFreeState {
  /** Subscribed right now, as the store last reported it. */
  active: boolean;
  /** Set only once the store has the subscription for sale. Everything about Ad-Free stays hidden until then. */
  product: PurchasesStoreProduct | null;
  setActive: (active: boolean) => void;
  loadProduct: () => Promise<void>;
}

export const useAdFreeStore = create<AdFreeState>()(
  persist(
    (set) => ({
      active: false,
      product: null,
      setActive: (active) => set({ active }),
      loadProduct: async () => {
        if (!purchasesReady()) return;
        const found = await Purchases.getProducts([AD_FREE_PRODUCT], PRODUCT_CATEGORY.SUBSCRIPTION);
        // Google adds the plan's name after a colon.
        set({ product: found.find((p) => p.identifier.split(':')[0] === AD_FREE_PRODUCT) ?? null });
      },
    }),
    { name: 'ad-free', storage: createJSONStorage(() => zustandStorage), partialize: (s) => ({ active: s.active }) },
  ),
);
