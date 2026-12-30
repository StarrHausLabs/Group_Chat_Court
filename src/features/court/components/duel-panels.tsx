import { LinearGradient } from 'expo-linear-gradient';
import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/text';
import { useCourtColors } from '@/features/style/hooks/use-court-colors';
import { InitialDisc } from '@/features/court/components/initial-disc';
import { cn } from '@/lib/cn';

interface DuelPanelsProps {
  sideA: string;
  sideB: string;
  quoteA: string;
  quoteB: string | null;
  /** The Flip: this side stays covered until the first vote. */
  covered?: 'a' | 'b' | null;
  /** Shown in place of the quotes once this person has voted. */
  pctA: number | null;
  pctB: number | null;
}

function Panel({ name, quote, covered, pct, side }: { name: string; quote: string | null; covered: boolean; pct: number | null; side: 'a' | 'b' }) {
  const Court = useCourtColors();
  const gold = side === 'a';
  return (
    <View className={cn('min-h-44 flex-1 gap-3 overflow-hidden rounded-xl border p-3', gold ? 'border-gold-deep' : 'border-violet-deep')}>
      <LinearGradient
        colors={gold ? [Court.goldDeep, Court.card] : [Court.violetDeep, Court.card]}
        start={{ x: 0, y: 0 }}
        end={{ x: 0, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View className="flex-row items-center gap-2">
        <InitialDisc name={name} tone={gold ? 'gold' : 'violet'} size="sm" />
        <Text className="flex-1 text-sm leading-4 font-bold text-foreground" numberOfLines={2}>
          {name}
        </Text>
      </View>
      {covered ? (
        <Text className="text-sm leading-5 text-muted">Their side comes after your first vote.</Text>
      ) : pct === null ? (
        <Text className="text-sm leading-5 text-foreground" numberOfLines={5}>
          {quote ? `“${quote}”` : 'Hasn’t told their side yet.'}
        </Text>
      ) : (
        <View className="flex-1 justify-end gap-1">
          <Text className={cn('font-display text-6xl', gold ? 'text-gold' : 'text-violet')}>{`${pct}%`}</Text>
          <Text className="text-xs font-semibold text-muted">say {name} is guilty</Text>
        </View>
      )}
    </View>
  );
}

/** Side A on gold, side B on violet, always. */
export function DuelPanels({ sideA, sideB, quoteA, quoteB, covered = null, pctA, pctB }: DuelPanelsProps) {
  return (
    <View className="flex-row items-center gap-2">
      <Panel name={sideA} quote={quoteA} covered={covered === 'a'} pct={pctA} side="a" />
      <View className="absolute left-0 right-0 items-center" pointerEvents="none">
        <View className="size-10 items-center justify-center rounded-full border border-border bg-background">
          <Text className="font-display text-base text-foreground">VS</Text>
        </View>
      </View>
      <Panel name={sideB} quote={quoteB} covered={covered === 'b'} pct={pctB} side="b" />
    </View>
  );
}
