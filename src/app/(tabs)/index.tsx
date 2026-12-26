import { Button, Chip } from 'heroui-native';
import { router } from 'expo-router';
import { ActivityIndicator, RefreshControl, ScrollView, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Card } from '@/components/card';
import { pressHaptic } from '@/components/pressable';
import { HotCases } from '@/features/court/components/hot-cases';
import { MonoText } from '@/features/court/components/mono-text';
import { SerifText } from '@/features/court/components/serif-text';
import { TallyBars } from '@/features/court/components/tally-bars';
import { VerdictCard } from '@/features/court/components/verdict-card';
import { VoteGrid } from '@/features/court/components/vote-grid';
import { useCourtScreen } from '@/features/court/hooks/use-court-screen';
import { useNow } from '@/features/court/hooks/use-now';
import { closesIn } from '@/features/court/utils/deadline';
import { caseNumber } from '@/features/court/utils/verdicts';
import { fadeIn } from '@/lib/motion';

export default function CourtScreen() {
  const { daily, pending, ruling, justRuled, refreshing, error, seated, castVote, rule, onRefresh } = useCourtScreen();
  const now = useNow();
  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

  return (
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

      {daily ? (
        <View className="gap-6">
          <View className="flex-row gap-4">
            <View className="w-0.5 rounded-full bg-guilty" />
            <View className="flex-1 gap-3">
              <View className="flex-row items-center gap-2">
                <MonoText className="text-xs tracking-widest text-muted">{caseNumber(daily.id)}</MonoText>
                <Chip size="sm" variant="secondary">
                  {daily.category}
                </Chip>
              </View>
              <SerifText className="text-3xl font-semibold leading-10 text-foreground">{daily.title}</SerifText>
              <Text className="text-base leading-6 text-foreground">{daily.story}</Text>
              <MonoText className="text-xs tracking-widest text-muted">FILED BY {daily.plaintiff.toUpperCase()}</MonoText>
              {daily.closesAt ? (
                <MonoText className="text-xs font-bold text-guilty">
                  {daily.total} {daily.total === 1 ? 'vote' : 'votes'} · {closesIn(daily.closesAt, now)}
                </MonoText>
              ) : null}
            </View>
          </View>

          {daily.myVote ? null : (
            <View className="gap-3">
              <Text className="text-sm font-semibold uppercase tracking-wide text-muted">How does the jury find?</Text>
              <VoteGrid onVote={castVote} pending={pending} />
            </View>
          )}

          {ruling ? (
            <Card>
              <View className="flex-row items-center gap-3">
                <ActivityIndicator />
                <Text className="text-base text-foreground">The judge is deliberating…</Text>
              </View>
            </Card>
          ) : null}

          {daily.myVote && !daily.verdict && !ruling ? (
            <Card>
              <Text className="text-sm font-semibold uppercase tracking-wide text-muted">The jury so far</Text>
              <TallyBars counts={daily.counts} total={daily.total} myVote={daily.myVote} />
              {daily.closesAt ? (
                <Text className="text-sm text-muted">Your vote is in. The judge rules when voting closes.</Text>
              ) : null}
              <Button
                variant="secondary"
                testID="daily-next"
                onPress={() => (pressHaptic(), daily.closesAt ? router.push(`/case/${daily.id}`) : rule(daily))}>
                {daily.closesAt ? 'Open the courtroom' : 'Call the verdict'}
              </Button>
            </Card>
          ) : null}

          {daily.myVote && daily.verdict && !ruling ? (
            <View className="gap-6">
              <VerdictCard verdict={daily.verdict} counts={daily.counts} total={daily.total} animate={justRuled} />
              {seated ? (
                <Animated.View entering={fadeIn}>
                  <Card>
                    <MonoText className="text-xs tracking-widest text-innocent">SEATED ON THE JURY</MonoText>
                    <Text className="text-base text-foreground">You called it the same way the judge did. Welcome to the bench.</Text>
                  </Card>
                </Animated.View>
              ) : null}
              <Card>
                <Text className="text-sm font-semibold uppercase tracking-wide text-muted">The jury’s split</Text>
                <TallyBars counts={daily.counts} total={daily.total} myVote={daily.myVote} />
              </Card>
              <Button variant="secondary" onPress={() => (pressHaptic(), router.push(`/case/${daily.id}`))}>
                Open the courtroom
              </Button>
            </View>
          ) : null}
        </View>
      ) : (
        <Card>
          {error ? null : <ActivityIndicator />}
          <Text className="text-base text-muted">{error ?? 'Fetching today’s docket…'}</Text>
        </Card>
      )}

      {daily && error ? <Text className="text-sm text-danger">{error}</Text> : null}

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
  );
}
