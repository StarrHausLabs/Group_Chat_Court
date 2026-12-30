import { Switch as HeroSwitch } from 'heroui-native';
import type { ComponentProps } from 'react';

import { useCourtColors } from '@/features/style/hooks/use-court-colors';

type SwitchProps = Omit<ComponentProps<typeof HeroSwitch>, 'children' | 'animation'>;

/** HeroUI's switch in the bright gold fill. Its default track is the text gold, too dark for the knob in Day Session. */
export function Switch(props: SwitchProps) {
  const Court = useCourtColors();
  const off = `${Court.muted}66`;
  return (
    <HeroSwitch {...props} animation={{ backgroundColor: { value: [off, Court.goldFill] } }}>
      <HeroSwitch.Thumb animation={{ backgroundColor: { value: ['white', Court.onGold] } }} />
    </HeroSwitch>
  );
}
