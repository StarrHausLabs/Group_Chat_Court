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
  // Keeps the story clear of the VS badge between the panels.
  const inset = gold ? 'pr-3' : 'pl-3';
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
        <Text className="flex-1 text-sm leading-4 font-bold text-foreground" numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
          {name}
        </Text>
      </View>
      {covered ? (
        <Text className={cn('text-sm leading-5 text-muted', inset)}>Their side comes after your first vote.</Text>
      ) : pct === null ? (
        <Text className={cn('text-sm leading-5 text-foreground', inset)} numberOfLines={5}>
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
      <Panel name={sideB} quote={quoteB} covered={covered === 'b'} pct={pctB} side="b" />
      {/* After both panels, so neither one covers half of it. */}
      <View className="absolute left-0 right-0 items-center" pointerEvents="none">
        <View className="size-11 items-center justify-center rounded-full border border-border bg-background">
          <Text className="font-display px-1 text-base text-foreground">VS</Text>
        </View>
      </View>
    </View>
  );
}
