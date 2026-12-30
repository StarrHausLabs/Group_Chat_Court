import Constants from 'expo-constants';
import { Platform, Pressable, ScrollView, Share, StyleSheet, Text, View } from 'react-native';

import { Court } from '@/constants/theme';
import type { Crash } from '@/features/crash/types/crash';

const STACK_LINES = 14;

const top = (text: string) => text.trim().split('\n').slice(0, STACK_LINES).join('\n');

/**
 * Plain React Native on purpose: the theme, fonts or component library may be what broke,
 * so nothing here depends on them.
 */
export function CrashScreen({ crash }: { crash: Crash }) {
  const build = Constants.platform?.ios?.buildNumber ?? Constants.platform?.android?.versionCode ?? '?';
  const details = [
    `${crash.name}: ${crash.message}`,
    `Build ${build}, ${Platform.OS} ${Platform.Version}, ${(crash.after / 1000).toFixed(1)}s after opening, caught by ${crash.caughtBy}`,
    crash.components ? `Inside:\n${top(crash.components)}` : null,
    `Stack:\n${top(crash.stack)}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  return (
    <View style={styles.root} testID="crash-screen">
      <ScrollView contentContainerStyle={styles.content}>
        <Text style={styles.title} accessibilityRole="header">
          The app hit an error
        </Text>
        <Text style={styles.body}>Send this to the app’s owner, then close the app and open it again.</Text>
        <Pressable testID="crash-share" accessibilityRole="button" style={styles.button} onPress={() => Share.share({ message: details }).catch(() => {})}>
          <Text style={styles.buttonText}>Share the error</Text>
        </Pressable>
        <Text selectable style={styles.details}>
          {details}
        </Text>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: Court.bg },
  content: { paddingHorizontal: 20, paddingTop: 80, paddingBottom: 48, gap: 16 },
  title: { color: Court.gold, fontSize: 28, fontWeight: '800' },
  body: { color: Court.white, fontSize: 16, lineHeight: 22 },
  button: { backgroundColor: Court.gold, borderRadius: 999, paddingVertical: 14, alignItems: 'center' },
  buttonText: { color: Court.bg, fontSize: 16, fontWeight: '700' },
  details: { color: Court.white, fontSize: 13, lineHeight: 18 },
});
