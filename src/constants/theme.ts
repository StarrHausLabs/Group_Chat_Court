/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import '@/global.css';

import { Platform } from 'react-native';

const dark = {
  text: '#FFFFFF',
  background: '#0E0D10',
  backgroundElement: '#17151A',
  backgroundSelected: '#232027',
  textSecondary: '#A19DAB',
};

export const Colors = { light: dark, dark } as const;

// Raw values for native-prop surfaces Uniwind cannot style (gradients, glows, Skia).
export const Court = {
  bg: '#0E0D10',
  card: '#17151A',
  muted: '#A19DAB',
  gold: '#FFC53D',
  white: '#FFFFFF',
  goldDeep: '#3A2C08',
  violet: '#AC92FF',
  violetDeep: '#2A1F5C',
  violetMid: '#3B2C7A',
  wood: '#7A4A22',
  woodDark: '#4A2A12',
  woodLight: '#B07A44',
  clear: 'rgba(14,13,16,0)',
  goldGlow: '0 0 24px rgba(255,197,61,0.35)',
  goldGlowSoft: '0 0 18px rgba(255,197,61,0.18)',
  violetGlow: '0 0 24px rgba(172,146,255,0.3)',
} as const;

/** Colours for the juror avatar maker. Each part stores an index into one of these. */
export const AvatarPalette = {
  skin: ['#FBE2CF', '#F3C8A5', '#E2A87F', '#C98B62', '#A86C45', '#87532F', '#653B20', '#452714'],
  hair: ['#1C1714', '#4A2E1C', '#8A5A33', '#D9A55B', '#F2DB9B', '#B8B4AE', '#C24B3A', '#7E5CF0'],
  outfit: ['#3B2C7A', '#FFC53D', '#1F1D24', '#E05A6B', '#2F8F83', '#4B7BE5', '#F2EFE8', '#7A4A22'],
  background: ['#2A1F5C', '#3A2C08', '#17151A', '#1E3A36', '#4A1E2A', '#1D2B4F', '#AC92FF', '#FFC53D'],
  ink: '#1C1714',
  white: '#FFFFFF',
  blush: 'rgba(224,90,107,0.35)',
  lens: 'rgba(28,23,20,0.85)',
} as const;

export type ThemeColor =keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: 'var(--font-display)',
    serif: 'var(--font-serif)',
    rounded: 'var(--font-rounded)',
    mono: 'var(--font-mono)',
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset = Platform.select({ ios: 50, android: 80 }) ?? 0;
export const MaxContentWidth = 800;
