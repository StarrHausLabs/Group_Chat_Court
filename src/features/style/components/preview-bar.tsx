import { Button } from 'heroui-native';
import { View } from 'react-native';

import { Card } from '@/components/card';
import { pressHaptic } from '@/components/pressable';
import { Text } from '@/components/text';
import { usePurchases } from '@/features/purchases/hooks/use-purchases';
import { useStyleStore } from '@/features/style/store/style-store';
import { THEMES } from '@/features/style/utils/catalog';

/** Floats over the whole app while a theme is tried for free, so it's always one tap to buy or end. */
export function PreviewBar() {
  const preview = useStyleStore((s) => s.preview);
  if (!preview) return null;
  return <Bar />;
}

function Bar() {
  const preview = useStyleStore((s) => s.preview);
  const item = THEMES.find((t) => t.id === preview);
  const shop = usePurchases(item?.productID ? [item.productID] : []);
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
      <View className="gap-0">
        <Text className="text-xs font-bold uppercase tracking-widest text-accent">Free preview</Text>
        <Text className="text-base font-semibold text-foreground">{item.name}</Text>
      </View>
      <View className="flex-row gap-2">
        <Button testID="end-preview" className="flex-1" size="sm" variant="secondary" onPress={end}>
          End preview
        </Button>
        <Button testID="preview-buy" className="flex-1" size="sm" onPress={buy} isDisabled={!price || shop.busy !== null}>
          {shop.busy === productID ? 'Buying…' : price ? `Buy ${price}` : shop.loaded ? 'Not in store yet' : '…'}
        </Button>
      </View>
      {shop.message ? <Text className="text-xs text-danger">{shop.message}</Text> : null}
      </Card>
    </View>
  );
}
