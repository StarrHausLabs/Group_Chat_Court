import { HowItWorks } from '@/features/welcome/components/how-it-works';
import { useWelcomeStore } from '@/features/welcome/store/welcome-store';

/** Shown once per phone, right after signing in. */
export default function WelcomeScreen() {
  const markSeen = useWelcomeStore((s) => s.markSeen);
  return <HowItWorks cta="Start judging" onDone={markSeen} />;
}
