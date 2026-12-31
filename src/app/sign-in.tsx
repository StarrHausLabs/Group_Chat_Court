import { router, useLocalSearchParams } from 'expo-router';
import { Button, Input, Label, TextField } from 'heroui-native';
import { useState } from 'react';
import { View } from 'react-native';
import { Switch } from '@/components/switch';
import { Text } from '@/components/text';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { Pressable, pressHaptic } from '@/components/pressable';
import { Segmented } from '@/components/segmented';
import { MonoText } from '@/features/court/components/mono-text';
import { SerifText } from '@/features/court/components/serif-text';
import { useAuth } from '@/features/auth/auth-context';

const MODES = ['Join the court', 'Sign in'] as const;

export default function SignInScreen() {
  const { signInWithEmail, signUpWithEmail } = useAuth();
  // Someone back from a password reset already has an account.
  const { account } = useLocalSearchParams<{ account?: string }>();
  const [mode, setMode] = useState<(typeof MODES)[number]>(account ? 'Sign in' : 'Join the court');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const isSignUp = mode === 'Join the court';
  const submitLabel = busy ? 'One moment…' : isSignUp ? 'Take my seat' : 'Sign in';

  const submit = async () => {
    pressHaptic();
    setError(null);
    if (!email.includes('@')) return setError('Enter the email you want to use.');
    if (password.length < 8) return setError('Passwords need at least 8 characters.');
    if (isSignUp && !agreed) return setError('Confirm you’re 18 or older and agree to the rules to take your seat.');
    setBusy(true);
    try {
      if (isSignUp) await signUpWithEmail(email.trim(), password);
      else await signInWithEmail(email.trim(), password);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'That didn’t work. Try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAwareScrollView
      className="flex-1 bg-background"
      contentContainerClassName="px-5 pt-safe-offset-12 pb-safe-offset-4 gap-8"
      keyboardShouldPersistTaps="handled">
      <View className="gap-3">
        <MonoText className="text-xs tracking-widest text-guilty">PETTY DRAMA. YOU’RE THE JURY.</MonoText>
        <SerifText className="text-4xl font-bold leading-tight text-foreground">Mountain v. Molehill</SerifText>
        <Text className="text-base leading-6 text-muted">
          Your friends decide who’s guilty. The judge decides what they owe.
        </Text>
      </View>

      <Segmented values={MODES} value={mode} onChange={setMode} />

      <View className="gap-4">
        <TextField>
          <Label>Email</Label>
          <Input
            className="leading-none"
            placeholder="you@example.com"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
            testID="auth-email"
          />
        </TextField>
        <TextField>
          <Label>Password</Label>
          <Input
            className="leading-none"
            placeholder="At least 8 characters"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            testID="auth-password"
          />
        </TextField>
        {isSignUp ? (
          <View className="flex-row items-center gap-3">
            <Switch testID="auth-agree" isSelected={agreed} onSelectedChange={setAgreed} accessibilityLabel="I am 18 or older and agree to the rules and terms" />
            <View className="flex-1 gap-1">
              <Text className="text-sm text-foreground">I’m 18 or older, and I agree to the rules and terms: petty stuff only, no abuse, no targeting real people.</Text>
              <Pressable testID="open-rules" onPress={() => router.push('/rules')}>
                <Text className="text-sm font-semibold text-accent">Read the rules</Text>
              </Pressable>
            </View>
          </View>
        ) : null}
        {error ? <Text className="text-sm text-danger">{error}</Text> : null}
        <Button testID="auth-submit" size="lg" onPress={submit} isDisabled={busy || (isSignUp && !agreed)}>
          {submitLabel}
        </Button>
        {isSignUp ? null : (
          <Pressable testID="forgot-password" accessibilityRole="link" className="self-center p-2" onPress={() => router.push('/forgot-password')}>
            <Text className="text-base font-semibold text-accent underline">Forgot password?</Text>
          </Pressable>
        )}
      </View>

      <Text className="text-xs leading-5 text-muted">
        Jurors stay anonymous. Never name, tag or target real people outside your own circle.
      </Text>
    </KeyboardAwareScrollView>
  );
}
