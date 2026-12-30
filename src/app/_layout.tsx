// First, so it is listening before anything else loads.
import '@/features/crash/store/crash-store';
import '@/global.css';

import Constants from 'expo-constants';
import { BarlowCondensed_800ExtraBold_Italic } from '@expo-google-fonts/barlow-condensed';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from '@expo-google-fonts/plus-jakarta-sans';
import { useFonts } from 'expo-font';
import { useEffect } from 'react';
import { Appearance } from 'react-native';
import { Stack } from 'expo-router';
import { HeroUINativeProvider } from 'heroui-native';
import { Uniwind } from 'uniwind';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { KeyboardProvider } from 'react-native-keyboard-controller';
import { Newly } from '@newly/sdk-react-native';

import { OptionSheet } from '@/components/option-sheet';
import { CrashGate } from '@/features/crash/components/crash-gate';
import { AuthProvider, useAuth } from '@/features/auth/auth-context';
import { usePendingLink } from '@/features/court/hooks/use-pending-link';
import { NotificationProvider } from '@/features/notifications/notification-provider';
import { hideExpoDeveloperUi } from '@/lib/dev-menu';
import generatedAnalytics from '@/lib/newly-analytics.json';
import { useStyleStore } from '@/features/style/store/style-store';
import { uniwindTheme } from '@/features/style/utils/catalog';
import { useUsernameStore } from '@/features/username/store/username-store';
import { useWelcomeStore } from '@/features/welcome/store/welcome-store';
import { StyleRoot } from '@/features/style/components/style-root';

type NewlyAnalyticsExtra = {
  newlyAnalyticsEnabled?: unknown;
  newlyAnalyticsSamplingRate?: unknown;
  newlyApiUrl?: unknown;
  newlyIngestKey?: unknown;
};

// Newly writes this project's own analytics settings into src/lib/newly-analytics.json,
// which ships empty. They are deliberately NOT in app.json `expo.extra`: everything under
// `extra` is a native input, so a per-project value there gives the project its own
// fingerprint and costs it a full native build instead of the shared pre-built shell.
// Projects scaffolded before the move still carry the four keys in `extra`, so that stays
// the fallback.
const generated = generatedAnalytics as {
  ingestKey?: string;
  apiUrl?: string;
  enabled?: boolean;
  samplingRate?: number | null;
};
const analyticsExtra = (Constants.expoConfig?.extra ?? {}) as NewlyAnalyticsExtra;
const analytics = generated.ingestKey
  ? {
      ingestKey: generated.ingestKey,
      apiUrl: generated.apiUrl,
      enabled: generated.enabled,
      sampling: generated.samplingRate,
    }
  : {
      ingestKey: analyticsExtra.newlyIngestKey,
      apiUrl: analyticsExtra.newlyApiUrl,
      enabled: analyticsExtra.newlyAnalyticsEnabled,
      sampling: analyticsExtra.newlyAnalyticsSamplingRate,
    };

const newlyIngestKey = typeof analytics.ingestKey === 'string' ? analytics.ingestKey : '';
const newlyApiUrl = typeof analytics.apiUrl === 'string' ? analytics.apiUrl : '';
const newlyAnalyticsSampling = typeof analytics.sampling === 'number' ? analytics.sampling : undefined;

// Expo's floating gear and developer menu belong to whoever is debugging Expo, not to
// the person looking at their own app. See src/lib/dev-menu.ts for why this is JS and
// not an app.json plugin option.
hideExpoDeveloperUi();

// Painted before the first frame, so a saved look never flashes the wrong one. StyleRoot keeps it
// up to date from here.
const saved = useStyleStore.getState();
Uniwind.setTheme(uniwindTheme(saved.theme, saved.courtHours, Appearance.getColorScheme() === 'dark'));

if (analytics.enabled !== false && newlyIngestKey && newlyApiUrl) {
  Newly.init({
    ingestKey: newlyIngestKey,
    apiUrl: newlyApiUrl,
    sampling: newlyAnalyticsSampling,
  });
}

// Color scheme is driven by app.json `userInterfaceStyle` (automatic / light / dark) —
// set by the design system at lock time. Uniwind follows the system color scheme by
// default (adaptive themes), so the HeroUI/Uniwind design tokens switch light/dark on
// their own; we only mirror it into React Navigation's theme here.
//
// KeyboardProvider (react-native-keyboard-controller) is mounted once at the root so any
// screen can use KeyboardAwareScrollView / keyboard hooks for proper form handling — this
// is the keyboard library the design system mandates over RN's KeyboardAvoidingView. It is
// pre-baked into the scaffold (along with MMKV for persistence and Skia for charts) so the
// native module set is fixed up front and screen work hot-reloads without a native rebuild.
export default function RootLayout() {
  return (
    <CrashGate>
      <App />
    </CrashGate>
  );
}

function App() {
  const [fontsLoaded] = useFonts({
    BarlowCondensed_800ExtraBold_Italic,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });
  if (!fontsLoaded) return null;
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <KeyboardProvider>
        <HeroUINativeProvider>
          <AuthProvider>
            <NotificationProvider>
              <StyleRoot>
                <RootStack />
                <OptionSheet />
              </StyleRoot>
            </NotificationProvider>
          </AuthProvider>
        </HeroUINativeProvider>
      </KeyboardProvider>
    </GestureHandlerRootView>
  );
}

function RootStack() {
  const { user, loading } = useAuth();
  if (loading) return null;
  return <Screens signedIn={!!user} />;
}

function Screens({ signedIn }: { signedIn: boolean }) {
  const status = useUsernameStore((s) => s.status);
  useEffect(() => {
    // Unreachable: they carry on, and it's checked again next time.
    if (signedIn) useUsernameStore.getState().load().catch(() => {});
  }, [signedIn]);
  const welcomed = useWelcomeStore((s) => s.seen);
  const needsWelcome = signedIn && !welcomed;
  const needsName = signedIn && welcomed && status === 'needed';
  const ready = signedIn && !needsWelcome && !needsName;
  // A friend's link waits until they have a seat and a name.
  usePendingLink(ready);
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Protected guard={needsWelcome}>
        <Stack.Screen name="welcome" />
      </Stack.Protected>
      <Stack.Protected guard={needsName}>
        <Stack.Screen name="username" />
      </Stack.Protected>
      <Stack.Protected guard={ready}>
        <Stack.Screen name="(tabs)" />
        <Stack.Screen name="case/[id]" />
        <Stack.Screen name="file-case" options={{ presentation: 'modal' }} />
        <Stack.Screen name="join/[code]" />
        <Stack.Screen name="claim/[key]" />
        <Stack.Screen name="judges" options={{ presentation: 'modal' }} />
        <Stack.Screen name="avatar" options={{ presentation: 'modal' }} />
        <Stack.Screen name="ad-free" options={{ presentation: 'modal' }} />
        <Stack.Screen name="moderation" />
        <Stack.Screen name="access/invite" />
        <Stack.Screen name="style-shop" />
        <Stack.Screen name="notifications" />
      </Stack.Protected>
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="sign-in" />
        <Stack.Screen name="forgot-password" />
      </Stack.Protected>
      <Stack.Screen name="reset-password" />
      <Stack.Screen name="how-it-works" options={{ presentation: 'modal' }} />
      <Stack.Screen name="rules" options={{ presentation: 'modal' }} />
      <Stack.Screen name="support" options={{ presentation: 'modal' }} />
      <Stack.Screen name="legal" options={{ presentation: 'modal' }} />
    </Stack>
  );
}
