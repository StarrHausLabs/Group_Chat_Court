import { Button } from 'heroui-native';

import { pressHaptic } from '@/components/pressable';
import { Text } from '@/components/text';

interface InfoAskProps {
  asked: boolean;
  busy: boolean;
  onAsk: () => void;
}

export function InfoAsk({ asked, busy, onAsk }: InfoAskProps) {
  if (asked) {
    return (
      <Text testID="info-asked" className="text-center text-sm leading-5 text-muted">
        You asked both sides for more info. You can still vote any time.
      </Text>
    );
  }
  return (
    <Button testID="ask-info" variant="secondary" onPress={() => (pressHaptic(), onAsk())} isDisabled={busy}>
      Something’s missing: need more info
    </Button>
  );
}
