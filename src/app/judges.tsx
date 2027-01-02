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
import { SerifText } from '@/features/court/components/serif-text';
import { AllAccessCard } from '@/features/purchases/components/all-access-card';
import { CourtPassCard } from '@/features/rewards/components/court-pass-card';
import { useCourtPass } from '@/features/rewards/hooks/use-court-pass';
import { TRIO, TRIO_PRODUCT, useJudges } from '@/features/court/hooks/use-judges';
import type { Judge } from '@/features/court/types/court';
import { JUDGES, PREVIEW_CASE, judgeName } from '@/features/court/utils/verdicts';

export default function JudgesScreen() {
  const Court = useCourtColors();
  const s = useJudges();
  const pass = useCourtPass() > 0;
  const [picked, setPicked] = useState<Judge>('main');

  // Only judges whose store product is live and priced are offered for sale.
  const shown = JUDGES.filter((j) => {
    if (j.value === 'main' || j.value === s.free || s.owned.includes(j.value)) return true;
    const product = s.products.find((p) => p.judge === j.value);
    return product ? s.price(product.productId) !== null : false;
  });
  const pickedProduct = s.products.find((p) => p.judge === picked);
  const pickedPrice = pickedProduct ? s.price(pickedProduct.productId) : null;
  const canBuy = picked !== 'main' && !s.owned.includes(picked) && pickedProduct && pickedPrice;
  const trioPrice = s.price(TRIO_PRODUCT);
  const trioLeft = TRIO.filter((j) => !s.owned.includes(j)).length;
  const pickedName = JUDGES.find((j) => j.value === picked)?.name ?? 'Judge Moe Hill';

  return (
    <KeyboardAwareScrollView bottomOffset={160} keyboardShouldPersistTaps="handled" className="flex-1 bg-background" contentContainerClassName="px-5 pt-6 pb-safe-offset-4 gap-6">
      <View className="flex-row items-start justify-between gap-4">
        <View className="flex-1 gap-1">
          <SerifText className="text-5xl leading-tight text-gold">Pick your judge</SerifText>
          <Text className="text-base text-muted">Same case, very different attitude. Hear each one before you buy.</Text>
        </View>
        <Pressable
          testID="close-judges"
          accessibilityLabel="Close"
          onPress={() => router.back()}
          className="size-11 items-center justify-center rounded-full bg-surface">
          <SymbolView name="xmark" size={18} tintColor={Court.fg} fallback={<Text className="text-lg text-foreground">×</Text>} />
        </Pressable>
      </View>

      <Card>
        <Text className="text-xs font-semibold uppercase tracking-wide text-muted">The case</Text>
        <Text className="text-base font-semibold text-foreground">{PREVIEW_CASE.title}</Text>
        <Text className="text-sm text-muted">{PREVIEW_CASE.result}</Text>
      </Card>

      {s.free && !s.owned.includes(s.free) ? (
        <Text testID="week-judge" className="px-1 text-base leading-6 text-foreground">
          Judge of the Week is {judgeName(s.free)}. Free for everyone on any case you file this week. A new judge takes over on Monday.
        </Text>
      ) : null}

      <View className="gap-3">
        {shown.map((j) => {
          const product = s.products.find((p) => p.judge === j.value);
          const price = product ? s.price(product.productId) : null;
          const tag = j.value === 'main' ? 'Free' : s.owned.includes(j.value) ? (pass ? 'Open' : 'Yours') : j.value === s.free ? 'Free this week' : (price ?? '');
          const selected = picked === j.value;
          return (
            <Pressable key={j.value} testID={`judge-${j.value}`} accessibilityState={{ selected }} onPress={() => setPicked(j.value)}>
              {selected ? (
                <Card tone="violet-gold">
                  <JudgeRow name={j.name} blurb={j.blurb} tag={tag} line={j.line} big />
                </Card>
              ) : (
                <Card>
                  <JudgeRow name={j.name} blurb={j.blurb} tag={tag} line={j.line} />
                </Card>
              )}
            </Pressable>
          );
        })}
        {s.loading ? <ActivityIndicator color={Court.gold} /> : null}
        {!s.loading && shown.length === 1 ? (
          <Text className="px-1 text-sm leading-5 text-muted">More judges are on their way. For now, Judge Moe Hill hears every case.</Text>
        ) : null}
      </View>

      {trioPrice && trioLeft > 1 ? (
        <Card tone="violet-gold">
          <View testID="judge-trio" className="gap-1">
            <SerifText className="text-3xl text-foreground">The Judge Trio</SerifText>
            <Text className="text-base leading-6 text-foreground">{TRIO.map((j) => judgeName(j)).join(', ')}. Cheaper together.</Text>
          </View>
          <Button testID="buy-trio" isDisabled={s.busy !== null} onPress={() => (pressHaptic(), void s.shop.buy(TRIO_PRODUCT))}>
            {s.busy === TRIO_PRODUCT ? 'One moment…' : `Unlock the trio for ${trioPrice}`}
          </Button>
        </Card>
      ) : null}

      <CourtPassCard />

      {s.loading ? null : <AllAccessCard shop={s.shop} />}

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

function JudgeRow({ name, blurb, tag, line, big }: { name: string; blurb: string; tag: string; line: string; big?: boolean }) {
  return (
    <View className="gap-1.5">
      <View className="flex-row items-center justify-between gap-3">
        <Text className="text-lg font-bold text-foreground">{name}</Text>
        <Text className={tag.startsWith('Free') || tag === 'Yours' || tag === 'Open' ? 'text-sm font-semibold text-muted' : 'text-base font-bold text-gold'}>{tag}</Text>
      </View>
      <Text className="text-sm leading-5 text-muted">{blurb}</Text>
      <Text className={big ? 'text-xl leading-7 font-semibold text-foreground' : 'text-base leading-6 text-foreground'}>“{line}”</Text>
    </View>
  );
}
