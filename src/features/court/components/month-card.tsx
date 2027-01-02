import type { Ref } from 'react';
import { View } from 'react-native';

import { Text } from '@/components/text';
import { SerifText } from '@/features/court/components/serif-text';
import type { Month } from '@/features/court/types/extras';
import { monthLine, monthName } from '@/features/court/utils/month';
import { LookFrame } from '@/features/style/components/look-frame';
import type { CardLook } from '@/features/style/types/style';

interface MonthCardProps {
  month: Month;
  look: CardLook;
  frameRef?: Ref<View>;
  testID?: string;
}

/** The picture of a juror's month, in their chosen card style. Their own numbers only, and no username. */
export function MonthCard({ month: m, look, frameRef, testID }: MonthCardProps) {
  const rows = [
    m.topCategory ? { label: 'Most judged', value: m.topCategory } : null,
    m.mountain !== null ? { label: 'Called a mountain', value: `${m.mountain}%` } : null,
    m.flipped ? { label: 'Changed my mind', value: `${m.flipped} ${m.flipped === 1 ? 'time' : 'times'}` } : null,
    { label: 'Days in court', value: String(m.days) },
    m.filed ? { label: 'Cases filed', value: String(m.filed) } : null,
  ].filter((r) => r !== null);
  return (
    <LookFrame look={look} frameRef={frameRef} testID={testID} label="JUROR RECAP">
      <View className="items-center gap-1">
        <Text className="text-center text-2xl font-black text-foreground">{`My ${monthName(m.month)} in court`}</Text>
        <Text className="text-center text-sm font-semibold text-muted">{monthLine(m)}</Text>
      </View>
      <View className="items-center">
        <SerifText className="text-8xl text-gold">{m.votes}</SerifText>
        <Text className="text-base font-bold text-foreground">{m.votes === 1 ? 'case judged' : 'cases judged'}</Text>
      </View>
      <View className="self-stretch">
        {rows.map((r) => (
          <View key={r.label} className="flex-row items-center justify-between gap-3 border-t border-border py-2">
            <Text className="text-base text-muted">{r.label}</Text>
            <Text className="text-lg font-bold text-foreground">{r.value}</Text>
          </View>
        ))}
      </View>
    </LookFrame>
  );
}
