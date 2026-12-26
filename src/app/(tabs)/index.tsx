import { Button, Chip } from 'heroui-native';
import { router } from 'expo-router';
import { ActivityIndicator, RefreshControl, ScrollView, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { Card } from '@/components/card';
import { ListRow } from '@/components/list-row';
import { pressHaptic } from '@/components/pressable';
import { Section } from '@/components/section';
import { CaseOfTheDay } from '@/features/court/components/case-of-the-day';
import { MonoText } from '@/features/court/components/mono-text';
import { SerifText } from '@/features/court/components/serif-text';
import { TallyBars } from '@/features/court/components/tally-bars';
import { VerdictCard } from '@/features/court/components/verdict-card';
import { VoteGrid } from '@/features/court/components/vote-grid';
import { useCourtScreen } from '@/features/court/hooks/use-court-screen';
import { caseNumber, timeLeft } from '@/features/court/utils/verdicts';
import { fadeIn } from '@/lib/motion';

export default function CourtScreen() {
  const { daily, hot, featured, pending, ruling, justRuled, refreshing, error, seated, castVote, onRefresh } = useCourtScreen();
  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="px-5 pt-safe-offset-2 pb-safe-offset-22 gap-6"
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
      <View className="flex-row items-end justify-between gap-3">
        <View className="flex-1 gap-1">
          <MonoText className="text-xs tracking-widest text-guilty">THE GROUP CHAT COURT</MonoText>
          <Text className="text-3xl font-bold text-foreground">Today in court</Text>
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

      {featured ? <CaseOfTheDay courtCase={featured} /> : null}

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

      <Section title="Hot cases">
        <Text testID="hot-cases-caption" className="text-sm text-muted">
          Open to every juror. The most-voted cases from the last two days.
        </Text>
        {hot.length > 0 ? (
          <View>
            <Card list>
              {hot.map((h) => (
                <ListRow
                  key={h.id}
                  title={h.title}
                  subtitle={`${h.mine ? 'Yours · ' : ''}${h.total} ${h.total === 1 ? 'vote' : 'votes'} · ${timeLeft(h.closesAt) ?? ''}`}
                  left={<Text className="text-lg">{h.recent >= 5 ? '🔥' : '⚖️'}</Text>}
                  onPress={() => router.push(`/case/${h.id}`)}
                />
              ))}
            </Card>
          </View>
        ) : (
          <View>
            <Card>
              <Text className="text-base text-muted">
                No open public cases right now. File one with “Let strangers vote” on and it’ll show up here.
              </Text>
            </Card>
          </View>
        )}
      </Section>

      <Card>
        <SerifText className="text-xl font-semibold text-foreground">Got a dispute of your own?</SerifText>
        <Text className="text-base leading-6 text-muted">
          File it, send the code to the group chat, and let the jury decide who’s the problem.
        </Text>
        <Button onPress={() => (pressHaptic(), router.push('/file-case'))}>
          File your own case
        </Button>
      </Card>
    </ScrollView>
  );
}
