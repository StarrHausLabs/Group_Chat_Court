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
  /** Already inside a card, as on Home: side by side, so both choices clear the tab bar. */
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
      <View className={bare ? 'flex-row gap-3' : 'gap-3'}>
        {OPTIONS.map((o) => (
          <Pressable
            key={o.value}
            className={bare ? 'flex-1' : undefined}
            testID={`scale-${o.value}`}
            accessibilityRole="button"
            accessibilityLabel={`${o.label}: ${o.hint}`}
            isDisabled={busy}
            onPress={() => onPick(o.value)}>
            <View
              className={`rounded-xl border border-border bg-surface-secondary ${bare ? 'gap-2 p-3' : 'min-h-24 flex-row items-center justify-between gap-3 px-4 py-3'}`}>
              {bare ? (
                <View className="h-16 items-center justify-center">
                  <Stamp scale={o.value} size="tile" />
                </View>
              ) : null}
              <View className={bare ? 'gap-1' : 'flex-1 shrink gap-1'}>
                <Text numberOfLines={1} adjustsFontSizeToFit className="text-xl font-black uppercase text-foreground">
                  {o.label}
                </Text>
                <Text className="text-sm text-muted">{o.hint}</Text>
              </View>
              {bare ? null : <Stamp scale={o.value} size="sm" />}
            </View>
          </Pressable>
        ))}
      </View>
    </>
  );
  return bare ? <View className="gap-4">{body}</View> : <Card>{body}</Card>;
}
