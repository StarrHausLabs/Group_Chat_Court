import { Button, Chip } from 'heroui-native';
import { router } from 'expo-router';
import { ActivityIndicator, RefreshControl, ScrollView, Text, View } from 'react-native';

import { Card } from '@/components/card';
import { ListRow } from '@/components/list-row';
import { pressHaptic } from '@/components/pressable';
import { Section } from '@/components/section';
import { StatusBarScrim } from '@/components/status-bar-scrim';
import { HotCases, JuicyCases } from '@/features/court/components/hot-cases';
import { MonoText } from '@/features/court/components/mono-text';
import { SerifText } from '@/features/court/components/serif-text';
import { SidesBadge } from '@/features/court/components/sides-badge';
import { TallyBars } from '@/features/court/components/tally-bars';
import { VoteGrid } from '@/features/court/components/vote-grid';
import { useCourtScreen } from '@/features/court/hooks/use-court-screen';
import { useNow } from '@/features/court/hooks/use-now';
import type { News } from '@/features/court/types/court';
import { closesIn } from '@/features/court/utils/deadline';
import { caseNumber } from '@/features/court/utils/verdicts';

const NEWS: Record<News, string> = {
  answered: 'The other side answered. Voting is open.',
  declined: 'The other side declined your summons.',
  private: 'The other side asked to keep this private.',
  expired: 'Your summons ran out of time.',
  rate: 'The sentence is in. Is it fair?',
  ruled: 'The jury has decided. Open it for the sentence.',
};

export default function CourtScreen() {
  const { daily, news, voting, refreshing, error, castVote, onRefresh } = useCourtScreen();
  const now = useNow();
  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

  const canVote = daily ? !daily.myVote && !daily.closed && daily.role === 'juror' : false;

  return (
    <View className="flex-1 bg-background">
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="px-5 pt-safe-offset-2 pb-safe-offset-22 gap-6"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
      <View className="flex-row items-end justify-between gap-3">
        <View className="flex-1 gap-1">
          <MonoText className="text-xs tracking-widest text-guilty">THE GROUP CHAT COURT</MonoText>
          <Text className="text-3xl font-bold text-foreground">Case of the Day</Text>
          <Text className="text-sm text-muted">{today}</Text>
        </View>
        <Button
          testID="file-case-top"
          size="sm"
          variant="secondary"
          accessibilityLabel="File a case"
          onPress={() => (pressHaptic(), router.push('/file-case'))}>
          File a case
        </Button>
      </View>

      {news.length ? (
        <Section title="News from the court">
          <Card list>
            {news.map((d) => (
              <ListRow key={d.id} title={d.title} subtitle={d.news ? NEWS[d.news] : undefined} onPress={() => router.push(`/case/${d.id}`)} />
            ))}
          </Card>
        </Section>
      ) : null}

      {daily ? (
        <View className="gap-6">
          <View className="flex-row gap-4">
            <View className="w-0.5 rounded-full bg-guilty" />
            <View className="flex-1 gap-3">
              <SidesBadge sides={daily.sides} />
              <View className="flex-row items-center gap-2">
                <MonoText className="text-xs tracking-widest text-muted">{caseNumber(daily.id)}</MonoText>
                <Chip size="sm" variant="secondary">
                  {daily.category}
                </Chip>
              </View>
              <SerifText className={canVote ? 'text-2xl font-semibold leading-8 text-foreground' : 'text-3xl font-semibold leading-10 text-foreground'}>{daily.title}</SerifText>
              <Text className="text-base leading-6 text-foreground" numberOfLines={canVote ? 2 : undefined}>
                {daily.story}
              </Text>
              {canVote ? null : (
<MonoText className="text-xs tracking-widest text-muted">{`${daily.sideA} VS. ${daily.sideB}`.toUpperCase()}</MonoText>
)}
              {daily.closesAt ? (
                <MonoText className="text-xs font-bold text-guilty">
                  {daily.total === null ? '' : `${daily.total} ${daily.total === 1 ? 'vote' : 'votes'} · `}
                  {closesIn(daily.closesAt, now)}
                </MonoText>
              ) : null}
            </View>
          </View>

          {canVote ? (
            <View className="gap-3">
              <Text className="text-sm font-semibold uppercase tracking-wide text-muted">How does the jury find?</Text>
              <VoteGrid key={daily.id} names={daily} onVote={castVote} busy={voting} />
            </View>
          ) : null}

          {daily.counts && daily.total !== null ? (
            <Card>
              <Text className="text-sm font-semibold uppercase tracking-wide text-muted">The jury so far</Text>
              <TallyBars counts={daily.counts} total={daily.total} myVote={daily.myVote} names={daily} />
              <Text className="text-sm text-muted">Your vote is in. Come back when voting closes for the verdict.</Text>
            </Card>
          ) : null}
          <Button variant="secondary" testID="daily-next" onPress={() => (pressHaptic(), router.push(`/case/${daily.id}`))}>
            Open the courtroom
          </Button>
        </View>
      ) : (
        <Card>
          {error ? null : <ActivityIndicator />}
          <Text className="text-base text-muted">{error ?? 'Fetching today’s docket…'}</Text>
        </Card>
      )}

      {daily && error ? <Text className="text-sm text-danger">{error}</Text> : null}

      <JuicyCases excludeID={daily?.id ?? null} />

      <HotCases excludeID={daily?.id ?? null} />

      <Card>
        <SerifText className="text-xl font-semibold text-foreground">Got a dispute of your own?</SerifText>
        <Text className="text-base leading-6 text-muted">
          Keep it to the group chat or open it to strangers, set a deadline, and let the jury decide who’s the problem.
        </Text>
        <Button onPress={() => (pressHaptic(), router.push('/file-case'))}>
          File your own case
        </Button>
      </Card>
    </ScrollView>
    <StatusBarScrim />
    </View>
  );
}
