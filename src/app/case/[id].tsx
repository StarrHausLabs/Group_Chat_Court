import { Button, Chip, TextArea } from 'heroui-native';
import { useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, RefreshControl, View } from 'react-native';
import { Text } from '@/components/text';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { Card } from '@/components/card';
import { Court } from '@/constants/theme';
import { InitialDisc } from '@/features/court/components/initial-disc';
import { ListRow } from '@/components/list-row';
import { pressHaptic } from '@/components/pressable';
import { Section } from '@/components/section';
import { BackLink } from '@/features/court/components/back-link';
import { MonoText } from '@/features/court/components/mono-text';
import { SentenceReview } from '@/features/court/components/sentence-review';
import { SerifText } from '@/features/court/components/serif-text';
import { ShareCard } from '@/features/court/components/share-card';
import { SidesBadge } from '@/features/court/components/sides-badge';
import { SummonsCard } from '@/features/court/components/summons-card';
import { TallyBars } from '@/features/court/components/tally-bars';
import { VerdictCard } from '@/features/court/components/verdict-card';
import { VoteGrid } from '@/features/court/components/vote-grid';
import { useCaseScreen } from '@/features/court/hooks/use-case-screen';
import { useShareCase } from '@/features/court/hooks/use-share-case';
import { closesIn, closingTime, duration } from '@/features/court/utils/deadline';
import { DISCLAIMER, REBUTTAL_MAX, caseNumber } from '@/features/court/utils/verdicts';

export default function CaseScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const s = useCaseScreen(id);
  const c = s.courtCase;
  const sharing = useShareCase(c);
  const isParty = c ? c.role !== 'juror' : false;
  const waiting = c?.sides === 'waiting';

  return (
    <KeyboardAwareScrollView
      className="flex-1 bg-background"
      contentContainerClassName="px-5 pt-safe-offset-2 pb-safe-offset-4 gap-6"
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={s.refreshing} onRefresh={s.onRefresh} tintColor={Court.gold} />}>
      <View className="flex-row items-center justify-between">
        <BackLink />
        {c?.code ? <MonoText className="text-xs tracking-widest text-muted">CODE {c.code}</MonoText> : null}
      </View>

      {c ? (
        <View className="gap-6">
          <View className="gap-3">
            <SidesBadge sides={c.sides} />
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
            <SerifText className="text-4xl leading-10 text-foreground">{c.title}</SerifText>
            {c.closesAt ? (
              <View className="gap-1">
                <MonoText className="text-sm font-bold text-gold">{closesIn(c.closesAt, s.now)}</MonoText>
                <Text className="text-sm text-muted">
                  {s.closed ? 'Closed' : 'Voting ends'} {closingTime(c.closesAt)}
                </Text>
              </View>
            ) : null}
          </View>

          {c.ruling && !waiting ? <VerdictCard courtCase={c} ruling={c.ruling} animate={s.justRuled} /> : null}

          {c.underReview ? (
            <Card>
              <Text className="text-base text-foreground">This case is hidden from everyone else while the court reviews it.</Text>
            </Card>
          ) : null}

          {waiting ? (
            <SummonsCard
              courtCase={c}
              now={s.now}
              busy={s.busy !== null}
              copied={s.summonsCopied}
              onSend={s.sendSummons}
              onCopy={s.copySummons}
              onContinue={s.goOn}
              onCancel={s.removeCase}
            />
          ) : (
            <View className="gap-6">
              <Section title={`${c.sideA}’s side`}>
                <Card>
                  <SideHead name={c.sideA} side="a" />
                  <Text className="text-base leading-6 text-foreground">{c.story}</Text>
                  {c.rebuttalA ? <Rebuttal text={c.rebuttalA} /> : null}
                </Card>
              </Section>

              <Section title={`${c.sideB}’s side`}>
                <Card>
                  <SideHead name={c.sideB} side="b" />
                  {c.defense ? (
                    <Text className="text-base leading-6 text-foreground">{c.defense}</Text>
                  ) : (
                    <Text className="text-base text-muted">They haven’t told their side.</Text>
                  )}
                  {c.rebuttalB ? <Rebuttal text={c.rebuttalB} /> : null}
                  {c.canAnswer && !s.closed ? (
                    <View className="gap-3">
                      <Text className="text-sm text-foreground">
                        Are you {c.sideB}? Tell your side before you vote. Leave out full names, phone numbers, addresses and workplaces.
                      </Text>
                      <TextArea placeholder="Here’s what actually happened…" value={s.draft} onChangeText={s.setDraft} />
                      <Button variant="secondary" onPress={() => (pressHaptic(), s.sendDefense())} isDisabled={s.busy === 'defense'}>
                        Submit my side
                      </Button>
                    </View>
                  ) : null}
                </Card>
              </Section>

              {c.canRebut && c.rebuttalEndsAt ? (
                <Section title="Your one rebuttal">
                  <Card>
                    <TextArea
                      testID="rebuttal"
                      placeholder="Answer their story…"
                      value={s.draft}
                      onChangeText={s.setDraft}
                      maxLength={REBUTTAL_MAX}
                    />
                    <Text className="text-sm text-muted">
                      {REBUTTAL_MAX - s.draft.length} characters left · {duration(c.rebuttalEndsAt, s.now)} to send it
                    </Text>
                    <Button variant="secondary" onPress={() => (pressHaptic(), s.sendRebuttal())} isDisabled={s.busy === 'rebuttal'}>
                      Send my rebuttal
                    </Button>
                  </Card>
                </Section>
              ) : null}

              {c.evidence.length > 0 ? (
                <Section title="Evidence">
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

              {c.judgeDue || (s.closed && !c.ruling) ? (
                <Card>
                  <SerifText className="text-lg font-semibold text-foreground">
                    {s.busy === 'verdict' ? 'The judge is writing the sentence…' : 'The sentence is due'}
                  </SerifText>
                  {s.busy === 'verdict' ? (
                    <ActivityIndicator />
                  ) : (
                    <Button testID="call-verdict" onPress={() => (pressHaptic(), s.rule())}>
                      Bring in the judge
                    </Button>
                  )}
                </Card>
              ) : null}

              {s.seated ? (
                <Card>
                  <MonoText className="text-xs tracking-widest text-innocent">SEATED ON THE JURY</MonoText>
                  <Text className="text-base text-foreground">You voted with the majority. Welcome to the bench.</Text>
                </Card>
              ) : null}

              {c.review ? <SentenceReview review={c.review} now={s.now} busy={s.busy === 'review'} onReview={s.review} /> : null}

              <Section title="The jury box">
                {!c.myVote && !isParty && !s.closed ? (
                  <VoteGrid names={c} onVote={s.castVote} busy={s.busy === 'vote'} />
                ) : c.counts && c.total !== null ? (
                  <Card>
                    <TallyBars counts={c.counts} total={c.total} myVote={c.myVote} names={c} />
                    {s.closed ? null : <Text className="text-sm text-muted">Your vote is final. The jury’s decision comes when voting closes.</Text>}
                  </Card>
                ) : (
                  <Card>
                    <Text className="text-base text-foreground">The votes are sealed.</Text>
                    <Text className="text-sm leading-5 text-muted">The two sides can’t vote, or see the count, until voting closes.</Text>
                  </Card>
                )}
              </Section>

              {isParty && !c.closesAt && !s.closed ? (
                <Card>
                  <SerifText className="text-lg font-semibold text-foreground">Ready for a verdict?</SerifText>
                  <Text className="text-sm leading-5 text-muted">This case has no deadline. Close the voting once at least 3 jurors have had their say.</Text>
                  <Button testID="close-voting" onPress={() => (pressHaptic(), s.closeVoting())} isDisabled={s.busy === 'verdict'}>
                    Close the voting
                  </Button>
                </Card>
              ) : null}

              {sharing.share ? (
                <View className="gap-3">
                  <Button testID="share-case" onPress={() => (pressHaptic(), sharing.share?.())} isDisabled={sharing.sharing}>
                    {c.ruling ? 'Send it to the group chat' : 'Share this case'}
                  </Button>
                  <View className="flex-row gap-3">
                    <View className="flex-1">
                      <Button testID="copy-link" variant="secondary" onPress={() => (pressHaptic(), sharing.copyLink?.())}>
                        {sharing.copied ? 'Link copied' : 'Copy link'}
                      </Button>
                    </View>
                    {sharing.canShareImage ? (
                      <View className="flex-1">
                        <Button variant="secondary" onPress={() => (pressHaptic(), sharing.shareImage?.())} isDisabled={sharing.sharing}>
                          Share the card
                        </Button>
                      </View>
                    ) : null}
                  </View>
                  {sharing.error ? <Text className="text-sm text-danger">{sharing.error}</Text> : null}
                </View>
              ) : null}

              {c.code && !s.closed ? (
                <Card>
                  <Text className="text-sm font-semibold uppercase tracking-wide text-muted">Seat more jurors</Text>
                  <MonoText className="text-3xl font-bold tracking-widest text-foreground">{c.code}</MonoText>
                  <Text className="text-sm text-muted">Friends enter this code on their Docket, or tap your invite link.</Text>
                  <Button variant="secondary" onPress={() => (pressHaptic(), s.invite())}>
                    Invite jurors
                  </Button>
                </Card>
              ) : null}
            </View>
          )}

          {s.error ? <Text className="text-sm text-danger">{s.error}</Text> : null}

          {waiting ? null : (
            <Card list>
              {c.role === 'plaintiff' && c.isPublic ? <ListRow title="Make this case private" onPress={s.takePrivate} /> : null}
              {c.role === 'plaintiff' ? <ListRow title="Delete this case" onPress={s.removeCase} /> : null}
              {c.role === 'plaintiff' || c.isDaily ? null : (
                <ListRow title="This case is about me" subtitle="Ask to have it removed" onPress={() => s.setRemoval(s.removal === null ? '' : null)} />
              )}
              {c.role === 'plaintiff' || c.isDaily ? null : <ListRow title="Report this case" onPress={s.reportCase} />}
              {c.isDaily && !c.isPublic ? null : (
                <ListRow title={c.role === 'plaintiff' ? 'Block the other side' : 'Block whoever filed this'} onPress={s.blockPerson} />
              )}
            </Card>
          )}

          {s.removal === null ? null : (
            <Card>
              <Text className="text-base font-semibold text-foreground">What should the court know?</Text>
              <TextArea testID="removal-reason" placeholder="Why this case is about you" value={s.removal} onChangeText={s.setRemoval} maxLength={500} />
              <Button onPress={() => (pressHaptic(), s.askRemoval())} isDisabled={s.busy === 'removal'}>
                Ask for removal
              </Button>
            </Card>
          )}

          <Text className="text-center text-xs text-muted">{DISCLAIMER}</Text>
        </View>
      ) : (
        <Card>
          {s.error ? null : <ActivityIndicator />}
          <Text className="text-base text-muted">{s.error ?? 'Unsealing the case file…'}</Text>
        </Card>
      )}

      {c?.canShare ? <ShareCard ref={sharing.card} courtCase={c} now={s.now} /> : null}
    </KeyboardAwareScrollView>
  );
}

function Rebuttal({ text }: { text: string }) {
  return (
    <View className="gap-1">
      <MonoText className="text-xs tracking-widest text-muted">REBUTTAL</MonoText>
      <Text className="text-base italic leading-6 text-foreground">{text}</Text>
    </View>
  );
}

function SideHead({ name, side }: { name: string; side: 'a' | 'b' }) {
  return (
    <View className="flex-row items-center gap-2">
      <InitialDisc name={name} tone={side === 'a' ? 'gold' : 'violet'} size="sm" />
      <Text className={side === 'a' ? 'text-base font-bold text-gold' : 'text-base font-bold text-violet'}>{name}</Text>
    </View>
  );
}
