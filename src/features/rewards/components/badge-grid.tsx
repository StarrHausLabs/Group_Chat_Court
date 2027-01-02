import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { View } from 'react-native';

import { Card } from '@/components/card';
import { Pressable } from '@/components/pressable';
import { Text } from '@/components/text';
import type { Badge } from '@/features/rewards/types/rewards';
import { useCourtColors } from '@/features/style/hooks/use-court-colors';
import { explain } from '@/lib/confirm';

const ICONS: Record<string, ComponentProps<typeof Ionicons>['name']> = {
  holdout: 'hand-left',
  first: 'flash',
  streak: 'flame',
  'open-mind': 'swap-horizontal',
  stone: 'lock-closed',
  drama: 'megaphone',
  chill: 'cafe',
  filer: 'document-text',
  bench: 'people',
  veteran: 'medal',
  closure: 'book',
  champ: 'trophy',
};

/** Earned badges first, then the closest ones, each with how far along it is. */
export function BadgeGrid({ badges }: { badges: Badge[] }) {
  const Court = useCourtColors();
  const sorted = [...badges].sort((a, b) => Number(b.earned) - Number(a.earned) || b.progress / b.goal - a.progress / a.goal);
  return (
    <View className="flex-row flex-wrap justify-between gap-y-3">
      {sorted.map((b) => (
        <Pressable
          key={b.id}
          className="w-[48%]"
          testID={`badge-${b.id}`}
          accessibilityRole="button"
          accessibilityLabel={`${b.name}. ${b.earned ? 'Earned.' : `${b.progress} of ${b.goal}.`} ${b.how}`}
          onPress={() => explain(b.name, b.how)}>
          <Card tone={b.earned ? 'gold' : undefined}>
            <View className={b.earned ? 'size-10 items-center justify-center rounded-full bg-gold' : 'size-10 items-center justify-center rounded-full bg-surface-secondary'}>
              <Ionicons name={ICONS[b.id] ?? 'ribbon'} size={20} color={b.earned ? Court.onGold : Court.muted} />
            </View>
            <Text className="text-sm font-bold text-foreground" numberOfLines={1}>
              {b.name}
            </Text>
            <Text className="min-h-12 text-xs leading-4 text-muted" numberOfLines={3}>
              {b.how}
            </Text>
            <View className="h-1.5 overflow-hidden rounded-full bg-surface-secondary">
              <View className="h-1.5 rounded-full bg-gold" style={{ width: `${b.earned ? 100 : Math.round((b.progress / b.goal) * 100)}%` }} />
            </View>
          </Card>
        </Pressable>
      ))}
    </View>
  );
}
