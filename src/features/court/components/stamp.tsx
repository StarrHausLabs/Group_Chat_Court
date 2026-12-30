import { Image } from '@/components/image';
import type { Scale } from '@/features/court/types/court';
import { SCALE_LABEL } from '@/features/court/utils/verdicts';

export const STAMP_ART: Record<Scale, number> = {
  mountain: require('../../../../assets/images/stamps/mountain.png'),
  molehill: require('../../../../assets/images/stamps/molehill.png'),
};

/** Widths of the mountain stamp. The molehill stamp is always drawn smaller. */
const WIDTH = { lg: 260, md: 200, sm: 150, tile: 116, xs: 58 } as const;
export const MOLEHILL_SHRINK = 0.74;

export function stampWidth(scale: Scale, size: keyof typeof WIDTH): number {
  return Math.round(WIDTH[size] * (scale === 'molehill' ? MOLEHILL_SHRINK : 1));
}

interface StampProps {
  scale: Scale;
  size: keyof typeof WIDTH;
  testID?: string;
}

/** The jury's mountain-or-molehill stamp, the supplied art exactly as it is. */
export function Stamp({ scale, size, testID }: StampProps) {
  const width = stampWidth(scale, size);
  return (
    <Image
      source={STAMP_ART[scale]}
      style={{ width, height: width / 2 }}
      contentFit="contain"
      testID={testID}
      accessible
      accessibilityLabel={`${SCALE_LABEL[scale]} stamp`}
    />
  );
}
