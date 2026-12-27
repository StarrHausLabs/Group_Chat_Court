import { useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, Text, View } from 'react-native';

import { Card } from '@/components/card';
import { CaseList } from '@/features/court/components/case-list';
import { ChoiceChips } from '@/features/court/components/choice-chips';
import { SORTS } from '@/features/court/components/hot-cases';
import { useHotCases } from '@/features/court/hooks/use-hot-cases';
import { useNow } from '@/features/court/hooks/use-now';
import type { HotSort } from '@/features/court/types/court';
import { StatusBarScrim } from '@/components/status-bar-scrim';

const DISCOVER_SORTS: { value: HotSort; label: string }[] = [{ value: 'juicy', label: 'Juicy' }, ...SORTS];

const FILTERS = [
  { value: 'all', label: 'All cases' },
  { value: 'both', label: 'Both Sides In' },
] as const;

export default function DiscoverScreen() {
  const [sort, setSort] = useState<HotSort>('juicy');
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['value']>('all');
  const [refreshing, setRefreshing] = useState(false);
  const { cases, error, load } = useHotCases(sort, filter === 'both');
  const now = useNow();
  const shown = cases?.filter((c) => Date.parse(c.closesAt) > now);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  return (
    <View className="flex-1 bg-background">
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="px-5 pt-safe-offset-2 pb-safe-offset-22 gap-6"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
      <View className="gap-1">
        <Text className="text-3xl font-bold text-foreground">Discover</Text>
        <Text className="text-sm text-muted">Every public case that still needs a jury.</Text>
      </View>
      <View className="gap-3">
        <ChoiceChips options={FILTERS} value={filter} onChange={setFilter} />
        <ChoiceChips options={DISCOVER_SORTS} value={sort} onChange={setSort} />
      </View>
      {shown?.length ? (
        <CaseList cases={shown} now={now} />
      ) : (
        <Card>
          {!shown && !error ? <ActivityIndicator /> : null}
          <Text className="text-base text-muted">
            {error ?? (!shown ? 'Calling the public gallery…' : filter === 'both' ? 'No open case has both sides in right now.' : 'No public cases are open. File one and let strangers decide.')}
          </Text>
        </Card>
      )}
    </ScrollView>
    <StatusBarScrim />
    </View>
  );
}
