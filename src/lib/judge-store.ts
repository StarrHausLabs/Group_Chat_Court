import { Platform } from 'react-native';

type Iap = typeof import('expo-iap');

/** The App Store or Google Play, or null where there is neither: on web, or in an app built before purchases were added. */
export function storeModule(): Iap | null {
  if (Platform.OS === 'web') return null;
  try {
    // Loaded on demand: importing it at the top would crash a build without the native part.
    return require('expo-iap') as Iap;
  } catch {
    return null;
  }
}

export const STORE = Platform.OS === 'android' ? 'google' : 'apple';
