import { Button, Input, Label, TextField } from 'heroui-native';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { Pressable, pressHaptic } from '@/components/pressable';
import { Text } from '@/components/text';
import { useUsernameStore } from '@/features/username/store/username-store';
import type { UsernameCheck } from '@/features/username/types/username';

const MAX = 20;
const PAUSE_MS = 450;
/** Space a screen keeps under the focused field, so the answer, the suggestions and the button stay above the keyboard. */
export const FORM_ROOM = 310;
const UNCHECKED: UsernameCheck = { ok: false, retry: true, message: 'We couldn’t check that one. Look at your connection, or try saving it anyway.', suggestions: [] };

interface UsernameFormProps {
  cta: string;
  onSaved?: () => void;
}

/** Picks a username. Checks while they type whether it's free, and offers close ones when it isn't. */
export function UsernameForm({ cta, onSaved }: UsernameFormProps) {
  const current = useUsernameStore((s) => s.name);
  // Null until they type, so a name that loads late still fills the field.
  const [draft, setDraft] = useState<string | null>(null);
  const [checked, setChecked] = useState<{ name: string; result: UsernameCheck } | null>(null);
  const [busy, setBusy] = useState(false);
  const value = draft ?? current ?? '';
  const name = value.trim();
  const same = name === current;
  const answer = !same && checked?.name === name ? checked.result : null;
  const checking = Boolean(name) && !same && !answer;

  useEffect(() => {
    if (!name || same) return;
    let live = true;
    const timer = setTimeout(async () => {
      const result = await useUsernameStore.getState().check(name).catch(() => UNCHECKED);
      if (live) setChecked({ name, result });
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
    if (problem) return setChecked({ name, result: problem });
    setDraft(null);
    onSaved?.();
  };

  const note = () => {
    if (busy) return { text: 'Saving…', tone: 'text-muted' };
    if (checking) return { text: 'Checking…', tone: 'text-muted' };
    if (!answer) return { text: 'Letters, numbers and _ only. Not your real name.', tone: 'text-muted' };
    return { text: answer.message, tone: answer.ok ? 'font-semibold text-success' : 'text-danger' };
  };
  const { text, tone } = note();

  return (
    <View className="gap-3">
      <TextField>
        <Label>Username</Label>
        <Input
          className="leading-none"
          testID="username"
          placeholder="FryThief"
          value={value}
          onChangeText={setDraft}
          maxLength={MAX}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="done"
        />
      </TextField>
      <Text testID="username-note" accessibilityLiveRegion="polite" className={`text-sm leading-5 ${tone}`}>
        {text}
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
      <Button testID="save-username" onPress={save} isDisabled={busy || !name || same || checking || (answer?.ok === false && !answer.retry)}>
        {busy ? 'Saving…' : cta}
      </Button>
    </View>
  );
}
