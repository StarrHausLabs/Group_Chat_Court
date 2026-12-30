import { router } from 'expo-router';
import { Button, Input, Label, TextField } from 'heroui-native';
import { View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { Card } from '@/components/card';
import { pressHaptic } from '@/components/pressable';
import { Text } from '@/components/text';
import { useInviteScreen } from '@/features/access/hooks/use-invite-screen';
import { ConfirmEmailCard } from '@/features/auth/components/confirm-email-card';
import { SerifText } from '@/features/court/components/serif-text';

/** Where the link in an admin invite email lands. The server decides who may accept it. */
export default function AdminInviteScreen() {
  const s = useInviteScreen();

  if (s.accepted) {
    return (
      <View testID="invite-accepted" className="flex-1 gap-6 bg-background px-5 pt-safe-offset-12 pb-safe-offset-4">
        <View className="gap-2">
          <SerifText className="text-4xl text-foreground">You’re an admin</SerifText>
          <Text className="text-base leading-6 text-muted">The review queue, appeals and switches are in Profile, under Admin.</Text>
        </View>
        <Button testID="open-admin" onPress={() => (pressHaptic(), router.replace('/moderation'))}>
          Open Admin
        </Button>
        <Button variant="secondary" onPress={() => (pressHaptic(), s.leave())}>
          Done
        </Button>
      </View>
    );
  }

  return (
    <KeyboardAwareScrollView className="flex-1 bg-background" contentContainerClassName="px-5 pt-safe-offset-12 pb-safe-offset-4 gap-6" keyboardShouldPersistTaps="handled">
      <View className="gap-2">
        <SerifText className="text-4xl text-foreground">Accept admin invite</SerifText>
        <Text className="text-base leading-6 text-muted">
          {s.fromLink ? 'Your invite is ready. It only works for the email address it was sent to.' : 'Paste the link from your invite email. It only works for the address it was sent to.'}
        </Text>
      </View>
      <ConfirmEmailCard />
      <Card>
        <Text testID="invite-account" className="text-sm leading-5 text-foreground">{`You’re signed in as ${s.email}.`}</Text>
        {s.fromLink ? null : (
          <TextField>
            <Label>Invite link</Label>
            <Input
              className="leading-none"
              testID="invite-link"
              placeholder="https://…"
              value={s.pasted}
              onChangeText={s.setPasted}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
            />
          </TextField>
        )}
        {s.error ? <Text testID="invite-error" className="text-sm text-danger">{s.error}</Text> : null}
        <Button testID="accept-invite" isDisabled={s.busy} onPress={() => (pressHaptic(), s.accept())}>
          {s.busy ? 'Accepting…' : 'Accept invite'}
        </Button>
      </Card>
      <Button testID="invite-not-now" variant="secondary" onPress={() => (pressHaptic(), s.leave())}>
        Not now
      </Button>
    </KeyboardAwareScrollView>
  );
}
