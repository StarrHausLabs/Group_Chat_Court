import { Text, View } from 'react-native';

import { Card } from '@/components/card';
import { CountUp } from '@/features/court/components/count-up';
import { MonoText } from '@/features/court/components/mono-text';
import { SerifText } from '@/features/court/components/serif-text';
import { VerdictStamp } from '@/features/court/components/verdict-stamp';
import type { Choice, Verdict } from '@/features/court/types/court';
import { choiceLabel, rulingToChoice, share } from '@/features/court/utils/verdicts';

interface VerdictCardProps {
  verdict: Verdict;
  counts: Record<Choice, number>;
  total: number;
  animate: boolean;
  onLanded?: () => void;
}

export function VerdictCard({ verdict, counts, total, animate, onLanded }: VerdictCardProps) {
  const choice = rulingToChoice(verdict.ruling);
  const pct = share(counts, total, choice);
  return (
    <Card>
      <View className="items-center gap-4 py-2" testID="verdict-card">
        <MonoText className="text-xs tracking-widest text-muted">
          {verdict.appeal > 0 ? `RULING ON APPEAL ${verdict.appeal}` : 'THE COURT HAS RULED'}
        </MonoText>
        <VerdictStamp ruling={verdict.ruling} animate={animate} onLanded={onLanded} />
        {total > 0 ? (
          <View className="flex-row items-baseline gap-2">
            <CountUp value={pct} run={animate} suffix="%" className="text-3xl font-bold text-foreground" />
            <Text className="text-sm font-semibold uppercase text-muted">of the jury said {choiceLabel(choice)}</Text>
          </View>
        ) : null}
      </View>
      <View className="h-px bg-border" />
      <SerifText className="text-xl font-semibold leading-7 text-foreground">{verdict.headline}</SerifText>
      <View className="gap-1">
        <MonoText className="text-xs tracking-widest text-muted">JUDGE’S REASONING</MonoText>
        <Text className="text-base leading-6 text-foreground">{verdict.reasoning}</Text>
      </View>
      <View className="gap-1">
        <MonoText className="text-xs tracking-widest text-muted">SENTENCE</MonoText>
        <SerifText className="text-base italic leading-6 text-foreground">{verdict.sentence}</SerifText>
      </View>
    </Card>
  );
}
