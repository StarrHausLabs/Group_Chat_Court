import { Button } from 'heroui-native';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { View } from 'react-native';

import { Card } from '@/components/card';
import { Pressable, pressHaptic } from '@/components/pressable';
import { Text } from '@/components/text';
import { useExtrasStore } from '@/features/court/store/extras-store';
import { MONTH_CARD_DAYS, MONTH_MIN_VOTES, monthName } from '@/features/court/utils/month';

/** Last month's recap, offered on Home for the first days of a new month. Gone once it's opened or put away. */
export function MonthOffer() {
  const last = useExtrasStore((s) => s.months.last);
  const seen = useExtrasStore((s) => s.monthSeen);
  const loadMonth = useExtrasStore((s) => s.loadMonth);
  const markSeen = useExtrasStore((s) => s.markMonthSeen);
  const early = new Date().getUTCDate() <= MONTH_CARD_DAYS;

  useEffect(() => {
    if (early) loadMonth('last').catch(() => undefined);
  }, [early, loadMonth]);

  if (!early || !last || last.votes < MONTH_MIN_VOTES || seen === last.month) return null;
  return (
    <Card tone="violet-gold">
      <View testID="month-offer" className="gap-1">
        <Text className="text-lg font-bold text-foreground">{`Your ${monthName(last.month)} in court is ready`}</Text>
        <Text className="text-sm text-muted">{`You judged ${last.votes} cases. See how you ruled.`}</Text>
      </View>
      <View className="flex-row items-center gap-4">
        <Button
          size="sm"
          testID="open-month"
          onPress={() => {
            pressHaptic();
            markSeen(last.month);
            router.push('/month?which=last');
          }}>
          See my recap
        </Button>
        <Pressable testID="dismiss-month" accessibilityRole="button" onPress={() => markSeen(last.month)}>
          <Text className="text-sm font-semibold text-muted">Not now</Text>
        </Pressable>
      </View>
    </Card>
  );
}
