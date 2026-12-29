import { Button, Input, Label, TextField } from 'heroui-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Card } from '@/components/card';
import { pressHaptic } from '@/components/pressable';
import { Text } from '@/components/text';
import { JUDGE_NICKNAME_MAX } from '@/features/court/utils/verdicts';

interface Props {
  judge: string;
  baseName: string;
  current: string | undefined;
  busy: boolean;
  onSave: (name: string) => Promise<string | null>;
}

export function JudgeNameCard({ judge, baseName, current, busy, onSave }: Props) {
  const [draft, setDraft] = useState(current ?? '');
  const [note, setNote] = useState<string | null>(null);
  const changed = draft.trim() !== (current ?? '');

  const save = async (name: string) => {
    pressHaptic();
    setNote(null);
    const problem = await onSave(name);
    if (problem) return setNote(problem);
    setDraft(name.trim());
    setNote(name.trim() ? `Your judge now goes by ${name.trim()}.` : `Back to ${baseName}.`);
  };

  return (
    <Card>
      <View className="gap-3">
        <TextField>
          <Label>Name your judge</Label>
          <Input
            className="leading-none"
            testID={`judge-nickname-${judge}`}
            accessibilityLabel={`Nickname for ${baseName}`}
            placeholder="Judge Pickles"
            maxLength={JUDGE_NICKNAME_MAX}
            value={draft}
            onChangeText={setDraft}
            returnKeyType="done"
            autoCorrect={false}
            onSubmitEditing={() => {
              if (!busy && changed && draft.trim()) save(draft);
            }}
          />
        </TextField>
        <Text className="text-xs leading-4 text-muted">
          Up to {JUDGE_NICKNAME_MAX} characters. Made-up names only, no real judges or celebrities. Same personality, new name.
        </Text>
        {note ? <Text className="text-sm leading-5 text-foreground">{note}</Text> : null}
        <View className="flex-row gap-3">
          <Button
            className="flex-1"
            testID={`save-judge-nickname-${judge}`}
            isDisabled={busy || !changed || !draft.trim()}
            onPress={() => save(draft)}>
            {busy ? 'Saving…' : 'Save name'}
          </Button>
          {current ? (
            <Button variant="secondary" testID={`reset-judge-nickname-${judge}`} isDisabled={busy} onPress={() => save('')}>
              Reset
            </Button>
          ) : null}
        </View>
      </View>
    </Card>
  );
}
