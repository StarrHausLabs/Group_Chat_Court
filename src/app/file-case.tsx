import { Button, Input, Label, Switch, TextArea, TextField } from 'heroui-native';
import { router } from 'expo-router';
import { Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { Card } from '@/components/card';
import { Pressable, pressHaptic } from '@/components/pressable';
import { Section } from '@/components/section';
import { Segmented } from '@/components/segmented';
import { MonoText } from '@/features/court/components/mono-text';
import { SerifText } from '@/features/court/components/serif-text';
import { useFileCaseScreen } from '@/features/court/hooks/use-file-case-screen';
import type { Deadline } from '@/features/court/types/court';
import { CATEGORIES } from '@/features/court/utils/verdicts';
import { cn } from '@/lib/cn';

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
        <View className="flex-row flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <Pressable key={cat} accessibilityRole="button" accessibilityState={{ selected: s.category === cat }} onPress={() => s.setCategory(cat)}>
              <View className={cn('rounded-full border px-4 py-2', s.category === cat ? 'border-accent bg-accent' : 'border-border bg-surface')}>
                <Text className={cn('text-sm font-semibold', s.category === cat ? 'text-accent-foreground' : 'text-foreground')}>{cat}</Text>
              </View>
            </Pressable>
          ))}
        </View>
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

      <Card>
        <View className="flex-row items-center justify-between gap-4">
          <View className="flex-1 gap-1">
            <Text className="text-base font-semibold text-foreground">File anonymously</Text>
            <Text className="text-sm text-muted">Jurors see “Anonymous plaintiff” instead of your name.</Text>
          </View>
          <Switch isSelected={s.anonymous} onSelectedChange={s.setAnonymous} />
        </View>
      </Card>

      <Card>
        <View className="flex-row items-center justify-between gap-4">
          <View className="flex-1 gap-1">
            <Text className="text-base font-semibold text-foreground">Let strangers vote</Text>
            <Text className="text-sm text-muted">Your case can show up in Hot cases for anyone on the app. Use nicknames only, never full names.</Text>
          </View>
          <Switch testID="case-public" isSelected={s.isPublic} onSelectedChange={s.setIsPublic} />
        </View>
      </Card>

      <Section title="Voting closes after">
        <Segmented
          values={['24', '72', '168'] as const}
          labels={['1 day', '3 days', '1 week']}
          value={String(s.deadline) as '24' | '72' | '168'}
          onChange={(v) => s.setDeadline(Number(v) as Deadline)}
        />
        <Text className="text-sm text-muted">When time runs out, the jury closes and the judge rules automatically.</Text>
      </Section>

      <Text className="text-xs leading-5 text-muted">
        Who’s the Problem? Send your code to the other party and they can file their side independently. The judge weighs both statements equally, no matter who filed first.
      </Text>

      <Text testID="ai-notice" className="text-xs leading-5 text-muted">
        AI judge: when the verdict is called, your case, both sides’ statements and the vote count are sent to an AI model that writes the ruling. Don’t include anyone’s private details.
      </Text>

      {s.error ? <Text className="text-sm text-danger">{s.error}</Text> : null}

      <Button testID="submit-case" size="lg" onPress={() => (pressHaptic(), s.submit())} isDisabled={s.busy}>
        {s.busy ? 'Filing…' : 'File with the court'}
      </Button>
    </KeyboardAwareScrollView>
  );
}
