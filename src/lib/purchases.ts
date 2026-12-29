import Constants from 'expo-constants';
import { Platform } from 'react-native';
import Purchases, { type CustomerInfo } from 'react-native-purchases';

import { STYLE_PRODUCT_IDS } from '@/features/style/utils/catalog';
import type { StyleProductID } from '@/features/style/types/style';

const extra = (Constants.expoConfig?.extra ?? {}) as Record<string, unknown>;
const KEY = Platform.select({ ios: extra.revenueCatApiKeyIos, android: extra.revenueCatApiKeyAndroid });

let configured = false;

/** RevenueCat runs in the phone app only; the web preview has no store to talk to. */
export function purchasesReady(): boolean {
  if (configured) return true;
  if (Platform.OS === 'web' || typeof KEY !== 'string' || !KEY) return false;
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

/** Entitlement ids match the product ids; the bought-products list is a second check. */
export function ownedStyles(info: CustomerInfo): StyleProductID[] {
  const bought = new Set(info.allPurchasedProductIdentifiers);
  return STYLE_PRODUCT_IDS.filter((id) => info.entitlements.active[id] !== undefined || bought.has(id));
}
