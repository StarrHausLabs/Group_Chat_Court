import { HowItWorks } from '@/features/welcome/components/how-it-works';
import { useWelcomeStore } from '@/features/welcome/store/welcome-store';

/** Shown to every new account, and the first time anyone signs in on a phone. */
export default function WelcomeScreen() {
  const markSeen = useWelcomeStore((s) => s.markSeen);
  return <HowItWorks cta="Start judging" onDone={markSeen} />;
}
