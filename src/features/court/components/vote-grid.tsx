import { Button } from 'heroui-native';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Pressable, pressHaptic } from '@/components/pressable';
import type { Choice } from '@/features/court/types/court';
import { choiceLabel, type SideNames } from '@/features/court/utils/verdicts';
import { cn } from '@/lib/cn';

const EDGE: Record<Choice, string> = {
  side_a: 'border-guilty',
  side_b: 'border-accent',
  both: 'border-split',
  no_one: 'border-innocent',
};

const INK: Record<Choice, string> = {
  side_a: 'text-guilty',
  side_b: 'text-accent',
  both: 'text-split',
  no_one: 'text-innocent',
};

const HINT: Record<Choice, string> = {
  side_a: 'They’re in the wrong',
  side_b: 'They’re in the wrong',
  both: 'Everyone’s to blame',
  no_one: 'A misunderstanding',
};

const ROWS: Choice[][] = [
  ['side_a', 'side_b'],
  ['both', 'no_one'],
];

interface VoteGridProps {
  names: SideNames;
  onVote: (choice: Choice) => void;
  busy: boolean;
}

/** Pick, then confirm: a vote can't be changed. */
export function VoteGrid({ names, onVote, busy }: VoteGridProps) {
  const [picked, setPicked] = useState<Choice | null>(null);
  return (
    <View className="gap-3">
      {ROWS.map((row) => (
        <View key={row[0]} className="flex-row gap-3">
          {row.map((c) => (
            <View key={c} className="flex-1">
              <Pressable
                className="flex-1"
                testID={`vote-${c.replace('_', '-')}`}
                accessibilityRole="radio"
                accessibilityState={{ checked: picked === c }}
                accessibilityLabel={choiceLabel(c, names)}
                isDisabled={busy}
                onPress={() => setPicked(c)}>
                <View className={cn('min-h-24 flex-1 justify-center gap-1 rounded-xl border-2 p-4', EDGE[c], picked === c ? 'bg-surface-tertiary' : 'bg-surface')}>
                  <Text className={cn('text-base font-black', INK[c])}>{choiceLabel(c, names)}</Text>
                  <Text className="text-xs text-muted">{HINT[c]}</Text>
                </View>
              </Pressable>
            </View>
          ))}
        </View>
      ))}
      <Button testID="cast-vote" isDisabled={!picked || busy} onPress={() => (pressHaptic(), picked && onVote(picked))}>
        {busy ? 'Sealing your ballot…' : 'Cast my final vote'}
      </Button>
      <Text className="px-1 text-sm text-muted">One vote, no changes. You’ll see how everyone else voted once yours is in.</Text>
    </View>
  );
}
