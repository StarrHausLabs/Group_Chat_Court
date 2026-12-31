import { router, useLocalSearchParams } from 'expo-router';
import { Button, Input, Label, TextField } from 'heroui-native';
import { useState } from 'react';
import { View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { Card } from '@/components/card';
import { pressHaptic } from '@/components/pressable';
import { Text } from '@/components/text';
import { useSeat } from '@/features/auth/hooks/use-seat';
import { SerifText } from '@/features/court/components/serif-text';
import { authClient } from '@/lib/auth';

const EXPIRED = 'This link has expired or was already used. Ask for a new one.';

/** Where the emailed link opens. The link carries a one-time token, or an error once it's too old. */
export default function ResetPasswordScreen() {
  const { token, error: linkError } = useLocalSearchParams<{ token?: string; error?: string }>();
  const { signedIn, start } = useSeat();
  const [password, setPassword] = useState('');
  const [again, setAgain] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const usable = Boolean(token) && !linkError;

  const save = async () => {
    pressHaptic();
    setError(null);
    if (password.length < 8) return setError('Passwords need at least 8 characters.');
    if (password !== again) return setError('Those two don’t match.');
    setBusy(true);
    try {
      const { error: problem } = await authClient.resetPassword({ newPassword: password, token });
      if (problem) return setError(problem.status === 400 ? EXPIRED : 'That didn’t save. Try again.');
      setDone(true);
    } catch {
      setError('You look offline. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAwareScrollView className="flex-1 bg-background" contentContainerClassName="px-5 pt-safe-offset-12 pb-safe-offset-4 gap-6" keyboardShouldPersistTaps="handled">
      <View className="gap-2" testID="reset-password-screen">
        <SerifText className="text-4xl text-foreground">{done ? 'You’re all set' : 'Make a new password'}</SerifText>
        <Text className="text-base leading-6 text-muted">
          {done ? 'Your new password is saved. Use it to sign in.' : usable ? 'At least 8 characters. Something you haven’t used before is best.' : EXPIRED}
        </Text>
      </View>
      {usable && !done ? (
        <Card>
          <TextField>
            <Label>New password</Label>
            <Input className="leading-none" testID="new-password" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" />
          </TextField>
          <TextField>
            <Label>Type it again</Label>
            <Input className="leading-none" testID="new-password-again" value={again} onChangeText={setAgain} secureTextEntry autoComplete="new-password" />
          </TextField>
          {error ? <Text className="text-sm text-danger">{error}</Text> : null}
          <Button testID="save-password" onPress={save} isDisabled={busy}>
            {busy ? 'Saving…' : 'Save my password'}
          </Button>
        </Card>
      ) : null}
      {usable && !done ? null : (
        <Button testID="reset-done" onPress={() => (pressHaptic(), router.replace(done ? start : '/forgot-password'))}>
          {done ? (signedIn ? 'Continue' : 'Sign in') : 'Email me a new link'}
        </Button>
      )}
    </KeyboardAwareScrollView>
  );
}
