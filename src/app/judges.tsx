import { Button } from 'heroui-native';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { Card } from '@/components/card';
import { Pressable, pressHaptic } from '@/components/pressable';
import { Text } from '@/components/text';
import { useCourtColors } from '@/features/style/hooks/use-court-colors';
import { JudgeNameCard } from '@/features/court/components/judge-name-card';
import { SerifText } from '@/features/court/components/serif-text';
import { AllAccessCard } from '@/features/purchases/components/all-access-card';
import { useJudges } from '@/features/court/hooks/use-judges';
import type { Judge } from '@/features/court/types/court';
import { JUDGES } from '@/features/court/utils/verdicts';

export default function JudgesScreen() {
  const Court = useCourtColors();
  const s = useJudges();
  const [picked, setPicked] = useState<Judge>('main');

  // Only judges whose store product is live and priced are offered for sale.
  const shown = JUDGES.filter((j) => {
    if (j.value === 'main' || s.owned.includes(j.value)) return true;
    const product = s.products.find((p) => p.judge === j.value);
    return product ? s.price(product.productId) !== null : false;
  });
  const pickedProduct = s.products.find((p) => p.judge === picked);
  const pickedPrice = pickedProduct ? s.price(pickedProduct.productId) : null;
  const canBuy = picked !== 'main' && !s.owned.includes(picked) && pickedProduct && pickedPrice;
  const pickedName = JUDGES.find((j) => j.value === picked)?.name ?? 'The Judge';
  const pickedOwned = picked === 'main' || s.owned.includes(picked);

  return (
    <KeyboardAwareScrollView bottomOffset={160} keyboardShouldPersistTaps="handled" className="flex-1 bg-background" contentContainerClassName="px-5 pt-6 pb-safe-offset-4 gap-6">
      <View className="flex-row items-start justify-between gap-4">
        <View className="flex-1 gap-1">
          <SerifText className="text-5xl text-gold">Pick your judge</SerifText>
          <Text className="text-base text-muted">Same case, very different attitude.</Text>
        </View>
        <Pressable
          testID="close-judges"
          accessibilityLabel="Close"
          onPress={() => router.back()}
          className="size-11 items-center justify-center rounded-full bg-surface">
          <SymbolView name="xmark" size={18} tintColor={Court.fg} fallback={<Text className="text-lg text-foreground">×</Text>} />
        </Pressable>
      </View>

      <View className="gap-3">
        {shown.map((j) => {
          const product = s.products.find((p) => p.judge === j.value);
          const price = product ? s.price(product.productId) : null;
          const tag = j.value === 'main' ? 'Free' : s.owned.includes(j.value) ? 'Yours' : (price ?? '');
          const selected = picked === j.value;
          const nick = s.nicknames[j.value];
          const name = nick ? `${nick} (${j.name})` : j.name;
          return (
            <Pressable key={j.value} testID={`judge-${j.value}`} accessibilityState={{ selected }} onPress={() => setPicked(j.value)}>
              {selected ? (
                <Card tone="violet-gold">
                  <JudgeRow name={name} tag={tag} line={j.line} big />
                </Card>
              ) : (
                <Card>
                  <JudgeRow name={name} tag={tag} line={j.line} />
                </Card>
              )}
            </Pressable>
          );
        })}
        {s.loading ? <ActivityIndicator color={Court.gold} /> : null}
        {!s.loading && shown.length === 1 ? (
          <Text className="px-1 text-sm leading-5 text-muted">More judges are on their way. For now, The Judge hears every case.</Text>
        ) : null}
      </View>

      {s.loading ? null : <AllAccessCard shop={s.shop} />}

      {pickedOwned && !s.loading ? (
        <JudgeNameCard
          key={picked}
          judge={picked}
          baseName={pickedName}
          current={s.nicknames[picked]}
          busy={s.busy === `name-${picked}`}
          onSave={(name) => s.rename(picked, name)}
        />
      ) : null}

      {s.message ? <Text className="text-sm leading-5 text-foreground">{s.message}</Text> : null}

      <View className="gap-3">
        {canBuy ? (
          <Button
            testID={`buy-${picked}`}
            size="lg"
            onPress={() => (pressHaptic(), s.shop.buy(pickedProduct.productId))}
            isDisabled={s.busy !== null}>
            {s.busy === pickedProduct.productId ? 'One moment…' : `Unlock ${pickedName} for ${pickedPrice}`}
          </Button>
        ) : null}
        <Button testID="keep-free-judge" size="lg" variant="secondary" onPress={() => (pressHaptic(), router.back())}>
          {canBuy ? 'Keep the free judge' : 'Done'}
        </Button>
        {s.onSale ? (
          <View className="flex-row items-center justify-between gap-3 px-1">
            <Text className="flex-1 text-sm text-muted">One-time purchase, no subscription</Text>
            <Pressable testID="restore-purchases" onPress={() => s.shop.restore()} isDisabled={s.busy !== null}>
              <Text className="text-sm font-semibold text-foreground underline">{s.busy === 'restore' ? 'Restoring…' : 'Restore purchases'}</Text>
            </Pressable>
          </View>
        ) : null}
        <Text className="px-1 text-xs leading-4 text-muted">
          The jury always decides who’s guilty. Your judge only writes the sentence, and every judge follows the same safety rules.
        </Text>
      </View>
    </KeyboardAwareScrollView>
  );
}

function JudgeRow({ name, tag, line, big }: { name: string; tag: string; line: string; big?: boolean }) {
  return (
    <View className="gap-1.5">
      <View className="flex-row items-center justify-between gap-3">
        <Text className="text-lg font-bold text-foreground">{name}</Text>
        <Text className={tag === 'Free' || tag === 'Yours' ? 'text-sm font-semibold text-muted' : 'text-base font-bold text-gold'}>{tag}</Text>
      </View>
      <Text className={big ? 'text-xl leading-7 font-semibold text-foreground' : 'text-base leading-6 text-foreground'}>“{line}”</Text>
    </View>
  );
}
