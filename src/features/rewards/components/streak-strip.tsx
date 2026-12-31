import { Ionicons } from '@expo/vector-icons';
import { View } from 'react-native';

import { Text } from '@/components/text';
import { useRewardsStore } from '@/features/rewards/store/rewards-store';
import { useCourtColors } from '@/features/style/hooks/use-court-colors';

/** The top of Home: how to win a free Court Pass, and the juror's streak. Taking part wins the pass, not the streak. */
export function StreakStrip() {
  const Court = useCourtColors();
  const r = useRewardsStore((s) => s.rewards);
  if (!r) return null;
  const prize = 'Free for the top 3 each week';
  const line = !r.streak ? prize : r.votedToday ? `${prize} · ${r.streak}-day streak` : `Vote today to keep your ${r.streak}-day streak`;
  return (
    <View testID="streak" className="flex-row items-center gap-3 rounded-3xl border border-border bg-surface px-4 py-3">
      <Ionicons name="trophy" size={18} color={Court.gold} />
      <View className="flex-1 gap-0.5">
        <Text className="text-sm font-bold text-foreground">Most active jurors win a Court Pass</Text>
        <Text className="text-sm text-muted">{line}</Text>
      </View>
    </View>
  );
}
