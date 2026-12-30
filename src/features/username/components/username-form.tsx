import { Button, Input, Label, TextField } from 'heroui-native';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { Pressable, pressHaptic } from '@/components/pressable';
import { Text } from '@/components/text';
import { useUsernameStore } from '@/features/username/store/username-store';
import type { UsernameCheck } from '@/features/username/types/username';

const MAX = 20;
const PAUSE_MS = 450;

interface UsernameFormProps {
  cta: string;
  onSaved?: () => void;
}

/** Picks a username. Checks while they type whether it's free, and offers close ones when it isn't. */
export function UsernameForm({ cta, onSaved }: UsernameFormProps) {
  const current = useUsernameStore((s) => s.name);
  const [draft, setDraft] = useState(current ?? '');
  const [answer, setAnswer] = useState<UsernameCheck | null>(null);
  const [busy, setBusy] = useState(false);
  const name = draft.trim();
  const same = name === current;

  useEffect(() => {
    setAnswer(null);
    if (!name || same) return;
    let live = true;
    const timer = setTimeout(() => {
      useUsernameStore
        .getState()
        .check(name)
        .then((r) => {
          if (live) setAnswer(r);
        })
        // Offline: saving will say so.
        .catch(() => {});
    }, PAUSE_MS);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [name, same]);

  const save = async () => {
    pressHaptic();
    setBusy(true);
    const problem = await useUsernameStore.getState().save(name);
    setBusy(false);
    if (problem) return setAnswer(problem);
    setAnswer(null);
    onSaved?.();
  };

  return (
    <View className="gap-3">
      <TextField>
        <Label>Username</Label>
        <Input
          className="leading-none"
          testID="username"
          placeholder="FryThief"
          value={draft}
          onChangeText={setDraft}
          maxLength={MAX}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="done"
        />
      </TextField>
      <Text testID="username-note" className={answer && !answer.ok ? 'text-sm leading-5 text-danger' : 'text-sm leading-5 text-muted'}>
        {answer?.message ?? 'Letters, numbers and _ only. Not your real name.'}
      </Text>
      {answer?.suggestions.length ? (
        <View className="gap-2">
          <Text className="text-sm font-semibold text-foreground">Try one of these</Text>
          <View className="flex-row flex-wrap gap-2">
            {answer.suggestions.map((s) => (
              <Pressable key={s} testID={`suggest-${s}`} accessibilityRole="button" accessibilityLabel={`Use ${s}`} onPress={() => setDraft(s)}>
                <View className="rounded-full border border-accent bg-surface px-4 py-2">
                  <Text className="text-sm font-semibold text-foreground">{s}</Text>
                </View>
              </Pressable>
            ))}
          </View>
        </View>
      ) : null}
      <Button testID="save-username" onPress={save} isDisabled={busy || !name || same || answer?.ok === false}>
        {busy ? 'Saving…' : cta}
      </Button>
    </View>
  );
}
