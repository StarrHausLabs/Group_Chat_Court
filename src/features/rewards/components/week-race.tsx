import { Ionicons } from '@expo/vector-icons';
import { View } from 'react-native';

import { Card } from '@/components/card';
import { Text } from '@/components/text';
import { InitialDisc } from '@/features/court/components/initial-disc';
import { JurorAvatar } from '@/features/court/components/juror-avatar';
import { SerifText } from '@/features/court/components/serif-text';
import { asAvatar } from '@/features/court/utils/avatar';
import { SCORE_RULES } from '@/features/court/utils/verdicts';
import { duration } from '@/features/court/utils/deadline';
import type { Week, WeekJuror } from '@/features/rewards/types/rewards';
import { useCourtColors } from '@/features/style/hooks/use-court-colors';
import { cn } from '@/lib/cn';

function Row({ j }: { j: WeekJuror }) {
  const Court = useCourtColors();
  const face = asAvatar(j.avatar);
  const prize = j.place <= 3;
  return (
    <View className="flex-row items-center gap-3 py-3">
      <View className="w-7 items-center">
        {prize ? <Ionicons name="trophy" size={18} color={j.place === 1 ? Court.gold : Court.muted} /> : <Text className="text-sm font-bold text-muted">{j.place}</Text>}
      </View>
      {face ? <JurorAvatar parts={face} size={36} /> : <InitialDisc name={j.nickname} tone="violet" size="sm" />}
      <View className="flex-1">
        <Text className={cn('text-base font-semibold', j.isMe ? 'text-gold' : 'text-foreground')} numberOfLines={1}>
          {j.isMe ? `${j.nickname} (you)` : j.nickname}
        </Text>
        <Text className="text-xs text-muted">{`${j.votes} ${j.votes === 1 ? 'vote' : 'votes'} · ${j.explanations} explained · ${j.days} ${j.days === 1 ? 'day' : 'days'}`}</Text>
      </View>
      <SerifText className="text-2xl text-gold">{j.score}</SerifText>
    </View>
  );
}

/** This week's race: the prize, your place, how to climb, and last week's winners. */
export function WeekRace({ week, now }: { week: Week; now: number }) {
  const me = week.me;
  const below = me && me.place > week.jurors.length ? me : null;
  const need = me ? Math.max(week.minVotes - me.votes, 0) : week.minVotes;
  const hint = !me
    ? 'You’re not on the board yet. Vote on public cases to get on it.'
    : need
      ? `${need} more ${need === 1 ? 'vote' : 'votes'} and you can win the week.`
      : me.place === 1
        ? 'You’re in first. Don’t get comfortable.'
        : `${me.behind} ${me.behind === 1 ? 'point' : 'points'} to pass ${week.jurors[me.place - 2]?.nickname ?? 'the next juror'}.`;
  return (
    <View className="gap-6">
      <Card tone="violet">
        <View className="flex-row items-start justify-between gap-3">
          <View className="flex-1 gap-1">
            <Text className="text-xs font-semibold uppercase text-violet">{`Ends in ${duration(week.endsAt, now)}`}</Text>
            <SerifText className="text-3xl text-foreground">{me ? `You’re #${me.place} this week` : 'Get in the race'}</SerifText>
          </View>
          {me ? (
            <View className="items-end">
              <SerifText className="text-4xl text-gold">{me.score}</SerifText>
              <Text className="text-xs text-muted">Jury Score</Text>
            </View>
          ) : null}
        </View>
        <Text testID="week-hint" className="text-base font-semibold text-foreground">
          {hint}
        </Text>
        <Text className="text-sm leading-5 text-foreground">The top 3 win a 7-day Court Pass: every judge, theme and card style, free for a week.</Text>
        <Text className="text-xs leading-4 text-muted">{`${SCORE_RULES} Up to 10 votes and 3 explanations a day earn points. Private cases don’t count.`}</Text>
      </Card>

      {week.jurors.length ? (
        <Card list>
          {week.jurors.map((j) => (
            <Row key={j.nickname} j={j} />
          ))}
          {below ? <Row j={below} /> : null}
        </Card>
      ) : (
        <Card>
          <Text className="text-base text-muted">No one has points yet this week. First place is wide open.</Text>
        </Card>
      )}

      {week.lastWinners.length ? (
        <Card>
          <Text className="text-xs font-semibold uppercase tracking-wide text-muted">Last week’s winners</Text>
          <Text className="text-base font-semibold text-foreground">{week.lastWinners.map((w) => `${w.place}. ${w.isMe ? 'You' : w.nickname}`).join('   ')}</Text>
        </Card>
      ) : null}
    </View>
  );
}
