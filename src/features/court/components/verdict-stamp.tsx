import { useEffect } from 'react';
import { Text } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { Presets } from 'react-native-pulsar';

import type { Ruling } from '@/features/court/types/court';
import { RULING_STAMP } from '@/features/court/utils/verdicts';
import { cn } from '@/lib/cn';
import { durations, timing } from '@/lib/motion';

const BORDER: Record<Ruling, string> = {
  guilty: 'border-guilty',
  not_guilty: 'border-innocent',
  both: 'border-split',
  dismissed: 'border-muted',
};

const INK: Record<Ruling, string> = {
  guilty: 'text-guilty',
  not_guilty: 'text-innocent',
  both: 'text-split',
  dismissed: 'text-muted',
};

interface VerdictStampProps {
  ruling: Ruling;
  animate: boolean;
  onLanded?: () => void;
}

export function VerdictStamp({ ruling, animate, onLanded }: VerdictStampProps) {
  const reduced = useReducedMotion();
  const play = animate && !reduced;
  const scale = useSharedValue(play ? 1.6 : 1);
  const opacity = useSharedValue(play ? 0 : 1);
  const rotate = useSharedValue(play ? -14 : -6);

  useEffect(() => {
    if (!animate) return;
    if (play) {
      scale.set(withTiming(1, timing.enter));
      opacity.set(withTiming(1, timing.enter));
      rotate.set(withTiming(-6, timing.enter));
    }
    const land = setTimeout(
      () => {
        Presets.System.impactHeavy();
        onLanded?.();
      },
      play ? durations.base : 0,
    );
    const success = setTimeout(() => Presets.System.notificationSuccess(), (play ? durations.base : 0) + durations.fast);
    return () => {
      clearTimeout(land);
      clearTimeout(success);
    };
  }, [animate, play, scale, opacity, rotate, onLanded]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.get(),
    transform: [{ scale: scale.get() }, { rotate: `${rotate.get()}deg` }],
  }));

  return (
    <Animated.View style={style} className={cn('self-center rounded-lg border-4 px-5 py-2', BORDER[ruling])}>
      <Text className={cn('text-3xl font-black tracking-widest', INK[ruling])}>{RULING_STAMP[ruling]}</Text>
    </Animated.View>
  );
}
