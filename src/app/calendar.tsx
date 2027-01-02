import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';

import { Card } from '@/components/card';
import { PageHeader } from '@/components/page-header';
import { Text } from '@/components/text';
import { BackLink } from '@/features/court/components/back-link';
import { SerifText } from '@/features/court/components/serif-text';
import { useExtrasStore } from '@/features/court/store/extras-store';
import type { CalendarDay } from '@/features/court/types/extras';
import { useCourtColors } from '@/features/style/hooks/use-court-colors';

export default function CalendarScreen() {
  const Court = useCourtColors();
  const loadCalendar = useExtrasStore((s) => s.loadCalendar);
  const [days, setDays] = useState<CalendarDay[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadCalendar()
      .then(setDays)
      .catch((e) => setError(e instanceof Error ? e.message : 'The calendar didn’t load.'));
  }, [loadCalendar]);

  return (
    <View className="flex-1 bg-background">
      <PageHeader>
        <BackLink />
      </PageHeader>
      <ScrollView className="flex-1 bg-background" contentContainerClassName="px-5 pt-2 pb-safe-offset-4 gap-6">
        <View className="gap-2">
          <SerifText className="text-4xl text-foreground">Court calendar</SerifText>
          <Text className="text-base leading-6 text-muted">A new theme for the Case of the Day, every day of the week. Skip any you like.</Text>
        </View>
        {days ? (
          <Card list>
            {days.map((d) => (
              <View key={d.id} testID={`day-${d.id}`} className="flex-row items-center gap-4 py-3">
                <Text className={d.today ? 'w-12 text-sm font-bold text-gold' : 'w-12 text-sm font-semibold text-muted'}>
                  {d.today ? 'Now' : new Date(d.at).toLocaleDateString(undefined, { weekday: 'short' })}
                </Text>
                <View className="flex-1 gap-0.5">
                  <Text className="text-base font-bold text-foreground">{d.name}</Text>
                  <Text className="text-sm text-muted">{d.blurb}</Text>
                </View>
              </View>
            ))}
          </Card>
        ) : (
          <Card>
            {error ? null : <ActivityIndicator color={Court.gold} />}
            <Text className="text-base text-muted">{error ?? 'Checking the calendar…'}</Text>
          </Card>
        )}
      </ScrollView>
    </View>
  );
}
