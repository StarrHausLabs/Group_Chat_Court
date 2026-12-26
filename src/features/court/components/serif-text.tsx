import { Text, type TextProps } from 'react-native';

import { Fonts } from '@/constants/theme';

export function SerifText({ style, ...rest }: TextProps) {
  return <Text {...rest} style={[{ fontFamily: Fonts?.serif }, style]} />;
}
