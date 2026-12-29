import { View } from 'react-native';

import { Card } from '@/components/card';
import { Pressable } from '@/components/pressable';
import { Text } from '@/components/text';
import { SerifText } from '@/features/court/components/serif-text';
import type { Scale } from '@/features/court/types/court';

interface ScalePromptProps {
  busy: boolean;
  onPick: (scale: Scale) => void;
}

const OPTIONS: { value: Scale; label: string; hint: string }[] = [
  { value: 'mountain', label: 'Mountain', hint: 'This was a big deal' },
  { value: 'molehill', label: 'Molehill', hint: 'Way overblown' },
];

/** One last question after the final vote. */
export function ScalePrompt({ busy, onPick }: ScalePromptProps) {
  return (
    <Card>
      <SerifText className="text-xl font-bold text-foreground">Mountain or molehill?</SerifText>
      <View className="flex-row gap-3">
        {OPTIONS.map((o) => (
          <View key={o.value} className="flex-1">
            <Pressable testID={`scale-${o.value}`} accessibilityRole="button" accessibilityLabel={o.label} isDisabled={busy} onPress={() => onPick(o.value)}>
              <View className="min-h-16 items-center justify-center gap-1 rounded-xl bg-surface-secondary px-3 py-3">
                <Text className="text-base font-bold text-foreground">{o.label}</Text>
                <Text className="text-xs text-muted">{o.hint}</Text>
              </View>
            </Pressable>
          </View>
        ))}
      </View>
    </Card>
  );
}
