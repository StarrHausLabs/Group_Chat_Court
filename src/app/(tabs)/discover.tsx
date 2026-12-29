import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, View } from 'react-native';
import { Text } from '@/components/text';

import { Card } from '@/components/card';
import { useTabPadding } from '@/features/ads/hooks/use-tab-padding';
import { CaseList } from '@/features/court/components/case-list';
import { ChoiceChips } from '@/features/court/components/choice-chips';
import { SORTS } from '@/features/court/components/hot-cases';
import { SerifText } from '@/features/court/components/serif-text';
import { CATEGORIES } from '@/features/court/utils/verdicts';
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
  const padding = useTabPadding();
  const params = useLocalSearchParams<{ category?: string }>();
  const [category, setCategory] = useState<string | null>(params.category ?? null);
  const [seen, setSeen] = useState(params.category);
  if (params.category !== seen) {
    setSeen(params.category);
    setCategory(params.category ?? null);
  }
  const [sort, setSort] = useState<HotSort>('juicy');
  const [filter, setFilter] = useState<(typeof FILTERS)[number]['value']>('all');
  const [refreshing, setRefreshing] = useState(false);
  const { cases, error, load } = useHotCases(sort, filter === 'both');
  const now = useNow();
  const shown = cases?.filter((c) => Date.parse(c.closesAt) > now && (!category || c.category === category));

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  return (
    <View className="flex-1 bg-background">
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName={padding}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
      <View className="gap-1">
        <SerifText className="text-4xl text-foreground">DISCOVER</SerifText>
        <Text className="text-sm text-muted">Every public case that still needs a jury.</Text>
      </View>
      <View className="gap-3">
        <ChoiceChips options={FILTERS} value={filter} onChange={setFilter} />
        <ChoiceChips options={DISCOVER_SORTS} value={sort} onChange={setSort} />
        <ChoiceChips options={[{ value: null, label: 'Every category' }, ...CATEGORIES.map((c) => ({ value: c as string | null, label: c }))]} value={category} onChange={setCategory} />
      </View>
      {shown?.length ? (
        <CaseList cases={shown} now={now} />
      ) : (
        <Card>
          {!shown && !error ? <ActivityIndicator /> : null}
          <Text className="text-base text-muted">
            {error ?? (!shown ? 'Calling the public gallery…' : category ? `No open ${category} cases right now.` : filter === 'both' ? 'No open case has both sides in right now.' : 'No public cases are open. File one and let strangers decide.')}
          </Text>
        </Card>
      )}
    </ScrollView>
    <StatusBarScrim />
    </View>
  );
}
