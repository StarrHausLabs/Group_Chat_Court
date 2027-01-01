import Purchases from 'react-native-purchases';

const CODES = Purchases.PURCHASES_ERROR_CODE;

/**
 * Plain words for a store failure. RevenueCat's own messages are written for developers
 * (setup keys, dashboard links), so they only go to the log, never on screen.
 */
export function purchaseProblem(e: unknown, fallback: string): string {
  console.info('[Purchases]', e instanceof Error ? e.message : e);
  const code = (e as { code?: unknown }).code;
  if (code === CODES.NETWORK_ERROR || code === CODES.OFFLINE_CONNECTION_ERROR) return 'The store couldn’t be reached. Check your connection and try again.';
  if (code === CODES.PURCHASE_NOT_ALLOWED_ERROR) return 'Purchases are turned off on this phone. Check its settings.';
  if (code === CODES.PRODUCT_ALREADY_PURCHASED_ERROR) return 'You already own this. Tap Restore purchases in Profile to bring it back.';
  if (code === CODES.PRODUCT_NOT_AVAILABLE_FOR_PURCHASE_ERROR) return 'This item isn’t in the store yet. Try again later.';
  return fallback;
}
