import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { Card } from '@/components/card';
import { ListRow } from '@/components/list-row';
import { BackLink } from '@/features/court/components/back-link';
import { MonoText } from '@/features/court/components/mono-text';
import type { RankedJuror } from '@/features/court/types/court';
import { RANKED_VOTES } from '@/features/court/utils/verdicts';
import { apiGet } from '@/lib/api';

export default function LeaderboardScreen() {
  const [jurors, setJurors] = useState<RankedJuror[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiGet<{ jurors: RankedJuror[] }>('/jurors/leaderboard')
      .then((r) => setJurors(r.jurors))
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'The leaderboard couldn’t load.'));
  }, []);

  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="px-5 pt-safe-offset-2 pb-safe-offset-4 gap-6">
      <View className="flex-row">
        <BackLink />
      </View>
      <View className="gap-1">
        <Text className="text-3xl font-bold text-foreground">Leaderboard</Text>
        <Text className="text-sm leading-5 text-muted">
          Jurors who vote with the majority most often. You need {RANKED_VOTES} counted votes and a nickname on your Record to be listed.
        </Text>
      </View>
      {jurors?.length ? (
        <Card list>
          {jurors.map((j, i) => (
            <ListRow
              key={`${i}-${j.nickname}`}
              title={j.isMe ? `${j.nickname} (you)` : j.nickname}
              subtitle={[j.rank, j.rebel ? 'Rebel Juror' : null, `${j.counted} votes`].filter(Boolean).join(' · ')}
              left={<MonoText className="w-6 text-base font-bold text-muted">{i + 1}</MonoText>}
              right={<MonoText className="text-base font-bold text-foreground">{j.match}%</MonoText>}
            />
          ))}
        </Card>
      ) : (
        <Card>
          {!jurors && !error ? <ActivityIndicator /> : null}
          <Text className="text-base text-muted">{error ?? (jurors ? 'No one is ranked yet. The bench is open.' : 'Counting the votes…')}</Text>
        </Card>
      )}
    </ScrollView>
  );
}
