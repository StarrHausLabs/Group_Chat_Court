import { Platform } from 'react-native';

/** Only used to ask Apple whether this is the public App Store copy. Everything sold in the app goes through RevenueCat. */
function appleModule(): typeof import('expo-iap') | null {
  try {
    return require('expo-iap') as typeof import('expo-iap');
  } catch {
    return null;
  }
}

const STORE_CHECK_MS = 5000;

/**
 * True only in a copy downloaded from the public App Store. TestFlight runs the very same build, so
 * the answer has to come from Apple. No clear answer counts as a test copy.
 */
export async function isAppStoreCopy(): Promise<boolean> {
  if (__DEV__ || Platform.OS !== 'ios') return false;
  const store = appleModule();
  if (!store) return false;
  const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), STORE_CHECK_MS));
  const copy = await Promise.race([store.getAppTransactionIOS().catch(() => null), timeout]);
  return copy?.environment?.toLowerCase() === 'production';
}
