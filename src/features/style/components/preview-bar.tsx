import { Button } from 'heroui-native';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { Card } from '@/components/card';
import { pressHaptic } from '@/components/pressable';
import { Text } from '@/components/text';
import { usePurchases } from '@/features/purchases/hooks/use-purchases';
import { useStyleStore } from '@/features/style/store/style-store';
import { THEMES } from '@/features/style/utils/catalog';
import { clock, previewLeft } from '@/features/style/utils/preview';

/** Floats over the whole app while a theme is tried for free, with the time left. When that's up, it offers the theme once more. */
export function PreviewBar() {
  const shown = useStyleStore((s) => s.preview ?? s.previewOver);
  if (!shown) return null;
  return <Bar />;
}

function Bar() {
  const preview = useStyleStore((s) => s.preview);
  const over = useStyleStore((s) => s.previewOver);
  const ends = useStyleStore((s) => s.previewEnds);
  const [left, setLeft] = useState(() => previewLeft(ends));
  const item = THEMES.find((t) => t.id === (preview ?? over));
  const shop = usePurchases(item?.productID ? [item.productID] : []);

  useEffect(() => {
    if (ends === null) return;
    const tick = () => {
      const ms = previewLeft(ends);
      setLeft(ms);
      if (ms === 0) useStyleStore.getState().endPreview(true);
    };
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [ends]);

  if (!item?.productID) return null;
  const productID = item.productID;
  const price = shop.price(productID);

  const end = () => {
    pressHaptic();
    useStyleStore.getState().endPreview();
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
        <Text className="text-xs font-bold uppercase tracking-widest text-accent">{preview ? `Free preview · ${clock(left)} left` : 'Your free preview is over'}</Text>
        <Text className="text-base font-semibold text-foreground">{preview ? item.name : `Keep ${item.name} for good?`}</Text>
      </View>
      <View className="flex-row gap-2">
        <Button testID="end-preview" className="flex-1" size="sm" variant="secondary" onPress={end}>
          {preview ? 'End preview' : 'No thanks'}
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
