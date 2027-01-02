import { Ionicons } from '@expo/vector-icons';
import { Button } from 'heroui-native';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { Card } from '@/components/card';
import { Pressable, pressHaptic } from '@/components/pressable';
import { Text } from '@/components/text';
import { SerifText } from '@/features/court/components/serif-text';
import type { CourtCase } from '@/features/court/types/court';
import { CardPreview } from '@/features/style/components/card-preview';
import { usePurchases } from '@/features/purchases/hooks/use-purchases';
import { useCourtColors } from '@/features/style/hooks/use-court-colors';
import { useOwnedStyles } from '@/features/style/hooks/use-owned-styles';
import { useStyleStore } from '@/features/style/store/style-store';
import type { CardLook } from '@/features/style/types/style';
import { CARD_LOOKS, inStore, isOwned } from '@/features/style/utils/catalog';
import { cn } from '@/lib/cn';

const LOOK_PRODUCTS = CARD_LOOKS.flatMap((l) => l.productID ?? []);

interface LookPickerProps {
  courtCase: CourtCase;
  now: number;
}

/**
 * Card styles on the share screen. Every look can be previewed on this very case; a locked
 * one is only a preview, and sharing carries on with the card style already in use.
 */
export function LookPicker({ courtCase, now }: LookPickerProps) {
  const Court = useCourtColors();
  const shop = usePurchases(LOOK_PRODUCTS);
  const styles = useOwnedStyles();
  const inUse = useStyleStore((s) => s.cardLook);
  const [peek, setPeek] = useState<CardLook>(inUse);
  const item = CARD_LOOKS.find((l) => l.id === peek) ?? CARD_LOOKS[0];
  const owned = isOwned(item, styles);
  const price = shop.price(item.productID);

  const pick = (look: CardLook) => {
    setPeek(look);
    const next = CARD_LOOKS.find((l) => l.id === look);
    if (next && isOwned(next, styles)) useStyleStore.getState().setCardLook(look);
  };

  const unlock = async () => {
    pressHaptic();
    if (!item.productID) return;
    const ok = await shop.buy(item.productID);
    if (ok) useStyleStore.getState().setCardLook(item.id);
  };

  return (
    <Card>
      <SerifText className="text-lg font-semibold text-foreground">Card style</SerifText>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2">
        {CARD_LOOKS.filter((l) => inStore(l, styles, shop.price)).map((l) => {
          const active = l.id === peek;
          const locked = !isOwned(l, styles);
          return (
            <Pressable
              key={l.id}
              testID={`look-${l.id}`}
              onPress={() => pick(l.id)}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              accessibilityLabel={locked ? `${l.name}, locked, preview` : l.name}>
              <View className={cn('flex-row items-center gap-1 rounded-full border px-3 py-2', active ? 'border-accent bg-accent' : 'border-border bg-surface-secondary')}>
                <Text className={cn('text-sm font-semibold', active ? 'text-accent-foreground' : 'text-foreground')}>{l.name}</Text>
                {locked ? <Ionicons name="lock-closed" size={12} color={active ? Court.onGold : Court.gold} /> : null}
              </View>
            </Pressable>
          );
        })}
      </ScrollView>

      <CardPreview courtCase={courtCase} now={now} look={peek} scale={0.5} testID="share-look-preview" />

      {owned ? (
        <Text className="text-xs text-muted">{peek === inUse ? `Sharing with the ${item.name} card.` : 'Tap a style to share with it.'}</Text>
      ) : (
        <View className="gap-2">
          <Text className="text-xs text-muted">
            Just a preview. Sharing stays free with your {CARD_LOOKS.find((l) => l.id === inUse)?.name ?? 'Classic'} card.
          </Text>
          <Button testID="unlock-look" variant="secondary" onPress={unlock} isDisabled={!price || shop.busy !== null}>
            {shop.busy === item.productID ? 'Buying…' : price ? `Unlock ${item.name} · ${price}` : shop.loaded ? 'Not in the store yet' : 'Loading price…'}
          </Button>
        </View>
      )}
      {shop.message ? <Text className="text-xs text-danger">{shop.message}</Text> : null}
    </Card>
  );
}
