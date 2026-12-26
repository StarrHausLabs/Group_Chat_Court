import { Ionicons } from '@expo/vector-icons';
import { Button, Chip, TextArea, useThemeColor } from 'heroui-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, RefreshControl, Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { Card } from '@/components/card';
import { Pressable, pressHaptic } from '@/components/pressable';
import { Section } from '@/components/section';
import { MonoText } from '@/features/court/components/mono-text';
import { SerifText } from '@/features/court/components/serif-text';
import { TallyBars } from '@/features/court/components/tally-bars';
import { VerdictCard } from '@/features/court/components/verdict-card';
import { VoteGrid } from '@/features/court/components/vote-grid';
import { useCaseScreen } from '@/features/court/hooks/use-case-screen';
import type { Choice } from '@/features/court/types/court';
import { closesIn, closingTime } from '@/features/court/utils/deadline';
import { caseNumber } from '@/features/court/utils/verdicts';

export default function CaseScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const s = useCaseScreen(id);
  const ink = useThemeColor('foreground');
  const c = s.courtCase;
  const isParty = c ? c.role !== 'juror' : false;
  const canDefend = c ? !c.isDaily && !c.defense && c.role !== 'plaintiff' && c.invited && !s.closed : false;

  return (
    <KeyboardAwareScrollView
      className="flex-1 bg-background"
      contentContainerClassName="px-5 pt-safe-offset-2 pb-safe-offset-4 gap-6"
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={s.refreshing} onRefresh={s.onRefresh} />}>
      <View className="flex-row items-center justify-between">
        <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => router.back()}>
          <View className="flex-row items-center gap-1 py-2">
            <Ionicons name="chevron-back" size={22} color={ink} />
            <Text className="text-base text-foreground">Back</Text>
          </View>
        </Pressable>
        {c?.code ? <MonoText className="text-xs tracking-widest text-muted">CODE {c.code}</MonoText> : null}
      </View>

      {c ? (
        <View className="gap-6">
          <View className="gap-3">
            <View className="flex-row items-center gap-2">
              <MonoText className="text-xs tracking-widest text-muted">{caseNumber(c.id)}</MonoText>
              <Chip size="sm" variant="secondary">
                {c.category}
              </Chip>
              {c.isPublic ? (
                <Chip size="sm" variant="secondary">
                  Public
                </Chip>
              ) : null}
            </View>
            <SerifText className="text-3xl font-semibold leading-10 text-foreground">{c.title}</SerifText>
            {c.closesAt ? (
              <View className="gap-1">
                <MonoText className="text-sm font-bold text-guilty">{closesIn(c.closesAt, s.now)}</MonoText>
                <Text className="text-sm text-muted">
                  {s.closed ? 'Closed' : 'Voting ends'} {closingTime(c.closesAt)}
                </Text>
              </View>
            ) : null}
          </View>

          <Section title={`Plaintiff · ${c.plaintiff}`}>
            <Card>
              <Text className="text-base leading-6 text-foreground">{c.story}</Text>
            </Card>
          </Section>

          {c.isDaily ? null : (
            <Section title={`Defendant · ${c.defendantName}`}>
              {c.defense ? (
                <Card>
                  <Text className="text-base leading-6 text-foreground">{c.defense}</Text>
                </Card>
              ) : (
                <Card>
                  <SerifText className="text-lg italic text-muted">Awaiting the defense.</SerifText>
                  {canDefend ? (
                    <View className="gap-3">
                      <Text className="text-sm text-foreground">
                        Are you {c.defendantName}? Tell your side. The judge weighs both statements equally.
                      </Text>
                      <TextArea placeholder="Here’s what actually happened…" value={s.defense} onChangeText={s.setDefense} />
                      <Button onPress={() => (pressHaptic(), s.sendDefense())} isDisabled={s.busy === 'defense'}>
                        Submit my defense
                      </Button>
                    </View>
                  ) : (
                    <Text className="text-sm text-muted">
                      {c.role === 'plaintiff' && !s.closed
                        ? `Send the case code to ${c.defendantName} so they can tell their side.`
                        : 'They haven’t told their side.'}
                    </Text>
                  )}
                </Card>
              )}
            </Section>
          )}

          {c.evidence.length > 0 ? (
            <Section title="Evidence on appeal">
              <Card list>
                {c.evidence.map((e, i) => (
                  <View key={e.at} className="gap-1 py-3">
                    <MonoText className="text-xs tracking-widest text-muted">
                      EXHIBIT {String.fromCharCode(65 + i)} · {e.by.toUpperCase()}
                    </MonoText>
                    <Text className="text-base text-foreground">{e.text}</Text>
                  </View>
                ))}
              </Card>
            </Section>
          ) : null}

          <Section title="The jury box">
            {!c.myVote && c.role === 'juror' && !s.closed ? (
              <VoteGrid onVote={(v: Choice) => s.castVote(v)} pending={(['guilty', 'not_guilty', 'both', 'evidence'] as Choice[]).find((v) => v === s.busy) ?? null} />
            ) : (
              <Card>
                <TallyBars counts={c.counts} total={c.total} myVote={c.myVote} />
              </Card>
            )}
          </Section>

          {c.verdict ? (
            <View className="gap-4">
              <VerdictCard verdict={c.verdict} counts={c.counts} total={c.total} animate={s.justRuled} />
              <Button testID="share-verdict" onPress={() => (pressHaptic(), s.shareVerdict())}>
                Share the verdict
              </Button>
              {isParty && c.appealsLeft > 0 ? (
                <Card>
                  <SerifText className="text-lg font-semibold text-foreground">Appeal with new evidence</SerifText>
                  <Text className="text-sm text-muted">
                    {c.appealsLeft} {c.appealsLeft === 1 ? 'appeal' : 'appeals'} left. The judge rules again on everything.
                  </Text>
                  <TextArea placeholder="The screenshot that changes everything…" value={s.evidence} onChangeText={s.setEvidence} />
                  <Button variant="secondary" onPress={() => (pressHaptic(), s.sendAppeal())} isDisabled={s.busy === 'appeal'}>
                    {s.busy === 'appeal' ? 'The judge is reconsidering…' : 'File the appeal'}
                  </Button>
                </Card>
              ) : null}
            </View>
          ) : (
            <Card>
              <SerifText className="text-lg font-semibold text-foreground">The bench is waiting</SerifText>
              <Text className="text-sm leading-5 text-muted">
                {s.closed
                  ? 'Voting has closed and the final verdict is due.'
                  : c.closesAt
                  ? 'The judge rules when voting closes. Come back for the final verdict.'
                  : isParty
                  ? 'Call the verdict whenever you’re ready. More jurors and the other side’s statement make for a fairer ruling.'
                  : 'The judge rules once the plaintiff or defendant calls the verdict.'}
              </Text>
              {s.closed || (!c.closesAt && (isParty || c.isDaily)) ? (
                <Button testID="call-verdict" onPress={() => (pressHaptic(), s.rule())} isDisabled={s.busy === 'verdict'}>
                  {s.busy === 'verdict' ? 'The judge is deliberating…' : 'Call the verdict'}
                </Button>
              ) : null}
            </Card>
          )}

          {s.error ? <Text className="text-sm text-danger">{s.error}</Text> : null}

          {c.isDaily || !c.code || s.closed ? null : (
            <Card>
              <Text className="text-sm font-semibold uppercase tracking-wide text-muted">Seat more jurors</Text>
              <MonoText className="text-3xl font-bold tracking-widest text-foreground">{c.code}</MonoText>
              <Text className="text-sm text-muted">Friends enter this code on their Docket, or tap your invite link.</Text>
              <Button variant="secondary" onPress={() => (pressHaptic(), s.invite())}>
                Invite jurors
              </Button>
            </Card>
          )}

          {c.role === 'plaintiff' && c.isPublic ? (
            <Button variant="ghost" onPress={() => (pressHaptic(), s.takePrivate())} isDisabled={s.busy === 'private'}>
              Make this case private
            </Button>
          ) : null}

          <Text className="text-center text-xs text-muted">AI verdicts are entertainment, not legal advice.</Text>

          {c.role === 'plaintiff' ? null : (
            <Button variant="ghost" onPress={() => (pressHaptic(), s.reportCase())}>
              Report this case
            </Button>
          )}
        </View>
      ) : (
        <Card>
          {s.error ? null : <ActivityIndicator />}
          <Text className="text-base text-muted">{s.error ?? 'Unsealing the case file…'}</Text>
        </Card>
      )}
    </KeyboardAwareScrollView>
  );
}
