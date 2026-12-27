import { Button } from 'heroui-native';
import { router } from 'expo-router';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { Card } from '@/components/card';
import { pressHaptic } from '@/components/pressable';
import { MonoText } from '@/features/court/components/mono-text';
import { SerifText } from '@/features/court/components/serif-text';
import { useJudges } from '@/features/court/hooks/use-judges';
import { JUDGES } from '@/features/court/utils/verdicts';

export default function JudgesScreen() {
  const s = useJudges();

  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="px-5 pt-6 pb-safe-offset-4 gap-6">
      <View className="flex-row items-center justify-between">
        <MonoText className="text-xs tracking-widest text-guilty">THE BENCH</MonoText>
        <Button size="sm" variant="ghost" onPress={() => router.back()}>
          Done
        </Button>
      </View>
      <View className="gap-1">
        <SerifText className="text-3xl font-bold text-foreground">Judges</SerifText>
        <Text className="text-base leading-6 text-muted">
          The jury always decides who’s guilty. Your judge only writes the sentence, and every judge follows the same safety rules.
        </Text>
      </View>

      {JUDGES.map((j) => {
        const product = s.products.find((p) => p.judge === j.value);
        const price = product ? s.prices[product.productId] : undefined;
        const isMine = j.value === 'main' || s.owned.includes(j.value);
        return (
          <Card key={j.value}>
            <SerifText className="text-xl font-semibold text-foreground">{j.name}</SerifText>
            <Text className="text-base text-muted">{j.blurb}</Text>
            {isMine ? (
              <MonoText className="text-xs tracking-widest text-innocent">{j.value === 'main' ? 'FREE' : 'YOURS'}</MonoText>
            ) : product && price ? (
              <Button testID={`buy-${j.value}`} onPress={() => (pressHaptic(), s.buy(product.productId))} isDisabled={s.busy !== null}>
                {s.busy === product.productId ? 'One moment…' : `Hire for ${price}`}
              </Button>
            ) : s.loading ? (
              <ActivityIndicator />
            ) : (
              <MonoText className="text-xs tracking-widest text-muted">NOT ON SALE YET</MonoText>
            )}
          </Card>
        );
      })}

      {s.message ? <Text className="text-sm leading-5 text-foreground">{s.message}</Text> : null}

      {s.onSale ? (
        <View className="gap-2">
          <Button testID="restore-purchases" variant="secondary" onPress={() => (pressHaptic(), s.restore())} isDisabled={s.busy !== null}>
            {s.busy === 'restore' ? 'Restoring…' : 'Restore Purchases'}
          </Button>
          <Text className="px-1 text-sm text-muted">Each judge is a one-time purchase.</Text>
        </View>
      ) : null}
    </ScrollView>
  );
}
