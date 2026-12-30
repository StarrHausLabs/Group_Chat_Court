import { Button } from 'heroui-native';
import { useState } from 'react';

import { Card } from '@/components/card';
import { pressHaptic } from '@/components/pressable';
import { Text } from '@/components/text';
import { useAuth } from '@/features/auth/auth-context';
import { sendConfirmation } from '@/features/auth/utils/verify-email';

/** On Home until the email is confirmed. Reading is open to everyone; taking part isn't. */
export function ConfirmEmailCard() {
  const { user, fetchUser } = useAuth();
  const [busy, setBusy] = useState(false);
  if (!user || user.emailVerified !== false) return null;

  const run = (work: () => Promise<void>) => async () => {
    pressHaptic();
    setBusy(true);
    await work().catch(() => {});
    setBusy(false);
  };

  return (
    <Card tone="violet">
      <Text testID="confirm-email" className="text-lg font-bold text-foreground">Confirm your email to join the jury</Text>
      <Text className="text-sm leading-5 text-foreground">{`Real people only. Tap the link we sent to ${user.email}.`}</Text>
      <Button testID="email-confirmed" isDisabled={busy} onPress={run(fetchUser)}>
        I confirmed it
      </Button>
      <Button testID="resend-confirmation" variant="secondary" isDisabled={busy} onPress={run(sendConfirmation)}>
        Send it again
      </Button>
    </Card>
  );
}
