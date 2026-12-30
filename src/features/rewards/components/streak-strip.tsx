import { Ionicons } from '@expo/vector-icons';
import { View } from 'react-native';

import { Text } from '@/components/text';
import { useRewardsStore } from '@/features/rewards/store/rewards-store';
import { useCourtColors } from '@/features/style/hooks/use-court-colors';

/** One line at the top of Home: the streak, and what keeping it going earns. */
export function StreakStrip() {
  const Court = useCourtColors();
  const r = useRewardsStore((s) => s.rewards);
  if (!r) return null;
  const toGo = r.streakGoal - (r.streak % r.streakGoal);
  const line = r.votedToday
    ? toGo === r.streakGoal
      ? 'Free 24-hour Court Pass earned!'
      : `${toGo} more ${toGo === 1 ? 'day' : 'days'} for a free Court Pass`
    : r.streak
      ? 'Vote today to keep it going'
      : `Vote ${r.streakGoal} days in a row for a free Court Pass`;
  return (
    <View testID="streak" className="flex-row items-center gap-3 rounded-full border border-border bg-surface px-4 py-2.5">
      <Ionicons name="flame" size={18} color={r.streak ? Court.gold : Court.muted} />
      {r.streak ? <Text className="text-sm font-bold text-foreground">{`${r.streak}-day streak`}</Text> : null}
      <Text className="flex-1 text-sm text-muted" numberOfLines={1}>
        {line}
      </Text>
    </View>
  );
}
