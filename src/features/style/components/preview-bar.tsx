import { Button } from 'heroui-native';
import { View } from 'react-native';

import { Card } from '@/components/card';
import { pressHaptic } from '@/components/pressable';
import { Text } from '@/components/text';
import { useStyleShop } from '@/features/style/hooks/use-style-shop';
import { useStyleStore } from '@/features/style/store/style-store';
import { THEMES } from '@/features/style/utils/catalog';

/** Floats over the whole app while a theme is tried for free, so it's always one tap to buy or end. */
export function PreviewBar() {
  const preview = useStyleStore((s) => s.preview);
  if (!preview) return null;
  return <Bar />;
}

function Bar() {
  const shop = useStyleShop();
  const preview = useStyleStore((s) => s.preview);
  const item = THEMES.find((t) => t.id === preview);
  if (!item?.productID) return null;
  const productID = item.productID;
  const price = shop.price(productID);

  const end = () => {
    pressHaptic();
    useStyleStore.getState().setPreview(null);
  };
  const buy = async () => {
    pressHaptic();
    const ok = await shop.buy(productID);
    if (ok) useStyleStore.getState().setTheme(item.id);
  };

  return (
    <View className="absolute inset-x-4 bottom-safe-offset-20" testID="theme-preview-bar">
      <Card tone="gold">
      <View className="flex-row items-center justify-between gap-3">
        <View className="flex-1 gap-0">
          <Text className="text-xs font-bold uppercase tracking-widest text-accent">Free preview</Text>
          <Text className="text-base font-semibold text-foreground" numberOfLines={1}>
            {item.name}
          </Text>
        </View>
        <Button testID="end-preview" size="sm" variant="secondary" onPress={end}>
          End preview
        </Button>
        <Button testID="preview-buy" size="sm" onPress={buy} isDisabled={!price || shop.busy !== null}>
          {shop.busy === productID ? 'Buying…' : price ? `Buy ${price}` : shop.loaded ? 'Not in store yet' : '…'}
        </Button>
      </View>
      {shop.message ? <Text className="text-xs text-danger">{shop.message}</Text> : null}
      </Card>
    </View>
  );
}
