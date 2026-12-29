import { DarkTheme, DefaultTheme, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { PreviewBar } from '@/features/style/components/preview-bar';
import { useCourtColors } from '@/features/style/hooks/use-court-colors';
import { useStyleSync } from '@/features/style/hooks/use-style-sync';

/** Paints the chosen (or previewed) theme everywhere, including the system bars and navigation. */
export function StyleRoot({ children }: { children: ReactNode }) {
  useStyleSync();
  const c = useCourtColors();
  const base = c.light ? DefaultTheme : DarkTheme;
  const theme = { ...base, colors: { ...base.colors, background: c.bg, card: c.card, primary: c.gold, text: c.fg } };
  return (
    <ThemeProvider value={theme}>
      <View className="flex-1 bg-background">
        <StatusBar style={c.light ? 'dark' : 'light'} />
        {children}
        <PreviewBar />
      </View>
    </ThemeProvider>
  );
}
