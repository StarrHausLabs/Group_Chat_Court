import { Button, Input, Label, TextArea, TextField } from 'heroui-native';
import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { Card } from '@/components/card';
import { ListRow } from '@/components/list-row';
import { pressHaptic } from '@/components/pressable';
import { Section } from '@/components/section';
import { ChoiceChips } from '@/features/court/components/choice-chips';
import { MonoText } from '@/features/court/components/mono-text';
import { SerifText } from '@/features/court/components/serif-text';
import { useFileCaseScreen } from '@/features/court/hooks/use-file-case-screen';
import { CATEGORIES, JUDGES, NICKNAME_MAX } from '@/features/court/utils/verdicts';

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
      <SerifText className="text-3xl font-bold text-foreground">File a case</SerifText>

      <Section title="Whose story will the jury hear?">
        <ChoiceChips options={MODES} value={s.twoSided ? 'both' : 'one'} onChange={(v) => s.setTwoSided(v === 'both')} />
        <Text className="px-1 text-sm leading-5 text-muted">
          {s.twoSided
            ? 'You’ll get a private summons link to send them. They have 48 hours to answer, and voting starts when both stories are in.'
            : 'Voting starts right away. The case is marked “One Side Only” and the judge goes easier.'}
        </Text>
      </Section>

      <Section title="Category">
        <ChoiceChips options={CATEGORIES.map((c) => ({ value: c as string, label: c }))} value={s.category} onChange={s.setCategory} />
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

      <View className="flex-row gap-3">
        <View className="flex-1">
          <TextField>
            <Label>Your nickname</Label>
            <Input className="leading-none" value={s.sideA} onChangeText={s.setSideA} maxLength={NICKNAME_MAX} placeholder="Fry Thief" testID="case-side-a" />
          </TextField>
        </View>
        <View className="flex-1">
          <TextField>
            <Label>Their nickname</Label>
            <Input className="leading-none" value={s.sideB} onChangeText={s.setSideB} maxLength={NICKNAME_MAX} placeholder="Leftover Lord" testID="case-side-b" />
          </TextField>
        </View>
      </View>

      <Section title="Who’s on the jury?">
        <ChoiceChips options={JURIES} value={s.isPublic ? 'public' : 'private'} onChange={(v) => s.choosePublic(v === 'public')} />
        <Text className="px-1 text-sm leading-5 text-muted">
          {s.isPublic
            ? 'Anyone can find this in Discover, vote on it and share it. Everyone sees the nicknames.'
            : 'Only people with your case code or link can see it.'}
        </Text>
      </Section>

      <Section title="Voting closes in">
        <ChoiceChips
          options={s.isPublic ? DEADLINES : [{ value: null, label: 'No deadline' }, ...DEADLINES]}
          value={s.votingHours}
          onChange={s.setVotingHours}
        />
        <Text className="px-1 text-sm leading-5 text-muted">
          {s.votingHours === null ? 'You close the voting whenever you’re ready.' : 'When time’s up, voting locks. The jury decides who’s guilty and the AI judge writes the sentence.'}
        </Text>
      </Section>

      <Section title="Your judge">
        <ChoiceChips options={s.judges.map((j) => ({ value: j.value, label: j.name }))} value={s.judge} onChange={s.setJudge} />
        <Text className="px-1 text-sm leading-5 text-muted">{JUDGES.find((j) => j.value === s.judge)?.blurb}</Text>
        {s.judges.length < JUDGES.length ? (
          <Card list>
            <ListRow title="Meet the other judges" onPress={() => router.push('/judges')} />
          </Card>
        ) : null}
      </Section>

      <Card>
        <Text className="text-base font-semibold text-foreground">Keep people safe</Text>
        <Text className="text-sm leading-5 text-muted">
          Don’t include real full names, phone numbers, addresses or workplaces. Use nicknames for everyone.
        </Text>
      </Card>

      {s.error ? <Text className="text-sm text-danger">{s.error}</Text> : null}

      <Button testID="submit-case" size="lg" onPress={() => (pressHaptic(), s.submit())} isDisabled={s.busy}>
        {s.busy ? 'Filing…' : 'File with the court'}
      </Button>
    </KeyboardAwareScrollView>
  );
}
