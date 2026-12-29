import { useEffect } from 'react';
import Purchases from 'react-native-purchases';
import { Uniwind } from 'uniwind';

import { useAuth } from '@/features/auth/auth-context';
import { useStyleStore } from '@/features/style/store/style-store';
import { CARD_LOOKS, THEMES, UNIWIND_THEME, isOwned } from '@/features/style/utils/catalog';
import { linkPurchasesAccount, ownedStyles, purchasesReady } from '@/lib/purchases';

/** Mounted once at the root: ties purchases to the account and paints the chosen theme. */
export function useStyleSync() {
  const userID = useAuth().user?.id ?? null;
  const theme = useStyleStore((s) => s.theme);
  const preview = useStyleStore((s) => s.preview);
  const cardLook = useStyleStore((s) => s.cardLook);
  const owned = useStyleStore((s) => s.owned);

  useEffect(() => {
    if (!purchasesReady()) return;
    const update = (info: Parameters<typeof ownedStyles>[0]) => useStyleStore.getState().setOwned(ownedStyles(info));
    Purchases.addCustomerInfoUpdateListener(update);
    return () => {
      Purchases.removeCustomerInfoUpdateListener(update);
    };
  }, []);

  useEffect(() => {
    let live = true;
    linkPurchasesAccount(userID)
      .then((info) => {
        if (live && info) useStyleStore.getState().setOwned(ownedStyles(info));
      })
      .catch(() => {
        // Offline: the last known purchases stay in place until the store answers.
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
    Uniwind.setTheme(UNIWIND_THEME[preview ?? theme]);
  }, [theme, preview]);
}
