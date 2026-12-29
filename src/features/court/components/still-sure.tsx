import { Button } from 'heroui-native';
import { View } from 'react-native';

import { Card } from '@/components/card';
import { pressHaptic } from '@/components/pressable';
import { Text } from '@/components/text';
import { MonoText } from '@/features/court/components/mono-text';
import { SerifText } from '@/features/court/components/serif-text';
import type { Choice } from '@/features/court/types/court';
import { choiceLabel, type SideNames } from '@/features/court/utils/verdicts';

interface StillSureProps {
  names: SideNames;
  firstVote: Choice;
  busy: boolean;
  onKeep: () => void;
  onFlip: () => void;
}

/** After the other side is revealed: keep the first vote or flip it. */
export function StillSure({ names, firstVote, busy, onKeep, onFlip }: StillSureProps) {
  return (
    <Card>
      <MonoText className="text-xs tracking-widest text-gold">YOUR FIRST VOTE</MonoText>
      <Text className="text-base font-semibold text-foreground">{choiceLabel(firstVote, names)}</Text>
      <SerifText className="text-2xl font-bold text-foreground">Still sure?</SerifText>
      <Text className="text-sm leading-5 text-muted">Now you’ve heard both sides. Only your final vote counts.</Text>
      <View className="flex-row gap-3">
        <View className="flex-1">
          <Button testID="keep-vote" isDisabled={busy} onPress={() => (pressHaptic(), onKeep())}>
            {busy ? 'Sealing…' : 'Keep my vote'}
          </Button>
        </View>
        <View className="flex-1">
          <Button testID="flip-vote" variant="secondary" isDisabled={busy} onPress={() => (pressHaptic(), onFlip())}>
            Flip
          </Button>
        </View>
      </View>
    </Card>
  );
}
