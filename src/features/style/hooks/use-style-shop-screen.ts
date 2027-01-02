import { router } from 'expo-router';

import { pressHaptic } from '@/components/pressable';
import { usePurchases } from '@/features/purchases/hooks/use-purchases';
import { useOwnedStyles } from '@/features/style/hooks/use-owned-styles';
import { useStyleStore } from '@/features/style/store/style-store';
import type { AppTheme, CardLook, StyleItem } from '@/features/style/types/style';
import { CARD_LOOKS, PAID_THEMES, STYLE_PRODUCT_IDS, inStore, isOwned } from '@/features/style/utils/catalog';
import { today } from '@/features/style/utils/preview';
import { ALL_ACCESS } from '@/lib/purchases';

/** The Style Shop: try a theme free for two minutes, buy it, or switch to one you own. */
export function useStyleShopScreen() {
  const shop = usePurchases([ALL_ACCESS, ...STYLE_PRODUCT_IDS]);
  const owned = useOwnedStyles();
  const theme = useStyleStore((s) => s.theme);
  const preview = useStyleStore((s) => s.preview);
  const tried = useStyleStore((s) => s.tried);
  const cardLook = useStyleStore((s) => s.cardLook);

  const owns = (item: StyleItem<string>) => isOwned(item, owned);
  const looks = CARD_LOOKS.filter((l) => inStore(l, owned, shop.price));
  const themes = PAID_THEMES.filter((t) => inStore(t, owned, shop.price));
  const priceLabel = (item: StyleItem<string>) => {
    if (!item.productID) return 'Free';
    const price = shop.price(item.productID);
    if (price) return price;
    return shop.loaded ? 'Not in the store yet' : 'Loading price…';
  };

  const triedToday = (id: AppTheme) => tried[id] === today();

  const tryTheme = (id: AppTheme) => {
    pressHaptic();
    useStyleStore.getState().startPreview(id);
    router.back();
  };
  const useTheme = (id: AppTheme) => {
    pressHaptic();
    useStyleStore.getState().setTheme(id);
  };
  const useLook = (id: CardLook) => {
    pressHaptic();
    useStyleStore.getState().setCardLook(id);
  };
  const buyTheme = async (item: StyleItem<AppTheme>) => {
    pressHaptic();
    if (!item.productID) return;
    if (await shop.buy(item.productID)) useStyleStore.getState().setTheme(item.id);
  };
  const buyLook = async (item: StyleItem<CardLook>) => {
    pressHaptic();
    if (!item.productID) return;
    if (await shop.buy(item.productID)) useStyleStore.getState().setCardLook(item.id);
  };
  const restore = () => {
    pressHaptic();
    void shop.restore();
  };

  return { shop, theme, preview, cardLook, looks, themes, owns, priceLabel, triedToday, tryTheme, useTheme, useLook, buyTheme, buyLook, restore };
}
