import { router } from 'expo-router';
import { Button } from 'heroui-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Pressable, pressHaptic } from '@/components/pressable';
import { Text } from '@/components/text';
import { useCourtColors } from '@/features/style/hooks/use-court-colors';
import type { Choice } from '@/features/court/types/court';
import { choiceLabel, type SideNames } from '@/features/court/utils/verdicts';
import { cn } from '@/lib/cn';

const FILL: Record<Choice, string> = {
  side_a: 'bg-gold',
  side_b: 'bg-violet',
  both: 'bg-surface-secondary',
  no_one: 'bg-surface-secondary',
};

const INK: Record<Choice, string> = {
  side_a: 'text-gold-ink',
  side_b: 'text-violet-ink',
  both: 'text-foreground',
  no_one: 'text-foreground',
};

interface VoteGridProps {
  names: SideNames;
  onVote: (choice: Choice) => void;
  busy: boolean;
  /** The confirm button's words, e.g. for The Flip's first vote. */
  cta?: string;
  note?: string;
}

function label(c: Choice, names: SideNames): string {
  if (c === 'both') return 'Both guilty';
  if (c === 'no_one') return 'Misunderstanding';
  return choiceLabel(c, names);
}

/** Pick, then confirm: a vote can't be changed. */
export function VoteGrid({ names, onVote, busy, cta = 'Cast my final vote', note = 'One vote, no changes. The jury’s split shows once yours is in.' }: VoteGridProps) {
  const [picked, setPicked] = useState<Choice | null>(null);
  const colors = useCourtColors();
  const GLOW: Partial<Record<Choice, string>> = { side_a: colors.goldGlow, side_b: colors.violetGlow };
  const someone = picked !== null;

  const option = (c: Choice, tall: boolean) => {
    const dim = someone && picked !== c;
    return (
      <View key={c} className="flex-1">
        <Pressable
          testID={`vote-${c.replace('_', '-')}`}
          accessibilityRole="radio"
          accessibilityState={{ checked: picked === c }}
          accessibilityLabel={choiceLabel(c, names)}
          isDisabled={busy}
          onPress={() => setPicked(c)}>
          <View
            className={cn(
              'items-center justify-center rounded-xl px-3',
              tall ? 'min-h-14' : 'min-h-11',
              FILL[c],
              picked === c ? 'border-2 border-foreground' : 'border-2 border-transparent',
              dim ? 'opacity-40' : 'opacity-100',
            )}
            style={picked === c && GLOW[c] ? { boxShadow: GLOW[c] } : undefined}>
            <Text className={cn('text-center font-bold', tall ? 'text-base' : 'text-sm', INK[c])} numberOfLines={2}>
              {label(c, names)}
            </Text>
          </View>
        </Pressable>
      </View>
    );
  };

  return (
    <View className="gap-3">
      <View className="flex-row gap-3">{(['side_a', 'side_b'] as Choice[]).map((c) => option(c, true))}</View>
      <View className="flex-row gap-3">{(['both', 'no_one'] as Choice[]).map((c) => option(c, false))}</View>
      {someone ? (
        <Button testID="cast-vote" isDisabled={busy} onPress={() => (pressHaptic(), picked ? onVote(picked) : null)}>
          {busy ? 'Sealing your ballot…' : cta}
        </Button>
      ) : null}
      <Text className="px-1 text-center text-xs text-muted">{note}</Text>
      <Pressable testID="how-votes-count" accessibilityRole="link" onPress={() => router.push('/rules?part=votes')}>
        <Text className="text-center text-xs font-semibold text-foreground underline">How votes are counted</Text>
      </Pressable>
    </View>
  );
}
