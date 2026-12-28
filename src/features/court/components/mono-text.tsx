import { type TextProps } from 'react-native';

import { Text } from '@/components/text';

export function MonoText({ className, ...rest }: TextProps & { className?: string }) {
  return <Text {...rest} className={`font-sans-semibold ${className ?? ''}`} />;
}
