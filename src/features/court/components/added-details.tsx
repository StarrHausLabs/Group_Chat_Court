import { View } from 'react-native';

import { Card } from '@/components/card';
import { Section } from '@/components/section';
import { Text } from '@/components/text';
import { MonoText } from '@/features/court/components/mono-text';
import type { AddedDetail } from '@/features/court/types/court';

interface AddedDetailsProps {
  details: AddedDetail[];
  sideA: string;
  sideB: string;
}

export function AddedDetails({ details, sideA, sideB }: AddedDetailsProps) {
  return (
    <Section title="Added after jurors asked">
      <Card list>
        {details.map((d) => (
          <View key={`${d.side}-${d.at}`} className="gap-1 py-3">
            <MonoText className="text-xs tracking-widest text-muted">{(d.side === 'a' ? sideA : sideB).toUpperCase()}</MonoText>
            <Text className="text-base text-foreground">{d.text}</Text>
          </View>
        ))}
      </Card>
    </Section>
  );
}
