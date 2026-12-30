import { View } from 'react-native';

import { Card } from '@/components/card';
import { Pressable } from '@/components/pressable';
import { Text } from '@/components/text';
import { SerifText } from '@/features/court/components/serif-text';
import { Stamp } from '@/features/court/components/stamp';
import type { Scale } from '@/features/court/types/court';

interface ScalePromptProps {
  busy: boolean;
  onPick: (scale: Scale) => void;
  /** Already inside a card, as on Home. */
  bare?: boolean;
}

const OPTIONS: { value: Scale; label: string; hint: string }[] = [
  { value: 'mountain', label: 'Mountain', hint: 'A big deal' },
  { value: 'molehill', label: 'Molehill', hint: 'Not a big deal' },
];

/** One last call after the final guilt vote. The results stay sealed until it's made. */
export function ScalePrompt({ busy, onPick, bare = false }: ScalePromptProps) {
  const body = (
    <>
      <View className="gap-1">
        <SerifText className="text-2xl font-bold text-foreground">Mountain or molehill?</SerifText>
        <Text className="text-sm leading-5 text-muted">One final call. Make it to see how the jury voted.</Text>
      </View>
      <View className="gap-3">
        {OPTIONS.map((o) => (
          <Pressable
            key={o.value}
            testID={`scale-${o.value}`}
            accessibilityRole="button"
            accessibilityLabel={`${o.label}: ${o.hint}`}
            isDisabled={busy}
            onPress={() => onPick(o.value)}>
            <View className="min-h-24 flex-row items-center justify-between gap-3 rounded-xl border border-border bg-surface-secondary px-4 py-3">
              <View className="flex-1 shrink gap-1">
                <Text numberOfLines={1} adjustsFontSizeToFit className="text-xl font-black uppercase text-foreground">
                  {o.label}
                </Text>
                <Text className="text-sm text-muted">{o.hint}</Text>
              </View>
              <Stamp scale={o.value} size="sm" />
            </View>
          </Pressable>
        ))}
      </View>
    </>
  );
  return bare ? <View className="gap-4">{body}</View> : <Card>{body}</Card>;
}
