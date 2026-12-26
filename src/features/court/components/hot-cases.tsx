import { router } from 'expo-router';
import { ActivityIndicator, Text, View } from 'react-native';

import { Card } from '@/components/card';
import { Pressable } from '@/components/pressable';
import { Section } from '@/components/section';
import { ChoiceChips } from '@/features/court/components/choice-chips';
import { MonoText } from '@/features/court/components/mono-text';
import { SerifText } from '@/features/court/components/serif-text';
import { useHotCases } from '@/features/court/hooks/use-hot-cases';
import { useNow } from '@/features/court/hooks/use-now';
import type { HotSort } from '@/features/court/types/court';
import { closesIn } from '@/features/court/utils/deadline';

const SORTS: { value: HotSort; label: string }[] = [
  { value: 'trending', label: 'Trending' },
  { value: 'voted', label: 'Most voted' },
  { value: 'new', label: 'New' },
];

interface HotCasesProps {
  /** Already on screen as Case of the Day. */
  excludeID: string | null;
}

export function HotCases({ excludeID }: HotCasesProps) {
  const { sort, setSort, cases, error } = useHotCases();
  const now = useNow();
  const shown = cases?.filter((c) => c.id !== excludeID && Date.parse(c.closesAt) > now);

  return (
    <Section title="Hot cases">
      <ChoiceChips options={SORTS} value={sort} onChange={setSort} />
      {shown?.length ? (
        <Card list>
          {shown.map((c) => (
            <Pressable key={c.id} testID={`hot-${c.id}`} accessibilityRole="button" onPress={() => router.push(`/case/${c.id}`)}>
              <View className="gap-2 py-4">
                <Text className="text-xs font-semibold uppercase tracking-wide text-muted">{c.category}</Text>
                <SerifText className="text-lg font-semibold text-foreground" numberOfLines={2}>
                  {c.title}
                </SerifText>
                <Text className="text-sm leading-5 text-muted" numberOfLines={2}>
                  {c.excerpt}
                </Text>
                <View className="flex-row items-center justify-between gap-3">
                  <MonoText className="text-xs text-foreground">
                    {c.total} {c.total === 1 ? 'vote' : 'votes'}
                    {sort === 'trending' && c.recent > 0 ? ` · ${c.recent} today` : ''}
                  </MonoText>
                  <MonoText className="text-xs text-guilty">{closesIn(c.closesAt, now)}</MonoText>
                </View>
              </View>
            </Pressable>
          ))}
        </Card>
      ) : (
        <Card>
          {!shown && !error ? <ActivityIndicator /> : null}
          <Text className="text-base text-muted">
            {shown ? 'No other public cases are open. File one and let strangers decide.' : (error ?? 'Calling the public gallery…')}
          </Text>
        </Card>
      )}
    </Section>
  );
}
