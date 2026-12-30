import { useEffect, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, View } from 'react-native';

import { Card } from '@/components/card';
import { Segmented } from '@/components/segmented';
import { useNow } from '@/features/court/hooks/use-now';
import { CourtPassCard } from '@/features/rewards/components/court-pass-card';
import { WeekRace } from '@/features/rewards/components/week-race';
import { useRewardsStore } from '@/features/rewards/store/rewards-store';
import { StatusBarScrim } from '@/components/status-bar-scrim';
import { Text } from '@/components/text';
import { useTabPadding } from '@/features/ads/hooks/use-tab-padding';
import { useCourtColors } from '@/features/style/hooks/use-court-colors';
import { JurorAvatar } from '@/features/court/components/juror-avatar';
import { asAvatar } from '@/features/court/utils/avatar';
import { InitialDisc } from '@/features/court/components/initial-disc';
import { SerifText } from '@/features/court/components/serif-text';
import { useCourtStore } from '@/features/court/store/court-store';
import type { RankedJuror } from '@/features/court/types/court';
import { SCORE_RULES, rankProgress } from '@/features/court/utils/verdicts';
import { apiGet } from '@/lib/api';
import { cn } from '@/lib/cn';

const TABS = ['week', 'all'] as const;

function Face({ juror }: { juror: RankedJuror }) {
  const parts = asAvatar(juror.avatar);
  return parts ? <JurorAvatar parts={parts} size={36} /> : <InitialDisc name={juror.nickname} tone="violet" size="sm" />;
}

function Podium({ jurors }: { jurors: RankedJuror[] }) {
  const Court = useCourtColors();
  // Second, first, third, left to right.
  const order = [{ place: 1 }, { place: 0 }, { place: 2 }];
  return (
    <View className="flex-row items-start justify-center gap-3">
      {order.map((spot) => {
        const j = jurors[spot.place];
        if (!j) return <View key={spot.place} className="flex-1" />;
        const first = spot.place === 0;
        const face = asAvatar(j.avatar);
        return (
          <View key={spot.place} className={cn('flex-1 items-center gap-2', first ? 'pt-0' : spot.place === 1 ? 'pt-6' : 'pt-10')}>
            <View
              className={cn('items-center justify-center rounded-full border-4 bg-surface', first ? 'size-24 border-gold' : spot.place === 1 ? 'size-18 border-foreground' : 'size-18 border-bronze')}
              style={first ? { boxShadow: Court.goldGlow } : undefined}>
              {face ? (
                <JurorAvatar parts={face} size={first ? 88 : 64} />
              ) : (
                <Text className={cn('font-display', first ? 'text-5xl text-gold' : spot.place === 1 ? 'text-3xl text-foreground' : 'text-3xl text-bronze')}>
                  {j.nickname.charAt(0).toUpperCase()}
                </Text>
              )}
            </View>
            <Text className="text-sm font-bold text-foreground" numberOfLines={1}>
              {j.isMe ? 'You' : j.nickname}
            </Text>
            <Text className={cn('font-display text-2xl', first ? 'text-gold' : spot.place === 1 ? 'text-foreground' : 'text-bronze')}>{j.score}</Text>
            <Text className="text-xs text-muted">{`#${spot.place + 1} · ${j.rank}`}</Text>
          </View>
        );
      })}
    </View>
  );
}

export default function RanksScreen() {
  const padding = useTabPadding();
  const Court = useCourtColors();
  const now = useNow();
  const week = useRewardsStore((s) => s.week);
  const [tab, setTab] = useState<(typeof TABS)[number]>('week');
  const [jurors, setJurors] = useState<RankedJuror[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const record = useCourtStore((s) => s.record);
  const loadRecord = useCourtStore((s) => s.loadRecord);
  const myAvatar = useCourtStore((s) => s.avatar);

  const load = () =>
    Promise.all([
      apiGet<{ jurors: RankedJuror[] }>('/jurors/leaderboard')
        .then((r) => (setJurors(r.jurors), setError(null)))
        .catch((e: unknown) => setError(e instanceof Error ? e.message : 'The rankings couldn’t load.')),
      loadRecord().catch(() => {}),
      useRewardsStore.getState().loadWeek().catch(() => {}),
    ]);

  useEffect(() => {
    load();
  }, []);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const mine = record ? rankProgress(record) : null;
  const rest = jurors?.slice(3) ?? [];

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        className="flex-1 bg-background"
        contentContainerClassName={padding}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={Court.gold} />}>
        <View className="gap-1">
          <SerifText className="text-4xl text-foreground" accessibilityRole="header">
            TOP JURORS
          </SerifText>
          <Text className="text-sm leading-5 text-muted">
            {tab === 'week' ? 'A new race every Monday. Everyone starts from zero.' : 'All-time Jury Scores. Think for yourself: matching the majority earns nothing.'}
          </Text>
        </View>

        <Segmented values={TABS} labels={['This week', 'All time']} value={tab} onChange={setTab} />

        {tab === 'week' ? week ? <WeekRace week={week} now={now} /> : <ActivityIndicator color={Court.gold} /> : null}
        {tab === 'week' ? <CourtPassCard /> : null}

        {tab === 'all' && record && mine ? (
          <Card tone="violet">
            <View className="flex-row items-center gap-3">
              {myAvatar ? <JurorAvatar parts={myAvatar} size={48} /> : <InitialDisc name={record.nickname ?? 'You'} tone="violet" size="md" />}
              <View className="flex-1 gap-0.5">
                <Text className="text-xs font-semibold uppercase text-violet">Your rank</Text>
                <SerifText className="text-2xl text-foreground">{record.rank.toUpperCase()}</SerifText>
              </View>
              <View className="items-end">
                <SerifText className="text-4xl text-gold">{record.score}</SerifText>
                <Text className="text-xs text-muted">Jury Score</Text>
              </View>
            </View>
            <View className="h-2 overflow-hidden rounded-full bg-background">
              <View className="h-2 rounded-full bg-gold" style={{ width: `${Math.round(mine.progress * 100)}%` }} />
            </View>
            <Text className="text-sm text-foreground">{mine.hint}</Text>
            <Text className="text-xs leading-4 text-muted">{SCORE_RULES}</Text>
          </Card>
        ) : null}

        {tab === 'week' ? null : jurors?.length ? (
          <View className="gap-6">
            <Podium jurors={jurors} />
            {rest.length ? (
              <Card list>
                {rest.map((j, i) => (
                  <View key={`${i}-${j.nickname}`} className="flex-row items-center gap-3 py-3">
                    <Text className="w-6 text-sm font-bold text-muted">{i + 4}</Text>
                    <Face juror={j} />
                    <View className="flex-1">
                      <Text className="text-base font-semibold text-foreground" numberOfLines={1}>
                        {j.isMe ? `${j.nickname} (you)` : j.nickname}
                      </Text>
                      <Text className="text-xs text-muted">{`${j.rank} · ${j.votes} ${j.votes === 1 ? 'vote' : 'votes'} · ${j.days} ${j.days === 1 ? 'day' : 'days'}`}</Text>
                    </View>
                    <SerifText className="text-2xl text-gold">{j.score}</SerifText>
                  </View>
                ))}
              </Card>
            ) : null}
          </View>
        ) : (
          <Card>
            {!jurors && !error ? <ActivityIndicator color={Court.gold} /> : null}
            <Text className="text-base text-muted">{error ?? (jurors ? 'No one is ranked yet. The bench is open.' : 'Counting the votes…')}</Text>
          </Card>
        )}
      </ScrollView>
      <StatusBarScrim />
    </View>
  );
}
