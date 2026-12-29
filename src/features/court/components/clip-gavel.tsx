import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Line, Rect } from 'react-native-svg';

import { Court } from '@/constants/theme';
import type { GavelPose } from '@/features/court/types/clip';
import { timing } from '@/lib/motion';

const W = 220;
const H = 150;
const ANGLE: Record<GavelPose, number> = { up: -42, mid: -18, down: 0 };

interface ClipGavelProps {
  pose: GavelPose;
  /** Live playback tweens between poses. Export frames are drawn still. */
  live?: boolean;
}

/** The verdict clip's gavel in gold and violet, swinging from the end of its handle onto a block. */
export function ClipGavel({ pose, live }: ClipGavelProps) {
  const angle = useSharedValue(ANGLE[pose]);

  useEffect(() => {
    // Down is the slam: it accelerates in. Lifting eases out.
    if (live) angle.set(withTiming(ANGLE[pose], pose === 'down' ? timing.exit : timing.enter));
    else angle.set(ANGLE[pose]);
  }, [pose, live, angle]);

  const swing = useAnimatedStyle(() => ({ transform: [{ rotate: `${angle.get()}deg` }] }));
  const down = pose === 'down';

  return (
    <View style={{ width: W, height: H }}>
      {down ? (
        <Svg width={W} height={H} style={{ position: 'absolute' }}>
          <Line x1={20} y1={128} x2={2} y2={112} stroke={Court.gold} strokeWidth={4} strokeLinecap="round" />
          <Line x1={44} y1={120} x2={40} y2={98} stroke={Court.gold} strokeWidth={4} strokeLinecap="round" />
          <Line x1={98} y1={128} x2={118} y2={112} stroke={Court.gold} strokeWidth={4} strokeLinecap="round" />
          <Line x1={74} y1={120} x2={80} y2={98} stroke={Court.violet} strokeWidth={4} strokeLinecap="round" />
        </Svg>
      ) : null}
      <Svg width={W} height={H} style={{ position: 'absolute' }}>
        <Rect x={4} y={130} width={112} height={16} rx={5} fill={Court.violetDeep} stroke={Court.gold} strokeWidth={2} />
      </Svg>
      <Animated.View style={[{ position: 'absolute', left: 0, top: 0, width: W, height: 130, transformOrigin: 'right center' }, swing]}>
        <Svg width={W} height={130}>
          <Rect x={96} y={58} width={120} height={18} rx={9} fill={Court.violet} />
          <Rect x={200} y={58} width={16} height={18} rx={8} fill={Court.gold} />
          <Rect x={24} y={20} width={72} height={110} rx={14} fill={Court.gold} />
          <Rect x={24} y={36} width={72} height={10} fill={Court.violetMid} />
          <Rect x={24} y={104} width={72} height={10} fill={Court.violetMid} />
          <Rect x={34} y={20} width={8} height={110} fill={Court.goldDeep} opacity={0.25} />
        </Svg>
      </Animated.View>
    </View>
  );
}
