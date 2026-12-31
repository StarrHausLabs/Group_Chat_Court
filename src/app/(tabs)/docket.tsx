import { Button, Input } from 'heroui-native';
import { router } from 'expo-router';
import { FlatList, RefreshControl, View } from 'react-native';
import { Text } from '@/components/text';

import { Card } from '@/components/card';
import { ListRow } from '@/components/list-row';
import { pressHaptic } from '@/components/pressable';
import { Section } from '@/components/section';
import { useTabPadding } from '@/features/ads/hooks/use-tab-padding';
import { MonoText } from '@/features/court/components/mono-text';
import { SerifText } from '@/features/court/components/serif-text';
import { useDocketScreen } from '@/features/court/hooks/use-docket-screen';
import { useNow } from '@/features/court/hooks/use-now';
import type { DocketEntry } from '@/features/court/types/court';
import { closesIn, duration, isClosed } from '@/features/court/utils/deadline';
import { RULING_INK, RULING_STAMP } from '@/features/court/utils/verdicts';
import { Stamp } from '@/features/court/components/stamp';
import { cn } from '@/lib/cn';
import { StatusBarScrim } from '@/components/status-bar-scrim';

function status(d: DocketEntry, now: number): string {
  if (d.ruling) return RULING_STAMP[d.ruling];
  if (d.sides === 'waiting') return d.summons === 'pending' && d.summonsEndsAt ? `${duration(d.summonsEndsAt, now)} left`.toUpperCase() : 'YOUR CALL';
  if (isClosed(d.closesAt, now)) return 'CLOSED';
  // Jurors see a count only once their vote is finished, so no count means it's still their turn.
  return d.role === 'juror' && d.total === null ? 'YOUR TURN' : 'OPEN';
}

function detail(d: DocketEntry, now: number): string {
  if (d.sides === 'waiting') {
    if (d.summons !== 'pending' || !d.summonsEndsAt) return d.summons === 'declined' ? 'They declined your summons' : 'Your summons ran out';
    return 'Waiting on the other side';
  }
  return [
    d.isPublic ? 'Public' : d.category,
    d.closesAt && !d.ruling && !isClosed(d.closesAt, now) ? closesIn(d.closesAt, now) : ROLE[d.role],
    d.total === null ? null : `${d.total} ${d.total === 1 ? 'juror' : 'jurors'}`,
  ]
    .filter(Boolean)
    .join(' · ');
}

const ROLE: Record<DocketEntry['role'], string> = { plaintiff: 'You filed', defendant: 'You’re the other side', juror: 'You’re on the jury' };

export default function DocketScreen() {
  const padding = useTabPadding();
  const s = useDocketScreen();
  const now = useNow();
  const filed = s.docket.filter((d) => d.role === 'plaintiff');
  const named = s.docket.filter((d) => d.role === 'defendant');
  const votes = s.docket.filter((d) => d.role === 'juror');

  return (
    <View className="flex-1 bg-background">
    <FlatList
      className="flex-1 bg-background"
      contentContainerClassName={padding}
      data={s.docket.length ? [{ filed, named, votes }] : []}
      keyExtractor={() => 'docket'}
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={s.refreshing} onRefresh={s.onRefresh} />}
      ListHeaderComponent={
        <View className="gap-6">
          <Text className="text-3xl font-bold text-foreground">My cases</Text>
          <Card>
            <Text className="text-base font-semibold text-foreground">Got a case code?</Text>
            <View className="flex-row gap-3">
              <View className="flex-1">
                <Input
                  className="leading-none"
                  testID="join-code"
                  placeholder="e.g. K7Q2XM"
                  value={s.code}
                  onChangeText={(t) => s.setCode(t.toUpperCase())}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  maxLength={8}
                  onSubmitEditing={s.join}
                />
              </View>
              <Button testID="join-case" onPress={() => (pressHaptic(), s.join())} isDisabled={s.joining}>
                Join jury
              </Button>
            </View>
            {s.error ? <Text className="text-sm text-danger">{s.error}</Text> : null}
          </Card>
        </View>
      }
      renderItem={({ item }) => (
        <View className="gap-6">
          <Section title="Cases I filed">
            {item.filed.length ? (
              <CaseRows cases={item.filed} now={now} />
            ) : (
              <Card>
                <Text testID="none-filed" className="text-base leading-6 text-muted">You haven’t filed a case yet.</Text>
                <Button variant="secondary" onPress={() => (pressHaptic(), router.push('/file-case'))}>
                  File a case
                </Button>
              </Card>
            )}
          </Section>
          {item.named.length ? (
            <Section title="I’m the other side">
              <CaseRows cases={item.named} now={now} />
            </Section>
          ) : null}
          {item.votes.length ? (
            <Section title="My votes">
              <CaseRows cases={item.votes} now={now} />
            </Section>
          ) : null}
        </View>
      )}
      ListEmptyComponent={
        <Card>
          <SerifText className="text-xl font-semibold text-foreground">No cases on the docket</SerifText>
          <Text className="text-base leading-6 text-muted">
            File your own dispute, or enter a friend’s case code above to sit on their jury.
          </Text>
          <Button variant="secondary" onPress={() => (pressHaptic(), router.push('/file-case'))}>
            File a case
          </Button>
        </Card>
      }
    />
    <StatusBarScrim />
    </View>
  );
}

function CaseRows({ cases, now }: { cases: DocketEntry[]; now: number }) {
  return (
    <Card list>
      {cases.map((d) => (
        <ListRow
          key={d.id}
          title={d.title}
          subtitle={detail(d, now)}
          right={
            <View className="items-end gap-1">
              <MonoText className={cn('text-xs font-bold tracking-widest', d.ruling ? RULING_INK[d.ruling] : 'text-foreground')}>{status(d, now)}</MonoText>
              {d.ruling && d.stamp ? <Stamp scale={d.stamp} size="xs" testID={`docket-stamp-${d.id}`} /> : null}
            </View>
          }
          onPress={() => router.push(`/case/${d.id}`)}
        />
      ))}
    </Card>
  );
}
