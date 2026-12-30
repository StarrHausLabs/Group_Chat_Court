import { Button } from 'heroui-native';
import { View } from 'react-native';

import { Card } from '@/components/card';
import { pressHaptic } from '@/components/pressable';
import { Text } from '@/components/text';
import { SerifText } from '@/features/court/components/serif-text';
import type { usePurchases } from '@/features/purchases/hooks/use-purchases';
import { useStyleStore } from '@/features/style/store/style-store';
import { ALL_ACCESS } from '@/lib/purchases';

interface AllAccessCardProps {
  shop: ReturnType<typeof usePurchases>;
}

/** Stays hidden until the store has All Access for sale. */
export function AllAccessCard({ shop }: AllAccessCardProps) {
  const owned = useStyleStore((s) => s.allAccess);
  const price = shop.price(ALL_ACCESS);
  if (!owned && !price) return null;

  return (
    <Card tone="violet-gold">
      <View testID="all-access" className="gap-1">
        <SerifText className="text-3xl text-foreground">All Access</SerifText>
        <Text className="text-base leading-6 text-foreground">Every judge, theme and card style. It doesn’t remove ads.</Text>
      </View>
      {owned ? (
        <Text className="text-sm font-semibold text-foreground">Yours. Everything is unlocked.</Text>
      ) : (
        <>
          <Button testID="buy-all-access" isDisabled={shop.busy !== null} onPress={() => (pressHaptic(), void shop.buy(ALL_ACCESS))}>
            {shop.busy === ALL_ACCESS ? 'One moment…' : `Unlock everything for ${price}`}
          </Button>
          <Text className="text-sm text-muted">One payment, no subscription.</Text>
        </>
      )}
    </Card>
  );
}
