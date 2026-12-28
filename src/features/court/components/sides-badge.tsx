import { MaterialCommunityIcons } from '@expo/vector-icons';
import { View } from 'react-native';
import { Text } from '@/components/text';
import { useCSSVariable } from 'uniwind';

import { Pressable } from '@/components/pressable';
import type { Sides } from '@/features/court/types/court';
import { explain } from '@/lib/confirm';

interface SidesBadgeProps {
  sides: Sides;
  /** On a picture of the case there is nothing to tap. */
  still?: boolean;
}

/** "Both Sides In" or "One Side Only". The server decides which, so nobody can add it themselves. */
export function SidesBadge({ sides, still }: SidesBadgeProps) {
  const ink = useCSSVariable('--color-gold-ink');
  if (sides === 'one') {
    return (
      <View className="self-start rounded-lg bg-plain px-2.5 py-1">
        <Text className="text-xs font-semibold text-plain-ink">One Side Only</Text>
      </View>
    );
  }
  if (sides !== 'both') return null;
  const badge = (
    <View className="flex-row items-center gap-1.5 self-start rounded-lg bg-gold px-2.5 py-1">
      <MaterialCommunityIcons name="scale-balance" size={14} color={String(ink)} />
      <Text className="text-xs font-semibold text-gold-ink">Both Sides In</Text>
    </View>
  );
  if (still) return badge;
  return (
    <View className="flex-row">
      <Pressable
        testID="both-sides-badge"
        accessibilityRole="button"
        accessibilityLabel="Both sides submitted."
        hitSlop={10}
        onPress={() => explain('Both people told their side before voting opened.')}>
        {badge}
      </Pressable>
    </View>
  );
}
