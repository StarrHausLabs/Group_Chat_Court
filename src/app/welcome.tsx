import { Button } from 'heroui-native';
import { ScrollView } from 'react-native';

import { pressHaptic } from '@/components/pressable';
import { HowItWorks } from '@/features/welcome/components/how-it-works';
import { useWelcomeStore } from '@/features/welcome/store/welcome-store';

/** Shown once per phone, right after signing in. */
export default function WelcomeScreen() {
  const markSeen = useWelcomeStore((s) => s.markSeen);
  return (
    <ScrollView testID="welcome-screen" className="flex-1 bg-background" contentContainerClassName="px-5 pt-safe-offset-6 pb-safe-offset-4 gap-6">
      <HowItWorks />
      <Button testID="welcome-done" size="lg" onPress={() => (pressHaptic(), markSeen())}>
        Start judging
      </Button>
    </ScrollView>
  );
}
