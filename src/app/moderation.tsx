import { Button } from 'heroui-native';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, View } from 'react-native';

import { Card } from '@/components/card';
import { pressHaptic } from '@/components/pressable';
import { BackLink } from '@/features/court/components/back-link';
import { MonoText } from '@/features/court/components/mono-text';
import { SerifText } from '@/features/court/components/serif-text';
import type { ModerationCase } from '@/features/court/types/court';
import { apiGet, apiPost } from '@/lib/api';
import { confirmDelete } from '@/lib/confirm';

/** For the app's admins: cases hidden by reports, and requests to take a case down. */
export default function ModerationScreen() {
  const [cases, setCases] = useState<ModerationCase[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiGet<{ cases: ModerationCase[] }>('/moderation/cases')
      .then((r) => setCases(r.cases))
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'The queue couldn’t load.'));
  }, []);

  const decide = async (id: string, action: 'restore' | 'remove') => {
    setError(null);
    try {
      await apiPost(`/moderation/cases/${id}`, { action });
      setCases((list) => list?.filter((c) => c.id !== id) ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That didn’t save. Try again.');
    }
  };

  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="px-5 pt-safe-offset-2 pb-safe-offset-4 gap-6">
      <View className="flex-row">
        <BackLink />
      </View>
      <Text className="text-3xl font-bold text-foreground">Cases to review</Text>
      {error ? <Text className="text-sm text-danger">{error}</Text> : null}
      {cases?.map((c) => (
        <Card key={c.id}>
          <MonoText className="text-xs tracking-widest text-muted">
            {c.hidden ? 'HIDDEN' : 'STILL VISIBLE'} · {c.reports} {c.reports === 1 ? 'REPORT' : 'REPORTS'}
          </MonoText>
          <SerifText className="text-xl font-semibold text-foreground">{c.title}</SerifText>
          <Text className="text-base leading-6 text-foreground">{c.story}</Text>
          {c.defense ? <Text className="text-base leading-6 text-foreground">{c.defense}</Text> : null}
          {c.requests.map((reason, i) => (
            <Text key={i} className="text-sm leading-5 text-muted">
              Removal request: {reason}
            </Text>
          ))}
          <Button variant="secondary" onPress={() => (pressHaptic(), decide(c.id, 'restore'))}>
            It’s fine, keep it
          </Button>
          <Button
            variant="danger"
            onPress={() =>
              confirmDelete({ title: 'Remove this case?', message: 'It’s deleted for everyone and its links stop working.', confirmLabel: 'Remove', onConfirm: () => decide(c.id, 'remove') })
            }>
            Remove the case
          </Button>
        </Card>
      ))}
      {cases?.length ? null : (
        <Card>
          {!cases && !error ? <ActivityIndicator /> : null}
          <Text className="text-base text-muted">{cases ? 'Nothing to review.' : 'Loading the queue…'}</Text>
        </Card>
      )}
    </ScrollView>
  );
}
