import { useEffect } from 'react';
import { useColorScheme } from 'react-native';
import Purchases from 'react-native-purchases';
import { Uniwind } from 'uniwind';

import { useAdFreeStore } from '@/features/ads/store/ad-free-store';
import { useAuth } from '@/features/auth/auth-context';
import { useOwnedStyles } from '@/features/style/hooks/use-owned-styles';
import { useStyleStore } from '@/features/style/store/style-store';
import { CARD_LOOKS, THEMES, isOwned, uniwindTheme } from '@/features/style/utils/catalog';
import { applyPurchases } from '@/features/purchases/utils/apply-purchases';
import { linkPurchasesAccount, purchasesReady } from '@/lib/purchases';

/** Mounted once at the root: ties purchases to the account and paints the chosen theme. */
export function useStyleSync() {
  const userID = useAuth().user?.id ?? null;
  const theme = useStyleStore((s) => s.theme);
  const preview = useStyleStore((s) => s.preview);
  const courtHours = useStyleStore((s) => s.courtHours);
  const cardLook = useStyleStore((s) => s.cardLook);
  const owned = useOwnedStyles();
  const phoneDark = useColorScheme() === 'dark';

  useEffect(() => {
    if (!purchasesReady()) return;
    Purchases.addCustomerInfoUpdateListener(applyPurchases);
    return () => {
      Purchases.removeCustomerInfoUpdateListener(applyPurchases);
    };
  }, []);

  useEffect(() => {
    let live = true;
    linkPurchasesAccount(userID)
      .then((info) => {
        if (!live || !info) return;
        applyPurchases(info);
      })
      .catch(() => {
        // Offline: the last known purchases stay in place until the store answers.
      });
    useAdFreeStore.getState().loadProduct().catch(() => {
      // No answer from the store: Ad-Free stays hidden.
    });
    return () => {
      live = false;
    };
  }, [userID]);

  // A look that isn't owned on this account (signed out, refunded) falls back to the free one.
  useEffect(() => {
    const store = useStyleStore.getState();
    const t = THEMES.find((i) => i.id === theme);
    if (t && !isOwned(t, owned)) store.setTheme('classic');
    const l = CARD_LOOKS.find((i) => i.id === cardLook);
    if (l && !isOwned(l, owned)) store.setCardLook('classic');
  }, [theme, cardLook, owned]);

  useEffect(() => {
    Uniwind.setTheme(uniwindTheme(preview ?? theme, courtHours, phoneDark));
  }, [theme, preview, courtHours, phoneDark]);
}
