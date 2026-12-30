import { View } from 'react-native';
import { ScopedTheme } from 'uniwind';

import { Text } from '@/components/text';

/** A theme's own background, side colors and type, whatever theme is on. */
export function ThemeSwatch({ theme }: { theme: 'light' | 'dark' | 'drama' | 'midnight' | 'soft' }) {
  return (
    <ScopedTheme theme={theme}>
      <View className="flex-row items-center gap-1 rounded-xl border border-border bg-background p-3" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <View className="size-6 rounded-full bg-gold" />
        <View className="size-6 rounded-full bg-violet" />
        <Text className="font-display text-xl text-foreground">Aa</Text>
      </View>
    </ScopedTheme>
  );
}
