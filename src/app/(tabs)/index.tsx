import { Ionicons } from '@expo/vector-icons';
import { Button } from 'heroui-native';
import { router } from 'expo-router';
import { useEffect } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, View } from 'react-native';

import { Card } from '@/components/card';
import { ConfirmEmailCard } from '@/features/auth/components/confirm-email-card';
import { ListRow } from '@/components/list-row';
import { Pressable, pressHaptic } from '@/components/pressable';
import { Section } from '@/components/section';
import { StreakStrip } from '@/features/rewards/components/streak-strip';
import { StatusBarScrim } from '@/components/status-bar-scrim';
import { Text } from '@/components/text';
import { useTabPadding } from '@/features/ads/hooks/use-tab-padding';
import { useCourtColors } from '@/features/style/hooks/use-court-colors';
import { BiggestFlips } from '@/features/court/components/biggest-flips';
import { CourtStories } from '@/features/court/components/court-stories';
import { DuelPanels } from '@/features/court/components/duel-panels';
import { HotCases, JuicyCases } from '@/features/court/components/hot-cases';
import { MonthOffer } from '@/features/court/components/month-offer';
import { ScalePrompt } from '@/features/court/components/scale-prompt';
import { SerifText } from '@/features/court/components/serif-text';
import { VoteGrid } from '@/features/court/components/vote-grid';
import { useCourtScreen } from '@/features/court/hooks/use-court-screen';
import { useNow } from '@/features/court/hooks/use-now';
import { useShareCase } from '@/features/court/hooks/use-share-case';
import { useCourtStore } from '@/features/court/store/court-store';
import { freeJudge, useExtrasStore } from '@/features/court/store/extras-store';
import type { News } from '@/features/court/types/court';
import { closesIn } from '@/features/court/utils/deadline';
import { CATEGORIES, judgeName, share } from '@/features/court/utils/verdicts';

const NEWS: Record<News, string> = {
  answered: 'The other side answered. Voting is open.',
  declined: 'The other side declined your summons.',
  private: 'The other side asked to keep this private.',
  expired: 'Your summons ran out of time.',
  ruled: 'The jury has spoken. Open it for the judge’s sentence.',
  made_up: 'Hidden from the public. Tap to see why.',
  needs_info: 'Jurors need more info. Tap to add details.',
  tell_us: 'Tell your jury what happened next.',
};

const CHIPS = [{ label: 'Hot cases', category: null }, ...CATEGORIES.map((c) => ({ label: c, category: c }))];

export default function CourtScreen() {
  const padding = useTabPadding();
  const Court = useCourtColors();
  const { daily, news, voting, refreshing, error, castVote, pickScale, onRefresh } = useCourtScreen();
  const now = useNow();
  const theme = useExtrasStore((s) => s.theme);
  const week = useExtrasStore((s) => s.weekJudge);
  const loadWeekJudge = useExtrasStore((s) => s.loadWeekJudge);
  const owned = useCourtStore((s) => s.ownedJudges);
  const free = freeJudge(week, now);
  const { send: shareCase } = useShareCase(daily);

  useEffect(() => {
    loadWeekJudge().catch(() => {});
  }, [loadWeekJudge]);

  const canVote = daily ? !daily.myVote && !daily.closed && daily.role === 'juror' : false;
  // Two-sided cases are voted on in the case itself, so the second side can wait for the first vote.
  const flipping = canVote && daily?.flip === true;
  const tallied = daily?.counts && daily.total !== null ? { counts: daily.counts, total: daily.total } : null;

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        className="flex-1 bg-background"
        contentContainerClassName={padding}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Court.gold} />}>
        <View className="flex-row items-center justify-between gap-3">
          <SerifText className="flex-1 text-4xl text-gold" accessibilityRole="header">
            MOUNTAIN V. MOLEHILL
          </SerifText>
          <Pressable testID="open-docket" accessibilityRole="button" accessibilityLabel="Your cases and news" onPress={() => router.push('/docket')}>
            <View className="size-11 items-center justify-center rounded-full border border-border bg-surface">
              <Ionicons name="notifications-outline" size={20} color={Court.gold} />
              {news.length ? <View className="absolute right-2.5 top-2.5 size-2 rounded-full bg-gold" /> : null}
            </View>
          </Pressable>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-5" contentContainerClassName="gap-2 px-5">
          {CHIPS.map((chip) => (
            <Pressable
              key={chip.label}
              accessibilityRole="button"
              onPress={() => router.push(chip.category ? { pathname: '/discover', params: { category: chip.category } } : '/discover')}>
              <View className={chip.category ? 'rounded-full border border-border bg-surface px-4 py-2' : 'flex-row items-center gap-1 rounded-full bg-gold px-4 py-2'}>
                {chip.category ? null : <Ionicons name="flame" size={14} color={Court.onGold} />}
                <Text className={chip.category ? 'text-sm font-semibold text-foreground' : 'text-sm font-bold text-gold-ink'}>{chip.label}</Text>
              </View>
            </Pressable>
          ))}
        </ScrollView>

        <ConfirmEmailCard />

        <StreakStrip />

        {news.length ? (
          <Section title="News from the court">
            <Card list>
              {news.map((d) => (
                <ListRow key={d.id} title={d.title} subtitle={d.news ? NEWS[d.news] : undefined} onPress={() => router.push(`/case/${d.id}`)} />
              ))}
            </Card>
          </Section>
        ) : null}

        <MonthOffer />

        {daily ? (
          <Card tone="gold">
            <View className="flex-row items-center justify-between gap-2">
              <View className="flex-row items-center gap-2">
                <View className="rounded-full bg-gold px-3 py-1">
                  <Text className="text-xs font-bold uppercase text-gold-ink">Case of the day</Text>
                </View>
                <Text className="text-xs font-semibold uppercase text-muted">{daily.category}</Text>
              </View>
              {daily.closesAt ? <Text className="text-xs font-semibold text-gold">{closesIn(daily.closesAt, now)}</Text> : null}
            </View>
            {theme ? (
              <Pressable testID="open-calendar" accessibilityRole="button" accessibilityLabel={`Today’s theme: ${theme.name}. See the court calendar`} onPress={() => router.push('/calendar')}>
                <View className="flex-row items-center gap-1.5">
                  <Ionicons name="calendar-outline" size={14} color={Court.gold} />
                  <Text className="text-sm font-semibold text-foreground">{`Today’s theme: ${theme.name}`}</Text>
                  <Ionicons name="chevron-forward" size={12} color={Court.muted} />
                </View>
              </Pressable>
            ) : null}
            <SerifText className="text-3xl leading-8 text-foreground">{daily.title}</SerifText>
            <DuelPanels
              sideA={daily.sideA}
              sideB={daily.sideB}
              quoteA={daily.story}
              quoteB={daily.defense}
              covered={flipping ? (daily.firstSide === 'a' ? 'b' : 'a') : null}
              pctA={tallied ? share(tallied.counts, tallied.total, 'side_a') : null}
              pctB={tallied ? share(tallied.counts, tallied.total, 'side_b') : null}
            />
            {flipping ? (
              <Button testID="daily-flip" size="lg" onPress={() => (pressHaptic(), router.push(`/case/${daily.id}`))}>
                Hear one side and vote
              </Button>
            ) : null}
            {canVote && !flipping ? <VoteGrid key={daily.id} names={daily} onVote={castVote} busy={voting} /> : null}
            {daily.needsScale ? <ScalePrompt bare busy={voting} onPick={pickScale} /> : null}
            {tallied ? (
              <Text className="text-sm text-muted">
                {`Both guilty ${share(tallied.counts, tallied.total, 'both')}% · Misunderstanding ${share(tallied.counts, tallied.total, 'no_one')}%`}
              </Text>
            ) : null}
            <View className="flex-row items-center justify-between gap-3 border-t border-border pt-3">
              <Text className="flex-1 text-sm font-semibold text-muted" numberOfLines={1}>
                {daily.total === null ? (daily.needsScale ? 'One more call to see the count' : 'Vote to see the count') : `${daily.total} ${daily.total === 1 ? 'vote' : 'votes'}`}
              </Text>
              <View className="flex-row items-center gap-2">
                {shareCase ? (
                  <Pressable testID="daily-share" accessibilityRole="button" accessibilityLabel="Share this case" onPress={shareCase}>
                    <View className="size-9 items-center justify-center rounded-full bg-surface-secondary">
                      <Ionicons name="share-outline" size={18} color={Court.gold} />
                    </View>
                  </Pressable>
                ) : null}
                <Button size="sm" variant="secondary" testID="daily-next" onPress={() => (pressHaptic(), router.push(`/case/${daily.id}`))}>
                  Open case
                </Button>
              </View>
            </View>
          </Card>
        ) : (
          <Card>
            {error ? null : <ActivityIndicator color={Court.gold} />}
            <Text className="text-base text-muted">{error ?? 'Fetching today’s docket…'}</Text>
          </Card>
        )}

        {daily && error ? <Text className="text-sm text-danger">{error}</Text> : null}

        <JuicyCases excludeID={daily?.id ?? null} />

        <CourtStories />

        <BiggestFlips />

        <HotCases excludeID={daily?.id ?? null} />

        <Card>
          <SerifText className="text-2xl text-foreground">GOT A DISPUTE OF YOUR OWN?</SerifText>
          <Text className="text-base leading-6 text-muted">
            Keep it to the group chat or open it to strangers, set a deadline, and let the jury decide who’s the problem.
          </Text>
          {free && !owned.includes(free) ? (
            <Text testID="home-week-judge" className="text-sm font-semibold leading-5 text-gold">{`${judgeName(free)} is the Judge of the Week, free for every case you file.`}</Text>
          ) : null}
          <Button testID="file-case-top" onPress={() => (pressHaptic(), router.push('/file-case'))}>
            File your own case
          </Button>
        </Card>
      </ScrollView>
      <StatusBarScrim />
    </View>
  );
}
