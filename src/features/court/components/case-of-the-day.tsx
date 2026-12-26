import { Button, Chip } from 'heroui-native';
import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { Card } from '@/components/card';
import { pressHaptic } from '@/components/pressable';
import { MonoText } from '@/features/court/components/mono-text';
import { SerifText } from '@/features/court/components/serif-text';
import { TallyBars } from '@/features/court/components/tally-bars';
import type { CourtCase } from '@/features/court/types/court';
import { timeLeft } from '@/features/court/utils/verdicts';

export function CaseOfTheDay({ courtCase }: { courtCase: CourtCase }) {
  const status = courtCase.verdict ? 'Ruled' : timeLeft(courtCase.closesAt);
  const cta = courtCase.verdict ? 'Read the verdict' : courtCase.myVote ? 'See how the jury’s leaning' : 'Take your seat on the jury';

  return (
    <Card>
      <View className="flex-row items-center justify-between gap-2">
        <MonoText className="text-xs tracking-widest text-guilty">★ CASE OF THE DAY</MonoText>
        {status ? <MonoText className="text-xs tracking-widest text-muted">{status.toUpperCase()}</MonoText> : null}
      </View>
      <SerifText className="text-2xl font-semibold leading-8 text-foreground">{courtCase.title}</SerifText>
      <Text numberOfLines={3} className="text-base leading-6 text-muted">
        {courtCase.story}
      </Text>
      <View className="flex-row flex-wrap items-center gap-2">
        <Chip size="sm" variant="secondary">
          {courtCase.category}
        </Chip>
        <Text className="text-sm text-muted">
          {courtCase.total} {courtCase.total === 1 ? 'juror' : 'jurors'} so far
        </Text>
      </View>
      {courtCase.myVote ? <TallyBars counts={courtCase.counts} total={courtCase.total} myVote={courtCase.myVote} /> : null}
      <Button testID="open-case-of-day" onPress={() => (pressHaptic(), router.push(`/case/${courtCase.id}`))}>
        {cta}
      </Button>
      <Text className="text-xs text-muted">A new public case takes the stand every day.</Text>
    </Card>
  );
}
