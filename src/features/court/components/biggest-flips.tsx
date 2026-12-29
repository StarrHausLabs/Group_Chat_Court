import { router } from 'expo-router';
import { useEffect } from 'react';

import { Card } from '@/components/card';
import { ListRow } from '@/components/list-row';
import { Section } from '@/components/section';
import { useCourtStore } from '@/features/court/store/court-store';

const FLIPS_ON_HOME = 3;

export function BiggestFlips() {
  const flips = useCourtStore((s) => s.flips);
  const loadFlips = useCourtStore((s) => s.loadFlips);

  useEffect(() => {
    loadFlips().catch(() => undefined);
  }, [loadFlips]);

  if (!flips.length) return null;
  return (
    <Section title="Biggest flips">
      <Card list>
        {flips.slice(0, FLIPS_ON_HOME).map((f, i) => (
          <ListRow
            key={f.id}
            testID={i === 0 ? 'biggest-flip-top' : undefined}
            title={f.title}
            subtitle={`${f.flipped}% flipped · ${f.votes} votes${f.closed ? ' · Closed' : ''}`}
            onPress={() => router.push(`/case/${f.id}`)}
          />
        ))}
      </Card>
    </Section>
  );
}
