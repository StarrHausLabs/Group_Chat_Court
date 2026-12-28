import { Button } from 'heroui-native';
import { View } from 'react-native';
import { Text } from '@/components/text';

import { Card } from '@/components/card';
import { pressHaptic } from '@/components/pressable';
import { MonoText } from '@/features/court/components/mono-text';
import { SerifText } from '@/features/court/components/serif-text';
import type { CourtCase } from '@/features/court/types/court';
import { duration, isClosed } from '@/features/court/utils/deadline';

interface SummonsCardProps {
  courtCase: CourtCase;
  now: number;
  busy: boolean;
  copied: boolean;
  onSend: () => void;
  onCopy: () => void;
  onContinue: () => void;
  onCancel: () => void;
}

/** What the filer sees until the other side answers. */
export function SummonsCard({ courtCase, now, busy, copied, onSend, onCopy, onContinue, onCancel }: SummonsCardProps) {
  const summons = courtCase.summons;
  if (!summons) return null;
  const waiting = summons.status === 'pending' && !isClosed(summons.expiresAt, now);
  return (
    <View className="gap-4">
      {courtCase.privateLock ? (
        <Card>
          <Text className="text-base text-foreground">{courtCase.sideB} asked to keep this private, so it can’t be made public.</Text>
        </Card>
      ) : null}
      <Card>
        {waiting ? (
          <>
            <SerifText className="text-xl font-semibold text-foreground">Waiting on the other side</SerifText>
            <MonoText className="text-sm font-bold text-guilty">{duration(summons.expiresAt, now)} left to answer</MonoText>
            <Text className="text-sm leading-5 text-muted">
              Send {courtCase.sideB} the summons. They can answer on the web, without the app. Your story stays sealed until theirs is in, then both open
              together and voting starts.
            </Text>
            <Button testID="send-summons" onPress={() => (pressHaptic(), onSend())}>
              Send the summons
            </Button>
            <Button testID="copy-summons" variant="secondary" onPress={() => (pressHaptic(), onCopy())}>
              {copied ? 'Link copied' : 'Copy the link'}
            </Button>
          </>
        ) : (
          <>
            <SerifText className="text-xl font-semibold text-foreground">
              {summons.status === 'declined' ? `${courtCase.sideB} declined` : 'Time ran out'}
            </SerifText>
            <Text className="text-sm leading-5 text-muted">
              You can go on with your side alone. The case is marked “One Side Only” and the judge goes easier.
            </Text>
            <Button testID="continue-one-side" onPress={() => (pressHaptic(), onContinue())} isDisabled={busy}>
              Continue with one side
            </Button>
          </>
        )}
        <Button variant="ghost" onPress={() => (pressHaptic(), onCancel())} isDisabled={busy}>
          Cancel this case
        </Button>
      </Card>
    </View>
  );
}
