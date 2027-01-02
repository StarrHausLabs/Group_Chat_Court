import { Button } from 'heroui-native';
import { useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, ScrollView, View } from 'react-native';

import { Card } from '@/components/card';
import { PageHeader } from '@/components/page-header';
import { pressHaptic } from '@/components/pressable';
import { Text } from '@/components/text';
import { BackLink } from '@/features/court/components/back-link';
import { ChoiceChips } from '@/features/court/components/choice-chips';
import { MonthCard } from '@/features/court/components/month-card';
import { SerifText } from '@/features/court/components/serif-text';
import { useMonthScreen } from '@/features/court/hooks/use-month-screen';
import { monthName } from '@/features/court/utils/month';
import { CARD_HEIGHT, CARD_WIDTH } from '@/features/style/components/look-frame';
import { useCourtColors } from '@/features/style/hooks/use-court-colors';
import { useShareLook } from '@/features/style/hooks/use-share-look';

const SCALE = 0.8;

export default function MonthScreen() {
  const Court = useCourtColors();
  const look = useShareLook();
  const { which } = useLocalSearchParams<{ which?: string }>();
  const s = useMonthScreen(which === 'last' ? 'last' : 'this');

  return (
    <View className="flex-1 bg-background">
      <PageHeader>
        <BackLink />
      </PageHeader>
      <ScrollView className="flex-1 bg-background" contentContainerClassName="px-5 pt-2 pb-safe-offset-4 gap-6">
        <SerifText className="text-4xl text-foreground">Your month in court</SerifText>
        <ChoiceChips
          options={[
            { value: 'this', label: 'This month' },
            { value: 'last', label: 'Last month' },
          ]}
          value={s.which}
          onChange={s.setWhich}
        />
        {s.month && s.month.votes > 0 ? (
          <View className="gap-4">
            <View testID="month-card" className="self-center overflow-hidden rounded-3xl" style={{ width: CARD_WIDTH * SCALE, height: CARD_HEIGHT * SCALE }}>
              <View style={{ width: CARD_WIDTH, height: CARD_HEIGHT, transform: [{ scale: SCALE }], transformOrigin: 'top left' }}>
                <MonthCard month={s.month} look={look} />
              </View>
            </View>
            <Button testID="share-month" size="lg" onPress={() => (pressHaptic(), s.share())} isDisabled={s.sharing}>
              {s.sharing ? 'One moment…' : 'Share my recap'}
            </Button>
            <Text className="text-center text-sm leading-5 text-muted">Only your own numbers. Your username isn’t on it.</Text>
          </View>
        ) : (
          <Card>
            {s.month || s.error ? null : <ActivityIndicator color={Court.gold} />}
            <Text testID="month-empty" className="text-base leading-6 text-muted">
              {s.error ?? (s.month ? `No votes in ${monthName(s.month.month)}. Judge a case and your recap starts here.` : 'Counting your votes…')}
            </Text>
          </Card>
        )}
        {s.shareError ? <Text className="text-sm text-danger">{s.shareError}</Text> : null}
      </ScrollView>
      {s.month && s.month.votes > 0 ? (
        <View className="absolute" style={{ left: -CARD_WIDTH * 4, top: 0 }} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <MonthCard month={s.month} look={look} frameRef={s.card} />
        </View>
      ) : null}
    </View>
  );
}
