import { router } from 'expo-router';
import { Button, Input, Label, TextField } from 'heroui-native';
import { useState } from 'react';
import { View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { Card } from '@/components/card';
import { pressHaptic } from '@/components/pressable';
import { Text } from '@/components/text';
import { useSeat } from '@/features/auth/hooks/use-seat';
import { SerifText } from '@/features/court/components/serif-text';
import { APP_SCHEME, authClient } from '@/lib/auth';

export default function ForgotPasswordScreen() {
  const { signedIn, start } = useSeat();
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const send = async () => {
    pressHaptic();
    setError(null);
    if (!email.includes('@')) return setError('Enter the email you signed up with.');
    setBusy(true);
    try {
      const { error: problem } = await authClient.requestPasswordReset({ email: email.trim(), redirectTo: `${APP_SCHEME}://reset-password` });
      if (problem) return setError(problem.status === 429 ? 'That’s a lot of tries. Wait a minute, then try again.' : 'The email didn’t send. Try again.');
      setSent(true);
    } catch {
      setError('You look offline. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAwareScrollView className="flex-1 bg-background" contentContainerClassName="px-5 pt-safe-offset-12 pb-safe-offset-4 gap-6" keyboardShouldPersistTaps="handled">
      <View className="gap-2" testID="forgot-password-screen">
        <SerifText className="text-4xl text-foreground">Forgot your password?</SerifText>
        <Text className="text-base leading-6 text-muted">
          {sent
            ? 'If that email has an account here, a reset link is on its way. Open it on this phone. Check spam if you don’t see it in a few minutes.'
            : 'It happens. We’ll email you a link to make a new one.'}
        </Text>
      </View>
      {sent ? null : (
        <Card>
          <TextField>
            <Label>Email</Label>
            <Input
              className="leading-none"
              testID="reset-email"
              placeholder="you@example.com"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              autoComplete="email"
            />
          </TextField>
          {error ? <Text className="text-sm text-danger">{error}</Text> : null}
          <Button testID="send-reset" onPress={send} isDisabled={busy}>
            {busy ? 'Sending…' : 'Email me a link'}
          </Button>
        </Card>
      )}
      <Button testID="back-to-sign-in" variant="secondary" onPress={() => (pressHaptic(), router.canGoBack() ? router.back() : router.replace(start))}>
        {signedIn ? 'Not now' : 'Back to sign in'}
      </Button>
    </KeyboardAwareScrollView>
  );
}
