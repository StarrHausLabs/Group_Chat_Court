import { useEffect, useState } from 'react';
import type { TextProps } from 'react-native';

import { MonoText } from '@/features/court/components/mono-text';
import { durations } from '@/lib/motion';

interface CountUpProps extends TextProps {
  value: number;
  run: boolean;
  suffix?: string;
}

export function CountUp({ value, run, suffix = '', ...rest }: CountUpProps) {
  const [shown, setShown] = useState(run ? 0 : value);

  useEffect(() => {
    if (!run) {
      setShown(value);
      return;
    }
    const start = Date.now();
    let frame = 0;
    const tick = () => {
      const t = Math.min(1, (Date.now() - start) / durations.draw);
      setShown(Math.round(value * (1 - Math.pow(1 - t, 3))));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, run]);

  return (
    <MonoText {...rest}>
      {shown}
      {suffix}
    </MonoText>
  );
}
