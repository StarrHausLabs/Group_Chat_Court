import { View } from 'react-native';
import { Text } from '@/components/text';

import { MonoText } from '@/features/court/components/mono-text';
import type { Choice } from '@/features/court/types/court';
import { CHOICES, choiceLabel, share, type SideNames } from '@/features/court/utils/verdicts';
import { cn } from '@/lib/cn';

const FILL: Record<Choice, string> = {
  side_a: 'bg-gold',
  side_b: 'bg-violet',
  both: 'bg-split',
  no_one: 'bg-innocent',
};

interface TallyBarsProps {
  counts: Record<Choice, number>;
  total: number;
  myVote: Choice | null;
  names: SideNames;
  /** Replaces the "15 JURORS" line, e.g. when the bars count one person's votes. */
  footer?: string;
}

export function TallyBars({ counts, total, myVote, names, footer }: TallyBarsProps) {
  return (
    <View className="gap-3">
      {CHOICES.map((c) => {
        const pct = share(counts, total, c);
        return (
          <View key={c} className="gap-1">
            <View className="flex-row items-center justify-between gap-3">
              <Text className="flex-1 text-sm font-semibold text-foreground">
                {choiceLabel(c, names)}
                {myVote === c ? '  · your vote' : ''}
              </Text>
              <MonoText className="text-sm text-muted">{pct}%</MonoText>
            </View>
            <View className="h-2 overflow-hidden rounded-full bg-surface-secondary">
              <View className={cn('h-2 rounded-full', FILL[c])} style={{ width: `${pct}%` }} />
            </View>
          </View>
        );
      })}
      <MonoText className="text-xs text-muted">{footer ?? `${total} ${total === 1 ? 'JUROR' : 'JURORS'} · ANONYMOUS`}</MonoText>
    </View>
  );
}
