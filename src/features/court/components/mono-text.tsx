import { Text, type TextProps } from 'react-native';

import { Fonts } from '@/constants/theme';

export function MonoText({ style, ...rest }: TextProps) {
  return <Text {...rest} style={[{ fontFamily: Fonts?.mono }, style]} />;
}
