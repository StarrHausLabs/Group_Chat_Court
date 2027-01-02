import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Button, Chip, TextArea } from 'heroui-native';
import { useLocalSearchParams } from 'expo-router';
import { ActivityIndicator, RefreshControl, View } from 'react-native';
import { Text } from '@/components/text';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { PageHeader } from '@/components/page-header';
import { Card } from '@/components/card';
import { useCourtColors } from '@/features/style/hooks/use-court-colors';
import { Aftermath } from '@/features/court/components/aftermath';
import { AddedDetails } from '@/features/court/components/added-details';
import { FormError } from '@/features/court/components/form-error';
import { InfoAnswer } from '@/features/court/components/info-answer';
import { InfoAsk } from '@/features/court/components/info-ask';
import { InitialDisc } from '@/features/court/components/initial-disc';
import { JurorStatements } from '@/features/court/components/juror-statements';
import { Reveal } from '@/features/court/components/reveal';
import { ScalePrompt } from '@/features/court/components/scale-prompt';
import { StillSure } from '@/features/court/components/still-sure';
import { ListRow } from '@/components/list-row';
import { Pressable, pressHaptic } from '@/components/pressable';
import { Section } from '@/components/section';
import { JURIES } from '@/features/court/utils/juries';
import { BackLink } from '@/features/court/components/back-link';
import { MonoText } from '@/features/court/components/mono-text';
import { BonusJudge } from '@/features/ads/components/bonus-judge';
import { SerifText } from '@/features/court/components/serif-text';
import { ShareCard } from '@/features/court/components/share-card';
import { SharePanel } from '@/features/court/components/share-panel';
import { StorySlides } from '@/features/court/components/story-slides';
import { SidesBadge } from '@/features/court/components/sides-badge';
import { SummonsCard } from '@/features/court/components/summons-card';
import { TallyBars } from '@/features/court/components/tally-bars';
import { ClipFrame } from '@/features/court/components/clip-frame';
import { VerdictCard } from '@/features/court/components/verdict-card';
import { VerdictClip } from '@/features/court/components/verdict-clip';
import { useCourtStore } from '@/features/court/store/court-store';
import { VoteGrid } from '@/features/court/components/vote-grid';
import { useCaseScreen } from '@/features/court/hooks/use-case-screen';
import { useShareCase } from '@/features/court/hooks/use-share-case';
import { useShareLook } from '@/features/style/hooks/use-share-look';
import { closesIn, closingTime, duration } from '@/features/court/utils/deadline';
import { totalAsks } from '@/features/court/utils/needs';
import { DISCLAIMER, REBUTTAL_MAX, caseNumber } from '@/features/court/utils/verdicts';

export default function CaseScreen() {
  const Court = useCourtColors();
  const look = useShareLook();
  const { id } = useLocalSearchParams<{ id: string }>();
  const s = useCaseScreen(id);
  const c = s.courtCase;
  const sharing = useShareCase(c);
  const isParty = c ? c.role !== 'juror' : false;
  // During The Flip, nothing from the withheld side shows until the first vote is in.
  const oneSideOnly = s.flipping && s.flipStage === 'first';
  const waiting = c?.sides === 'waiting';
  const clipsSeen = useCourtStore((st) => st.clipsSeen);
  const markClipSeen = useCourtStore((st) => st.markClipSeen);
  const [replay, setReplay] = useState(false);
  // The clip plays once, the first time this person opens the verdict, and again whenever they ask.
  const clipReady = Boolean(c?.ruling && c?.verdict && !waiting);
  const showClip = clipReady && c !== undefined && (replay || !clipsSeen[c.id]);
  const closeClip = () => {
    setReplay(false);
    if (c) markClipSeen(c.id);
  };

  // The court's own daily case has nothing to report, block or delete until its verdict.
  const hasOptions = c ? c.role === 'plaintiff' || !c.isDaily || Boolean(c.verdict) || (!c.byCourt && c.isPublic) : false;
  const audience = JURIES[c?.isPublic ? 1 : 0];

  const sideA = c ? (
              <Section title={`${c.sideA}’s side`}>
                <Card>
                  <SideHead name={c.sideA} side="a" />
                  <Text className="text-base leading-6 text-foreground">{c.story}</Text>
                  {c.rebuttalA ? <Rebuttal text={c.rebuttalA} /> : null}
                </Card>
              </Section>
  ) : null;

  const sideB = c ? (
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
                        Are you {c.sideB}? Tell your side before you vote. Leave out real names, phone numbers, addresses and workplaces.
                      </Text>
                      <TextArea placeholder="Here’s what actually happened…" value={s.draft} onChangeText={s.setDraft} />
                      <FormError text={s.formError('defense')} />
                      <Button variant="secondary" onPress={() => (pressHaptic(), s.sendDefense())} isDisabled={s.busy === 'defense'}>
                        Submit my side
                      </Button>
                    </View>
                  ) : null}
                </Card>
              </Section>
  ) : null;

  return (
    <View className="flex-1 bg-background">
      <PageHeader>
        <BackLink />
        {c?.code ? <MonoText className="text-xs tracking-widest text-muted">CODE {c.code}</MonoText> : null}
      </PageHeader>
    <KeyboardAwareScrollView
      className="flex-1 bg-background"
      contentContainerClassName="px-5 pt-2 pb-safe-offset-4 gap-6"
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={s.refreshing} onRefresh={s.onRefresh} tintColor={Court.gold} />}>
      {c ? (
        <View className="gap-6">
          <View className="gap-3">
            <SidesBadge sides={c.sides} />
            {c.byCourt ? <Text testID="by-court" className="text-xs font-semibold text-muted">Written by the court. No real people in this one.</Text> : null}
            {c.verifiedAuthor ? (
              <Pressable testID="verified-account" accessibilityRole="button" onPress={s.explainVerified} className="flex-row items-center gap-1 self-start">
                <Ionicons name="checkmark-circle" size={14} color={Court.gold} />
                <Text className="text-xs font-semibold text-muted">Verified account. Story not fact-checked</Text>
              </Pressable>
            ) : null}
            <View className="flex-row items-center gap-2">
              <MonoText className="text-xs tracking-widest text-muted">{caseNumber(c.id)}</MonoText>
              <Chip size="sm" variant="secondary">
                {c.category}
              </Chip>
            </View>
            {c.byCourt ? null : (
              <View testID="case-audience" className="flex-row items-center gap-1">
                <Ionicons name={audience.icon} size={14} color={Court.gold} />
                <Text className="text-xs font-semibold text-muted">{audience.label}</Text>
              </View>
            )}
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

          {c.ruling && !waiting ? <VerdictCard courtCase={c} ruling={c.ruling} animate={s.justRuled && !showClip} /> : null}
          {clipReady ? (
            <Button testID="replay-clip" variant="secondary" onPress={() => (pressHaptic(), setReplay(true))}>
              Play the verdict clip
            </Button>
          ) : null}

          {c.ruling && !waiting ? (
            <Aftermath courtCase={c} draft={s.aftermathDraft} kind={s.updateKind} onKind={s.setUpdateKind} busy={s.busy === 'aftermath'} error={s.formError('aftermath')} onChange={s.setAftermathDraft} onSend={s.tellAftermath} />
          ) : null}

          {c.flaggedFiction ? (
            <Card>
              <Text testID="flagged-fiction" className="text-base font-semibold text-foreground">Jurors thought this one was made up</Text>
              <Text className="text-sm leading-5 text-muted">
                {c.role === 'plaintiff'
                  ? 'Enough of them flagged it, so it’s out of public view. It’s still yours, and friends can join with the case code. If it really happened, appeal from your Profile tab and the owner will take a look.'
                  : 'It’s out of public view. Only people with the case code can see it.'}
              </Text>
            </Card>
          ) : null}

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
              {s.flipping ? (
                <View className="gap-6">
                  {c.firstSide === 'a' ? sideA : sideB}
                  {s.flipStage === 'first' ? null : <Reveal>{c.firstSide === 'a' ? sideB : sideA}</Reveal>}
                </View>
              ) : (
                <View className="gap-6">
                  {sideA}
                  {sideB}
                </View>
              )}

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
                    <FormError text={s.formError('rebuttal')} />
                    <Button variant="secondary" onPress={() => (pressHaptic(), s.sendRebuttal())} isDisabled={s.busy === 'rebuttal'}>
                      Send my rebuttal
                    </Button>
                  </Card>
                </Section>
              ) : null}

              {c.evidence.length > 0 && !oneSideOnly ? (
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

              {c.info?.details.length && !oneSideOnly ? <AddedDetails details={c.info.details} sideA={c.sideA} sideB={c.sideB} /> : null}

              {c.info && isParty && !s.closed && !c.paused && (c.info.canAdd || totalAsks(c.info) > 0) ? (
                <InfoAnswer info={c.info} draft={s.infoDraft} busy={s.busy === 'add-info'} error={s.formError('add-info')} onChange={s.setInfoDraft} onSend={s.addInfo} />
              ) : null}

              {c.judgeDue || (s.closed && !c.ruling && c.closesAt) ? (
                <Card>
                  <SerifText className="text-lg font-semibold text-foreground">
                    {s.busy === 'verdict' ? 'The judge is writing the sentence…' : 'The judge’s sentence is due'}
                  </SerifText>
                  {s.busy === 'verdict' ? (
                    <ActivityIndicator />
                  ) : (
                    <Button testID="call-verdict" onPress={() => (pressHaptic(), s.rule())}>
                      Bring in the judge
                    </Button>
                  )}
                  <FormError text={s.formError('verdict')} />
                </Card>
              ) : null}

              {s.seated ? (
                <Card>
                  <MonoText className="text-xs tracking-widest text-innocent">SEATED ON THE JURY</MonoText>
                  <Text className="text-base text-foreground">The first case you judged is closed. Welcome to the bench.</Text>
                </Card>
              ) : null}

              <BonusJudge courtCase={c} />

              {c.paused ? (
                <Card>
                  <Text testID="case-paused" className="text-base text-foreground">
                    This case is paused while the court reviews it. Voting, sharing and the sentence are on hold.
                  </Text>
                </Card>
              ) : null}

              <Section title="The jury box">
                {oneSideOnly ? (
                  <VoteGrid
                    names={c}
                    onVote={s.castFirst}
                    busy={false}
                    cta="Lock in my first vote"
                    note="You’ll hear the other side next. Only your final vote counts."
                  />
                ) : s.flipping && s.flipStage === 'confirm' && s.firstVote ? (
                  <StillSure names={c} firstVote={s.firstVote} busy={s.busy === 'vote'} onKeep={s.keepVote} onFlip={s.flipVote} />
                ) : s.flipping ? (
                  <VoteGrid names={c} onVote={s.castFinal} busy={s.busy === 'vote'} note="Your final vote. This one counts." />
                ) : !c.myVote && !isParty && !s.closed && !c.paused ? (
                  <VoteGrid names={c} onVote={s.castVote} busy={s.busy === 'vote'} />
                ) : c.needsScale ? (
                  <ScalePrompt busy={s.busy === 'scale'} onPick={s.pickScale} />
                ) : c.counts && c.total !== null ? (
                  <Card>
                    <TallyBars counts={c.counts} total={c.total} myVote={c.myVote} names={c} />
                    {c.flip && c.flipStats ? (
                      <Text testID="flip-stat" className="text-base font-semibold text-gold">
                        {c.flipStats.percent}% flipped after hearing both sides
                      </Text>
                    ) : null}
                    {s.closed ? null : <Text className="text-sm text-muted">Your vote is final. The jury’s decision comes when voting closes.</Text>}
                  </Card>
                ) : (
                  <Card>
                    <Text className="text-base text-foreground">The votes are sealed.</Text>
                    <Text className="text-sm leading-5 text-muted">The two sides can’t vote, or see the count, until voting closes.</Text>
                  </Card>
                )}
                {c.info && (c.info.canAsk || c.info.asked) && !isParty && !c.myVote && !s.closed && !c.paused && !oneSideOnly ? (
                  <InfoAsk asked={c.info.asked} busy={s.busy === 'ask-info'} onAsk={s.askInfo} />
                ) : null}
              </Section>

              <JurorStatements
                courtCase={c}
                busy={s.busy}
                error={s.formError('statement')}
                onSend={s.sendStatement}
                onDelete={s.deleteStatement}
                onAgree={s.agreeStatement}
                onMore={s.statementMore}
                onToggle={s.toggleStatements}
              />

              {isParty && !c.closesAt && !s.closed ? (
                <Card>
                  <SerifText className="text-lg font-semibold text-foreground">Ready for the jury’s verdict?</SerifText>
                  <Text className="text-sm leading-5 text-muted">This case has no deadline. Close the voting once at least 3 jurors have had their say.</Text>
                  <Button testID="close-voting" onPress={() => (pressHaptic(), s.closeVoting())} isDisabled={s.busy === 'verdict'}>
                    Close the voting
                  </Button>
                </Card>
              ) : null}

              {s.flipping ? null : <SharePanel sharing={sharing} courtCase={c} now={s.now} />}

              {c.code && !s.closed ? (
                <Card>
                  <Text className="text-sm font-semibold uppercase tracking-wide text-muted">Seat more jurors</Text>
                  <MonoText className="text-3xl font-bold tracking-widest text-foreground">{c.code}</MonoText>
                  <Text className="text-sm text-muted">Friends enter this code in My cases, or tap your invite link.</Text>
                  <Button variant="secondary" onPress={() => (pressHaptic(), s.invite())}>
                    Invite jurors
                  </Button>
                </Card>
              ) : null}
            </View>
          )}

          {s.error ? <Text className="text-sm text-danger">{s.error}</Text> : null}

          {waiting || !hasOptions ? null : (
            <Card list>
              {c.role === 'plaintiff' && c.isPublic ? <ListRow title="Make this case private" onPress={s.takePrivate} /> : null}
              {c.role === 'plaintiff' && c.verdict ? <ListRow title="Report the judge’s sentence" onPress={s.reportSentence} /> : null}
              {c.role === 'plaintiff' ? <ListRow title="Delete this case" onPress={s.removeCase} /> : null}
              {c.role === 'plaintiff' || c.byCourt || c.isDaily ? null : (
                <ListRow title="This case is about me" subtitle="Ask to have it removed" onPress={() => s.setRemoval(s.removal === null ? '' : null)} />
              )}
              {c.role === 'juror' && c.isPublic && !c.byCourt && c.myVote ? <ListRow testID="made-up" title="I think this is made up" onPress={s.flagMadeUp} /> : null}
              {c.role === 'plaintiff' || (c.isDaily && !c.verdict) ? null : <ListRow title="Report this case" onPress={s.reportCase} />}
              {c.byCourt || (c.isDaily && !c.isPublic) ? null : (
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

      {c && (c.canShare || c.canShareCard) ? <ShareCard ref={sharing.card} courtCase={c} now={s.now} look={look} /> : null}
      {c?.canShare ? <StorySlides courtCase={c} refs={sharing.slides} look={look} /> : null}
      {c?.ruling && sharing.clipBeat ? (
        <View className="absolute" style={{ left: -2000, top: 0 }} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <ClipFrame frameRef={sharing.clipRef} courtCase={c} ruling={c.ruling} lines={sharing.clipLines} beat={sharing.clipBeat} />
        </View>
      ) : null}
      {c?.ruling && clipReady ? <VerdictClip courtCase={c} ruling={c.ruling} visible={showClip} onClose={closeClip} /> : null}
    </KeyboardAwareScrollView>
    </View>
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
