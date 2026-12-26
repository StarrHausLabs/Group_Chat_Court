import { View, Text } from 'react-native';

import { MonoText } from '@/features/court/components/mono-text';
import type { Choice } from '@/features/court/types/court';
import { CHOICES, share } from '@/features/court/utils/verdicts';
import { cn } from '@/lib/cn';

const FILL: Record<Choice, string> = {
  guilty: 'bg-guilty',
  not_guilty: 'bg-innocent',
  both: 'bg-split',
  evidence: 'bg-rule',
};

interface TallyBarsProps {
  counts: Record<Choice, number>;
  total: number;
  myVote: Choice | null;
  /** Replaces the "15 JURORS" line, e.g. when the bars count one person's votes. */
  footer?: string;
}

export function TallyBars({ counts, total, myVote, footer }: TallyBarsProps) {
  return (
    <View className="gap-3">
      {CHOICES.map((c) => {
        const pct = share(counts, total, c.value);
        return (
          <View key={c.value} className="gap-1">
            <View className="flex-row items-center justify-between">
              <Text className="text-sm font-semibold text-foreground">
                {c.label}
                {myVote === c.value ? '  · your vote' : ''}
              </Text>
              <MonoText className="text-sm text-muted">{pct}%</MonoText>
            </View>
            <View className="h-2 overflow-hidden rounded-full bg-surface-secondary">
              <View className={cn('h-2 rounded-full', FILL[c.value])} style={{ width: `${pct}%` }} />
            </View>
          </View>
        );
      })}
      <MonoText className="text-xs text-muted">
        {footer ?? `${total} ${total === 1 ? 'JUROR' : 'JURORS'} · ANONYMOUS`}
      </MonoText>
    </View>
  );
}
