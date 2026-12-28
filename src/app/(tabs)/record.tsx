import { Button, Input } from 'heroui-native';
import { router } from 'expo-router';
import { RefreshControl, ScrollView, View } from 'react-native';
import { Text } from '@/components/text';

import { Card } from '@/components/card';
import { ListRow } from '@/components/list-row';
import { pressHaptic } from '@/components/pressable';
import { Section } from '@/components/section';
import { MonoText } from '@/features/court/components/mono-text';
import { SerifText } from '@/features/court/components/serif-text';
import { TallyBars } from '@/features/court/components/tally-bars';
import { useRecordScreen } from '@/features/court/hooks/use-record-screen';
import { NICKNAME_MAX, RANKED_VOTES, choiceLabel, juryPersonality } from '@/features/court/utils/verdicts';
import { StatusBarScrim } from '@/components/status-bar-scrim';

export default function RecordScreen() {
  const s = useRecordScreen();
  const r = s.record;
  const persona = r ? juryPersonality(r) : null;

  return (
    <View className="flex-1 bg-background">
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="px-5 pt-safe-offset-2 pb-safe-offset-22 gap-6"
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={s.refreshing} onRefresh={s.onRefresh} />}>
      <View className="gap-1">
        <Text className="text-3xl font-bold text-foreground">Record</Text>
        <Text className="text-sm text-muted">{s.user?.name ? `Juror ${s.user.name}` : s.user?.email}</Text>
      </View>

      {r && persona ? (
        <View className="gap-6">
          <Card>
            <MonoText className="text-xs tracking-widest text-muted">YOUR JURY PERSONALITY</MonoText>
            <SerifText className="text-3xl font-bold text-foreground">{persona.title}</SerifText>
            <Text className="text-base leading-6 text-muted">{persona.blurb}</Text>
          </Card>

          <View className="flex-row gap-3">
            {[
              { label: 'VOTES', value: String(r.votes) },
              { label: 'MATCH', value: r.match === null ? 'TBD' : `${r.match}%` },
              { label: 'FILED', value: String(r.filed) },
            ].map((stat) => (
              <View key={stat.label} className="flex-1">
                <Card>
                  <MonoText className="text-2xl font-bold text-foreground">{stat.value}</MonoText>
                  <MonoText className="text-xs tracking-widest text-muted">{stat.label}</MonoText>
                </Card>
              </View>
            ))}
          </View>

          <Card>
            <MonoText className="text-xs tracking-widest text-muted">YOUR RANK</MonoText>
            <SerifText className="text-2xl font-bold text-foreground">{r.rank ?? 'Not ranked yet'}</SerifText>
            {r.rebel ? (
              <View className="self-start rounded-lg bg-guilty px-2.5 py-1">
                <Text className="text-xs font-semibold text-danger-foreground">Rebel Juror</Text>
              </View>
            ) : null}
            <Text className="text-sm leading-5 text-muted">
              {r.rank
                ? `Your vote matched the majority on ${r.match}% of ${r.counted} closed cases. Hung juries don’t count.`
                : `${r.counted} of ${RANKED_VOTES} counted votes. A vote counts when its case closes without a hung jury.`}
            </Text>
            <Input
              className="leading-none"
              testID="juror-nickname"
              placeholder="Nickname for the leaderboard"
              maxLength={NICKNAME_MAX}
              value={s.nickname ?? r.nickname ?? ''}
              onChangeText={s.setNickname}
            />
            <Text className="text-sm text-muted">Only jurors who pick a nickname are listed. Clear it to leave.</Text>
            {s.nicknameError ? <Text className="text-sm text-danger">{s.nicknameError}</Text> : null}
            {s.nickname !== null && s.nickname !== (r.nickname ?? '') ? (
              <Button onPress={() => (pressHaptic(), s.saveNickname())}>Save nickname</Button>
            ) : null}
          </Card>

          <Card list>
            <ListRow title="Leaderboard" onPress={() => router.push('/ranks')} />
            <ListRow title="Judges" onPress={() => router.push('/judges')} />
            {s.isAdmin ? <ListRow title="Cases to review" onPress={() => router.push('/moderation')} /> : null}
          </Card>

          {r.mostControversial ? (
            <Section title="Your most controversial call">
              <Card list>
                <ListRow
                  title={r.mostControversial.title}
                  subtitle={`Only ${r.mostControversial.share}% of the jury agreed with you`}
                  onPress={() => r.mostControversial && router.push(`/case/${r.mostControversial.id}`)}
                />
              </Card>
            </Section>
          ) : null}

          {r.votes > 0 ? (
            <Section title="How you vote">
              <Card>
                <TallyBars counts={r.split} total={r.votes} myVote={null} names={{ sideA: 'Whoever filed', sideB: 'The other side' }} footer={`${r.votes} ${r.votes === 1 ? 'VOTE' : 'VOTES'} CAST`} />
              </Card>
            </Section>
          ) : null}

          {r.history.length > 0 ? (
            <Section title="Voting history">
              <Card list>
                {r.history.map((h) => (
                  <ListRow
                    key={h.id}
                    title={h.title}
                    subtitle={`You said ${choiceLabel(h.choice, h)} · ${h.share}% agreed`}
                    onPress={() => router.push(`/case/${h.id}`)}
                  />
                ))}
              </Card>
            </Section>
          ) : (
            <Card>
              <Text className="text-base text-muted">Vote on today’s case and your record starts here.</Text>
            </Card>
          )}
        </View>
      ) : null}

      <Section title="Account">
        <Card list>
          <ListRow title="Rules of the court" onPress={() => router.push('/rules')} />
          <ListRow title="Sign out" onPress={s.signOut} />
          <ListRow title="Delete account" onPress={() => s.setDeleting(!s.deleting)} />
        </Card>
      </Section>

      {s.deleting ? (
        <Card>
          <Text className="text-sm text-foreground">Enter your password to delete your account and everything you’ve filed.</Text>
          <Input className="leading-none" secureTextEntry placeholder="Password" value={s.password} onChangeText={s.setPassword} />
          {s.error ? <Text className="text-sm text-danger">{s.error}</Text> : null}
          <Button variant="danger" onPress={() => (pressHaptic(), s.closeAccount())}>
            Delete my account
          </Button>
        </Card>
      ) : null}
    </ScrollView>
    <StatusBarScrim />
    </View>
  );
}
