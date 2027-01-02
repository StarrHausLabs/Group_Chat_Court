import { router } from 'expo-router';
import { useEffect } from 'react';

import { Card } from '@/components/card';
import { ListRow } from '@/components/list-row';
import { Section } from '@/components/section';
import { useExtrasStore } from '@/features/court/store/extras-store';

const ON_HOME = 3;

/** What happened after the verdicts, and the week's closest call. Hidden until there's something real to show. */
export function CourtStories() {
  const aftermaths = useExtrasStore((s) => s.aftermaths);
  const divide = useExtrasStore((s) => s.divide);
  const loadStories = useExtrasStore((s) => s.loadStories);

  useEffect(() => {
    loadStories().catch(() => undefined);
  }, [loadStories]);

  return (
    <>
      {aftermaths.length ? (
        <Section title="The aftermath">
          <Card list>
            {aftermaths.slice(0, ON_HOME).map((a) => (
              <ListRow
                key={a.id}
                testID={`aftermath-${a.id}`}
                title={a.title}
                subtitle={a.voted ? 'You judged this. See what happened next' : 'See what happened after the verdict'}
                onPress={() => router.push(`/case/${a.id}`)}
              />
            ))}
          </Card>
        </Section>
      ) : null}
      {divide ? (
        <Section title="Too close to call">
          <Card list>
            <ListRow testID="great-divide" title={divide.title} subtitle={`The jury split ${divide.top}% to ${divide.second}% · ${divide.votes} votes`} onPress={() => router.push(`/case/${divide.id}`)} />
          </Card>
        </Section>
      ) : null}
    </>
  );
}
