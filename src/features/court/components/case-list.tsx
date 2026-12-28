import { router } from 'expo-router';
import { View } from 'react-native';
import { Text } from '@/components/text';

import { Card } from '@/components/card';
import { Pressable } from '@/components/pressable';
import { MonoText } from '@/features/court/components/mono-text';
import { SerifText } from '@/features/court/components/serif-text';
import { SidesBadge } from '@/features/court/components/sides-badge';
import type { HotCase } from '@/features/court/types/court';
import { closesIn } from '@/features/court/utils/deadline';

interface CaseListProps {
  cases: HotCase[];
  now: number;
}

/** Public cases open for voting. */
export function CaseList({ cases, now }: CaseListProps) {
  return (
    <Card list>
      {cases.map((c) => (
        <Pressable key={c.id} testID={`hot-${c.id}`} accessibilityRole="button" onPress={() => router.push(`/case/${c.id}`)}>
          <View className="gap-2 py-4">
            <View className="flex-row flex-wrap items-center justify-between gap-2">
              <Text className="text-xs font-semibold uppercase tracking-wide text-muted">{c.category}</Text>
              <SidesBadge sides={c.sides} />
            </View>
            <SerifText className="text-lg font-semibold text-foreground" numberOfLines={2}>
              {c.title}
            </SerifText>
            <Text className="text-sm leading-5 text-muted" numberOfLines={2}>
              {c.excerpt}
            </Text>
            <View className="flex-row items-center justify-between gap-3">
              <MonoText className="text-xs text-foreground">
                {c.total === null ? 'Vote to see the count' : `${c.total} ${c.total === 1 ? 'vote' : 'votes'}`}
              </MonoText>
              <MonoText className="text-xs text-guilty">{closesIn(c.closesAt, now)}</MonoText>
            </View>
          </View>
        </Pressable>
      ))}
    </Card>
  );
}
