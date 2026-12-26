import { Button, Input, Label, Switch, TextArea, TextField } from 'heroui-native';
import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { Card } from '@/components/card';
import { pressHaptic } from '@/components/pressable';
import { Section } from '@/components/section';
import { ChoiceChips } from '@/features/court/components/choice-chips';
import { MonoText } from '@/features/court/components/mono-text';
import { SerifText } from '@/features/court/components/serif-text';
import { useFileCaseScreen } from '@/features/court/hooks/use-file-case-screen';
import { CATEGORIES } from '@/features/court/utils/verdicts';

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
        <Label>Who’s the other party?</Label>
        <Input className="leading-none" value={s.defendantName} onChangeText={s.setDefendantName} placeholder="First name or nickname" testID="case-defendant" />
      </TextField>

      <Section title="Who’s on the jury?">
        <ChoiceChips options={JURIES} value={s.isPublic ? 'public' : 'private'} onChange={(v) => s.choosePublic(v === 'public')} />
        <Text className="px-1 text-sm leading-5 text-muted">
          {s.isPublic
            ? 'Anyone can find this in Hot Cases and vote. Leave out full names, addresses, phone numbers and workplaces. Strangers won’t see the other party’s name.'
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
          {s.votingHours === null ? 'You call the verdict whenever you’re ready.' : 'When time’s up, voting locks and the AI judge rules.'}
        </Text>
      </Section>

      <Card>
        <View className="flex-row items-center justify-between gap-4">
          <View className="flex-1 gap-1">
            <Text className="text-base font-semibold text-foreground">File anonymously</Text>
            <Text className="text-sm text-muted">Jurors see “Anonymous plaintiff” instead of your name.</Text>
          </View>
          <Switch isSelected={s.anonymous} onSelectedChange={s.setAnonymous} />
        </View>
      </Card>

      <Text className="text-xs leading-5 text-muted">
        Who’s the Problem? Send your code to the other party and they can file their side independently. The judge weighs both statements equally, no matter who filed first.
      </Text>

      {s.error ? <Text className="text-sm text-danger">{s.error}</Text> : null}

      <Button testID="submit-case" size="lg" onPress={() => (pressHaptic(), s.submit())} isDisabled={s.busy}>
        {s.busy ? 'Filing…' : 'File with the court'}
      </Button>
    </KeyboardAwareScrollView>
  );
}
