import { Button, Input, Label, TextArea, TextField } from 'heroui-native';
import { router } from 'expo-router';
import { View } from 'react-native';
import { Text } from '@/components/text';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { Card } from '@/components/card';
import { ListRow } from '@/components/list-row';
import { pressHaptic } from '@/components/pressable';
import { Section } from '@/components/section';
import { Switch } from '@/components/switch';
import { ChoiceChips } from '@/features/court/components/choice-chips';
import { MonoText } from '@/features/court/components/mono-text';
import { SerifText } from '@/features/court/components/serif-text';
import { useFileCaseScreen } from '@/features/court/hooks/use-file-case-screen';
import { CATEGORIES, CATEGORY_HINT, JUDGES, NICKNAME_MAX, PETTY_NOTE } from '@/features/court/utils/verdicts';

const MODES = [
  { value: 'both', label: 'Get both sides' },
  { value: 'one', label: 'Just my side' },
] as const;

const JURIES = [
  { value: 'private', label: 'Invited friends' },
  { value: 'public', label: 'Friends and strangers' },
] as const;

const DEADLINES = [
  { value: 24, label: '1 day' },
  { value: 72, label: '3 days' },
  { value: 168, label: '1 week' },
];

export default function FileCaseScreen() {
  const s = useFileCaseScreen();

  return (
    <KeyboardAwareScrollView
      className="flex-1 bg-background"
      contentContainerClassName="px-5 pt-6 pb-safe-offset-4 gap-6"
      keyboardShouldPersistTaps="handled">
      <View className="flex-row items-center justify-between">
        <MonoText className="text-xs tracking-widest text-guilty">NEW FILING</MonoText>
        <Button size="sm" variant="ghost" onPress={() => router.back()}>
          Cancel
        </Button>
      </View>
      <View className="gap-2">
        <SerifText className="text-3xl font-bold text-foreground">File a case</SerifText>
        <Text testID="petty-note" className="text-base font-semibold text-gold">{PETTY_NOTE}</Text>
      </View>

      <Section title="Whose story will the jury hear?">
        <ChoiceChips options={MODES} value={s.twoSided ? 'both' : 'one'} onChange={(v) => s.setTwoSided(v === 'both')} />
        <Text className="px-1 text-sm leading-5 text-muted">
          {s.twoSided
            ? 'You’ll get a private summons link to send them. They have 48 hours to answer, and voting starts when both stories are in.'
            : 'Voting starts right away. The case is marked “One Side Only” and the judge goes easier.'}
        </Text>
        {s.twoSided ? (
          <Card>
            <View className="flex-row items-center justify-between gap-3">
              <SerifText className="text-2xl text-foreground">The Flip</SerifText>
              <Switch testID="flip-switch" accessibilityLabel="The Flip" isSelected={s.flip} onSelectedChange={s.setFlip} />
            </View>
            <Text className="text-sm leading-5 text-foreground">
              {s.flip
                ? 'On. Each juror hears one side first and votes. Then they hear the other side, and can keep their vote or flip it. Only the final vote counts, and the results show how many people changed their mind.'
                : 'Off. Jurors see both sides at once and vote one time.'}
            </Text>
          </Card>
        ) : null}
      </Section>

      <Section title="Category">
        <ChoiceChips options={CATEGORIES.map((c) => ({ value: c as string, label: CATEGORY_HINT[c] ?? c }))} value={s.category} onChange={s.setCategory} />
      </Section>

      <TextField>
        <Label>The question for the jury</Label>
        <Input className="leading-none" value={s.title} onChangeText={s.setTitle} placeholder="Am I wrong for…" testID="case-title" />
      </TextField>

      <TextField>
        <Label>Your side of the story</Label>
        <TextArea value={s.story} onChangeText={s.setStory} placeholder="What happened, in your words. Keep it about the disagreement, not the person." testID="case-story" />
      </TextField>

      <TextField>
        <Label>Evidence (optional)</Label>
        <TextArea value={s.evidence} onChangeText={s.setEvidence} placeholder="Quote a message, a receipt, a promise…" testID="case-evidence" />
      </TextField>

      <TextField>
        <Label>A silly name for the other side</Label>
        <Input className="leading-none" value={s.sideB} onChangeText={s.setSideB} maxLength={NICKNAME_MAX} placeholder="LeftoverLord" testID="case-side-b" />
        <Text className="px-1 pt-1 text-sm leading-5 text-muted">
          {s.anonymous ? 'You’ll show up as Anonymous. ' : s.username ? `You’ll show up as ${s.username}. ` : ''}Usernames and made-up names only. Never anyone’s real name.
        </Text>
      </TextField>

      <Section title="Who’s on the jury?">
        <ChoiceChips options={JURIES} value={s.isPublic ? 'public' : 'private'} onChange={(v) => s.choosePublic(v === 'public')} />
        <Text className="px-1 text-sm leading-5 text-muted">
          {s.isPublic
            ? 'Anyone can find this in Discover, vote on it and share it. Everyone sees the names on it.'
            : 'Only people with your case code or link can see it.'}
        </Text>
        <Card>
          <Toggle
            id="anonymous"
            title="File as Anonymous"
            note={s.anonymous ? 'On. Nobody sees your username on this case. The owner of the app still can, if it’s reported.' : 'Off. Your username is on the case.'}
            on={s.anonymous}
            onChange={s.setAnonymous}
          />
        </Card>
        <Card>
          <Toggle
            id="comments"
            title="Juror comments"
            note={s.comments ? 'On. Each juror can leave one, up to 120 characters. No hate, abuse or harassment. You can turn them off later.' : 'Off. Jurors vote and that’s it.'}
            on={s.comments}
            onChange={s.setComments}
          />
        </Card>
      </Section>

      <Section title="Voting closes in">
        <ChoiceChips
          options={s.isPublic ? DEADLINES : [{ value: null, label: 'No deadline' }, ...DEADLINES]}
          value={s.votingHours}
          onChange={s.setVotingHours}
        />
        <Text className="px-1 text-sm leading-5 text-muted">
          {s.votingHours === null ? 'You close the voting whenever you’re ready.' : 'When time’s up, voting locks. The jury decides who’s guilty. The judge only writes the sentence.'}
        </Text>
      </Section>

      <Section title="Your judge">
        <ChoiceChips options={s.judges.map((j) => ({ value: j.value, label: j.name }))} value={s.judge} onChange={s.setJudge} />
        <Text className="px-1 text-sm leading-5 text-muted">{JUDGES.find((j) => j.value === s.judge)?.blurb}</Text>
        <Card list>
          <ListRow title="Meet the other judges" onPress={() => router.push('/judges')} />
        </Card>
      </Section>

      <Card>
        <Text className="text-base font-semibold text-foreground">Keep people safe</Text>
        <Text className="text-sm leading-5 text-muted">
          Leave out real names, phone numbers, addresses, handles, workplaces, schools and anything else a stranger could use to work out who it is. No
          cases about kids, breakups, health, money over $100, politics or religion.
        </Text>
        <Text className="text-sm leading-5 text-muted">
          Every case is checked before it posts. To write the sentence, your case is sent to an AI service run by OpenAI. You’ll be asked to agree
          the first time.
        </Text>
        <ListRow title="Privacy rules" onPress={() => router.push('/rules?part=privacy')} />
      </Card>

      {s.error ? <Text className="text-sm text-danger">{s.error}</Text> : null}

      <Button testID="submit-case" size="lg" onPress={() => (pressHaptic(), s.submit())} isDisabled={s.busy}>
        {s.busy ? 'Filing…' : 'File with the court'}
      </Button>
    </KeyboardAwareScrollView>
  );
}

function Toggle({ id, title, note, on, onChange }: { id: string; title: string; note: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <View className="gap-2">
      <View className="flex-row items-center justify-between gap-3">
        <Text className="flex-1 text-base font-semibold text-foreground">{title}</Text>
        <Switch testID={`${id}-switch`} accessibilityLabel={title} isSelected={on} onSelectedChange={onChange} />
      </View>
      <Text className="text-sm leading-5 text-muted">{note}</Text>
    </View>
  );
}
