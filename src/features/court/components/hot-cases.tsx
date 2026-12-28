import { Button } from 'heroui-native';
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator } from 'react-native';
import { Text } from '@/components/text';

import { Card } from '@/components/card';
import { pressHaptic } from '@/components/pressable';
import { Section } from '@/components/section';
import { CaseList } from '@/features/court/components/case-list';
import { ChoiceChips } from '@/features/court/components/choice-chips';
import { useHotCases } from '@/features/court/hooks/use-hot-cases';
import { useNow } from '@/features/court/hooks/use-now';
import type { HotSort } from '@/features/court/types/court';

export const SORTS: { value: HotSort; label: string }[] = [
  { value: 'trending', label: 'Trending' },
  { value: 'voted', label: 'Most voted' },
  { value: 'new', label: 'New' },
];

const JUICY_ON_HOME = 3;
const HOT_ON_HOME = 5;

interface HomeListProps {
  /** Already on screen as Case of the Day. */
  excludeID: string | null;
}

export function JuicyCases({ excludeID }: HomeListProps) {
  const { cases } = useHotCases('juicy');
  const now = useNow();
  const shown = cases?.filter((c) => c.id !== excludeID && Date.parse(c.closesAt) > now).slice(0, JUICY_ON_HOME);
  // Hot cases right below says when there's nothing open, or when loading failed.
  if (!shown?.length) return null;
  return (
    <Section title="Juicy cases">
      <CaseList cases={shown} now={now} />
    </Section>
  );
}

export function HotCases({ excludeID }: HomeListProps) {
  const [sort, setSort] = useState<HotSort>('trending');
  const { cases, error } = useHotCases(sort);
  const now = useNow();
  const shown = cases?.filter((c) => c.id !== excludeID && Date.parse(c.closesAt) > now);

  return (
    <Section title="Hot cases">
      <ChoiceChips options={SORTS} value={sort} onChange={setSort} />
      {shown?.length ? (
        <CaseList cases={shown.slice(0, HOT_ON_HOME)} now={now} />
      ) : (
        <Card>
          {!shown && !error ? <ActivityIndicator /> : null}
          <Text className="text-base text-muted">
            {shown ? 'No other public cases are open. File one and let strangers decide.' : (error ?? 'Calling the public gallery…')}
          </Text>
        </Card>
      )}
      {shown && shown.length > HOT_ON_HOME ? (
        <Button variant="secondary" onPress={() => (pressHaptic(), router.push('/discover'))}>
          See every open case
        </Button>
      ) : null}
    </Section>
  );
}
