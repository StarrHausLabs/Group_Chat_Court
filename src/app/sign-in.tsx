import { Button, Input, Label, TextField } from 'heroui-native';
import { useState } from 'react';
import { Text, View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { pressHaptic } from '@/components/pressable';
import { Segmented } from '@/components/segmented';
import { MonoText } from '@/features/court/components/mono-text';
import { SerifText } from '@/features/court/components/serif-text';
import { useAuth } from '@/features/auth/auth-context';

const MODES = ['Join the court', 'Sign in'] as const;

export default function SignInScreen() {
  const { signInWithEmail, signUpWithEmail } = useAuth();
  const [mode, setMode] = useState<(typeof MODES)[number]>('Join the court');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const isSignUp = mode === 'Join the court';
  const submitLabel = busy ? 'One moment…' : isSignUp ? 'Take my seat' : 'Sign in';

  const submit = async () => {
    pressHaptic();
    setError(null);
    if (!email.includes('@')) return setError('Enter the email you want to use.');
    if (password.length < 8) return setError('Passwords need at least 8 characters.');
    if (isSignUp && !name.trim()) return setError('Tell the court what to call you.');
    setBusy(true);
    try {
      if (isSignUp) await signUpWithEmail(email.trim(), password, name.trim());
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
        <MonoText className="text-xs tracking-widest text-guilty">ORDER IN THE CHAT</MonoText>
        <SerifText className="text-4xl font-bold leading-tight text-foreground">The Group Chat Court</SerifText>
        <Text className="text-base leading-6 text-muted">
          Your argument. Your evidence. Our verdict. Friends vote as an anonymous jury, then the judge rules.
        </Text>
      </View>

      <Segmented values={MODES} value={mode} onChange={setMode} />

      <View className="gap-4">
        {isSignUp ? (
          <TextField>
            <Label>Your name</Label>
            <Input className="leading-none" placeholder="First name is fine" value={name} onChangeText={setName} autoComplete="name" />
          </TextField>
        ) : null}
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
        {error ? <Text className="text-sm text-danger">{error}</Text> : null}
        <Button testID="auth-submit" size="lg" onPress={submit} isDisabled={busy}>
          {submitLabel}
        </Button>
      </View>

      <Text className="text-xs leading-5 text-muted">
        Jurors stay anonymous. Never name, tag or target real people outside your own circle.
      </Text>
    </KeyboardAwareScrollView>
  );
}
