import { router } from 'expo-router';

import { pressHaptic } from '@/components/pressable';
import { useStyleShop } from '@/features/style/hooks/use-style-shop';
import { useStyleStore } from '@/features/style/store/style-store';
import type { AppTheme, CardLook, StyleItem } from '@/features/style/types/style';
import { isOwned } from '@/features/style/utils/catalog';

/** The Style Shop: try a theme free across the whole app, buy it, or switch to one you own. */
export function useStyleShopScreen() {
  const shop = useStyleShop();
  const theme = useStyleStore((s) => s.theme);
  const preview = useStyleStore((s) => s.preview);
  const cardLook = useStyleStore((s) => s.cardLook);

  const owns = (item: StyleItem<string>) => isOwned(item, shop.owned);
  const priceLabel = (item: StyleItem<string>) => {
    if (!item.productID) return 'Free';
    const price = shop.price(item.productID);
    if (price) return price;
    return shop.loaded ? 'Not in the store yet' : 'Loading price…';
  };

  const tryTheme = (id: AppTheme) => {
    pressHaptic();
    useStyleStore.getState().setPreview(id);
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

  return { shop, theme, preview, cardLook, owns, priceLabel, tryTheme, useTheme, useLook, buyTheme, buyLook, restore };
}
