import { router } from 'expo-router';

import { HowItWorks } from '@/features/welcome/components/how-it-works';

export default function HowItWorksScreen() {
  return <HowItWorks cta="Got it" onDone={() => router.back()} />;
}
