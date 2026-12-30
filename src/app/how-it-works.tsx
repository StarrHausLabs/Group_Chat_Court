import { router } from 'expo-router';
import { Button } from 'heroui-native';
import { ScrollView } from 'react-native';

import { pressHaptic } from '@/components/pressable';
import { HowItWorks } from '@/features/welcome/components/how-it-works';

export default function HowItWorksScreen() {
  return (
    <ScrollView testID="how-it-works-screen" className="flex-1 bg-background" contentContainerClassName="px-5 pt-safe-offset-6 pb-safe-offset-4 gap-6">
      <HowItWorks />
      <Button size="lg" variant="secondary" onPress={() => (pressHaptic(), router.back())}>
        Got it
      </Button>
    </ScrollView>
  );
}
