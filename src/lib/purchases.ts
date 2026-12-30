import Constants from 'expo-constants';
import { Platform } from 'react-native';
import Purchases, { LOG_LEVEL, type CustomerInfo } from 'react-native-purchases';

import { STYLE_PRODUCT_IDS } from '@/features/style/utils/catalog';
import type { StyleProductID } from '@/features/style/types/style';

const extra = (Constants.expoConfig?.extra ?? {}) as Record<string, unknown>;
const KEY = Platform.select({ ios: extra.revenueCatApiKeyIos, android: extra.revenueCatApiKeyAndroid });

/** The monthly Ad-Free subscription and what it unlocks. */
export const AD_FREE_PRODUCT = 'ad_free_monthly';
const AD_FREE = 'ad_free';

/** One purchase for every judge, theme and card style. It never removes ads. */
export const ALL_ACCESS = 'all_access';

let configured = false;

// The products aren't in App Store Connect or Google Play yet. The app already handles that, so
// RevenueCat's own message about it is logged quietly instead of covering the app in development.
const STORE_NOT_SET_UP = /None of the products registered in the RevenueCat dashboard|no products registered in the RevenueCat dashboard/i;

function logStoreMessage(level: LOG_LEVEL, message: string) {
  const line = `[RevenueCat] ${message}`;
  if (STORE_NOT_SET_UP.test(message)) return console.info(line);
  if (level === LOG_LEVEL.ERROR) return console.error(line);
  if (level === LOG_LEVEL.WARN) return console.warn(line);
  if (level === LOG_LEVEL.INFO) return console.info(line);
  console.debug(line);
}

/** RevenueCat runs in the phone app only; the web preview has no store to talk to. */
export function purchasesReady(): boolean {
  if (configured) return true;
  if (Platform.OS === 'web' || typeof KEY !== 'string' || !KEY) return false;
  Purchases.setLogHandler(logStoreMessage);
  Purchases.configure({ apiKey: KEY });
  configured = true;
  return true;
}

/** Purchases follow the account, so signing in on a new phone brings them back. */
export async function linkPurchasesAccount(userID: string | null): Promise<CustomerInfo | null> {
  if (!purchasesReady()) return null;
  if (userID) return (await Purchases.logIn(userID)).customerInfo;
  if (await Purchases.isAnonymous()) return Purchases.getCustomerInfo();
  return Purchases.logOut();
}

export function hasAllAccess(info: CustomerInfo): boolean {
  return info.entitlements.active[ALL_ACCESS] !== undefined;
}

/** Entitlement ids match the product ids; the bought-products list is a second check. */
export function ownedStyles(info: CustomerInfo): StyleProductID[] {
  if (hasAllAccess(info)) return STYLE_PRODUCT_IDS;
  const bought = new Set(info.allPurchasedProductIdentifiers);
  return STYLE_PRODUCT_IDS.filter((id) => info.entitlements.active[id] !== undefined || bought.has(id));
}

export function hasAdFree(info: CustomerInfo): boolean {
  return info.entitlements.active[AD_FREE] !== undefined;
}
