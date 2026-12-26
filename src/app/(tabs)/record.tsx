import { Button, Input } from 'heroui-native';
import { router } from 'expo-router';
import { RefreshControl, ScrollView, Text, View } from 'react-native';

import { Card } from '@/components/card';
import { ListRow } from '@/components/list-row';
import { pressHaptic } from '@/components/pressable';
import { Section } from '@/components/section';
import { MonoText } from '@/features/court/components/mono-text';
import { SerifText } from '@/features/court/components/serif-text';
import { TallyBars } from '@/features/court/components/tally-bars';
import { useRecordScreen } from '@/features/court/hooks/use-record-screen';
import { choiceLabel, juryPersonality } from '@/features/court/utils/verdicts';

export default function RecordScreen() {
  const s = useRecordScreen();
  const r = s.record;
  const persona = r ? juryPersonality(r) : null;

  return (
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
              { label: 'WITH MAJORITY', value: r.majorityRate === null ? 'TBD' : `${r.majorityRate}%` },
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
                <TallyBars counts={r.split} total={r.votes} myVote={null} />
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
                    subtitle={`You said ${choiceLabel(h.choice)} · ${h.share}% agreed`}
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
  );
}
