import { Canvas, LinearGradient, RoundedRect, vec } from '@shopify/react-native-skia';

import { Court } from '@/constants/theme';
import { useCourtColors } from '@/features/style/hooks/use-court-colors';

const W = 120;
const H = 96;

/** A plain drawn gavel and its sound block, head on the left, handle to the right. */
export function Gavel() {
  const { gold } = useCourtColors();
  return (
    <Canvas style={{ width: W, height: H }}>
      <RoundedRect x={46} y={34} width={70} height={10} r={5}>
        <LinearGradient start={vec(0, 34)} end={vec(0, 44)} colors={[Court.woodLight, Court.woodDark]} />
      </RoundedRect>
      <RoundedRect x={14} y={14} width={34} height={50} r={6}>
        <LinearGradient start={vec(14, 0)} end={vec(48, 0)} colors={[Court.woodLight, Court.wood, Court.woodDark]} />
      </RoundedRect>
      <RoundedRect x={14} y={22} width={34} height={5} r={1} color={gold} />
      <RoundedRect x={14} y={51} width={34} height={5} r={1} color={gold} />
    </Canvas>
  );
}

export function SoundBlock() {
  return (
    <Canvas style={{ width: 72, height: 14 }}>
      <RoundedRect x={0} y={0} width={72} height={14} r={4}>
        <LinearGradient start={vec(0, 0)} end={vec(0, 14)} colors={[Court.wood, Court.woodDark]} />
      </RoundedRect>
    </Canvas>
  );
}
