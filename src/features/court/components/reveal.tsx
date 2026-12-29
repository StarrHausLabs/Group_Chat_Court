import type { ReactNode } from 'react';
import Animated, { FadeInDown, ReduceMotion } from 'react-native-reanimated';

import { MonoText } from '@/features/court/components/mono-text';
import { durations, easings } from '@/lib/motion';

// The Flip's turn: a stamp first, then the hidden story slides up under it. System Reduce Motion skips both.
const stamp = FadeInDown.duration(durations.base).easing(easings.enter).reduceMotion(ReduceMotion.System);
const story = FadeInDown.duration(durations.gentle).easing(easings.enter).delay(durations.base).reduceMotion(ReduceMotion.System);

export function Reveal({ children }: { children: ReactNode }) {
  return (
    <Animated.View className="gap-3">
      <Animated.View entering={stamp}>
        <MonoText testID="flip-reveal" className="text-center text-sm font-bold tracking-widest text-gold">
          BUT WAIT. HERE’S THE OTHER SIDE.
        </MonoText>
      </Animated.View>
      <Animated.View entering={story}>{children}</Animated.View>
    </Animated.View>
  );
}
