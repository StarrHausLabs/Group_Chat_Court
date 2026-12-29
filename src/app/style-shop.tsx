import { Button } from 'heroui-native';
import { ScrollView, View } from 'react-native';
import { ScopedTheme } from 'uniwind';

import { Card } from '@/components/card';
import { Section } from '@/components/section';
import { Text } from '@/components/text';
import { BackLink } from '@/features/court/components/back-link';
import { SerifText } from '@/features/court/components/serif-text';
import { CardPreview } from '@/features/style/components/card-preview';
import { useStyleShopScreen } from '@/features/style/hooks/use-style-shop-screen';
import { CARD_LOOKS, THEMES, UNIWIND_THEME } from '@/features/style/utils/catalog';
import { SAMPLE_CASE } from '@/features/style/utils/sample-case';

const NOW = Date.now();

export default function StyleShopScreen() {
  const s = useStyleShopScreen();

  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="px-5 pt-safe-offset-2 pb-safe-offset-4 gap-6">
      <View className="gap-2">
        <BackLink />
        <Text testID="style-shop-title" className="text-3xl font-bold text-foreground">
          Style Shop
        </Text>
        <Text className="text-base leading-6 text-muted">One-time purchases. Try any theme free across the whole app before you buy.</Text>
      </View>

      <Section title="App themes">
        {THEMES.map((t) => {
          const owned = s.owns(t);
          const inUse = s.theme === t.id && s.preview === null;
          const trying = s.preview === t.id;
          return (
            <Card key={t.id}>
              <View className="flex-row items-center gap-4">
                <ScopedTheme theme={UNIWIND_THEME[t.id]}>
                  <View className="flex-row items-center gap-1 rounded-xl border border-border bg-background p-3" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                    <View className="size-6 rounded-full bg-gold" />
                    <View className="size-6 rounded-full bg-violet" />
                    <Text className="font-display text-xl text-foreground">Aa</Text>
                  </View>
                </ScopedTheme>
                <View className="flex-1 gap-1">
                  <SerifText className="text-xl text-foreground">{t.name}</SerifText>
                  <Text className="text-sm leading-5 text-muted">{t.blurb}</Text>
                </View>
              </View>
              <View className="flex-row items-center justify-between gap-3">
                <Text className="text-sm font-semibold text-foreground">{owned && t.productID ? 'Owned' : s.priceLabel(t)}</Text>
                <View className="flex-row gap-2">
                  {owned ? (
                    <Button testID={`theme-use-${t.id}`} size="sm" variant={inUse ? 'secondary' : 'primary'} isDisabled={inUse} onPress={() => s.useTheme(t.id)}>
                      {inUse ? 'In use' : 'Use'}
                    </Button>
                  ) : (
                    <>
                      <Button testID={`theme-try-${t.id}`} size="sm" variant="secondary" isDisabled={trying} onPress={() => s.tryTheme(t.id)}>
                        {trying ? 'Trying now' : 'Try it free'}
                      </Button>
                      <Button
                        testID={`theme-buy-${t.id}`}
                        size="sm"
                        isDisabled={!t.productID || !s.shop.price(t.productID) || s.shop.busy !== null}
                        onPress={() => s.buyTheme(t)}>
                        {s.shop.busy === t.productID ? 'Buying…' : 'Buy'}
                      </Button>
                    </>
                  )}
                </View>
              </View>
            </Card>
          );
        })}
      </Section>

      <Section title="Card styles">
        <Text className="text-sm leading-5 text-muted">The picture you share from a case. Sharing is always free with the Classic card.</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-5" contentContainerClassName="gap-4 px-5">
          {CARD_LOOKS.map((l) => {
            const owned = s.owns(l);
            const inUse = s.cardLook === l.id;
            return (
              <View key={l.id} className="w-48 gap-2">
                <CardPreview courtCase={SAMPLE_CASE} now={NOW} look={l.id} scale={0.5} testID={`look-preview-${l.id}`} />
                <SerifText className="text-lg text-foreground">{l.name}</SerifText>
                <Text className="text-xs leading-4 text-muted" numberOfLines={2}>
                  {l.blurb}
                </Text>
                <Text className="text-sm font-semibold text-foreground">{owned && l.productID ? 'Owned' : s.priceLabel(l)}</Text>
                {owned ? (
                  <Button testID={`look-use-${l.id}`} size="sm" variant={inUse ? 'secondary' : 'primary'} isDisabled={inUse} onPress={() => s.useLook(l.id)}>
                    {inUse ? 'In use' : 'Use'}
                  </Button>
                ) : (
                  <Button
                    testID={`look-buy-${l.id}`}
                    size="sm"
                    isDisabled={!l.productID || !s.shop.price(l.productID) || s.shop.busy !== null}
                    onPress={() => s.buyLook(l)}>
                    {s.shop.busy === l.productID ? 'Buying…' : 'Buy'}
                  </Button>
                )}
              </View>
            );
          })}
        </ScrollView>
      </Section>

      <Section title="Already bought?">
        <Card>
          <Text className="text-sm leading-5 text-muted">Styles belong to your account. Sign in on a new phone and they come back on their own, or restore them here.</Text>
          <Button testID="style-restore" variant="secondary" isDisabled={s.shop.busy !== null} onPress={s.restore}>
            {s.shop.busy === 'restore' ? 'Restoring…' : 'Restore purchases'}
          </Button>
        </Card>
        {s.shop.message ? <Text className="text-sm text-muted">{s.shop.message}</Text> : null}
      </Section>
    </ScrollView>
  );
}
