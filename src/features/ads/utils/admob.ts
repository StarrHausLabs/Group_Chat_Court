import { Platform } from 'react-native';

type Ads = typeof import('react-native-google-mobile-ads');
type Tracking = typeof import('expo-tracking-transparency');

type AdKind = 'native' | 'rewarded' | 'banner';

/** The owner's iPhone ad units. */
const IOS_UNITS: Record<AdKind, string> = {
  banner: 'ca-app-pub-1274403342761278/8175994441',
  native: 'ca-app-pub-1274403342761278/8796666349',
  rewarded: 'ca-app-pub-1274403342761278/4939457017',
};

/**
 * The owner's Android ad units, from AdMob's Android app. Empty until she makes them, and the published
 * Android app shows no ads until then. The Android app ID goes in app.json (androidAppId) at the same time.
 */
const ANDROID_UNITS: Record<AdKind, string> = { banner: '', native: '', rewarded: '' };

/** The ad SDK, or null on web or in a build made before ads were added. */
export function adsModule(): Ads | null {
  if (Platform.OS === 'web') return null;
  try {
    return require('react-native-google-mobile-ads') as Ads;
  } catch {
    return null;
  }
}

function trackingModule(): Tracking | null {
  if (Platform.OS !== 'ios') return null;
  try {
    return require('expo-tracking-transparency') as Tracking;
  } catch {
    return null;
  }
}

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
async function isAppStoreCopy(): Promise<boolean> {
  if (__DEV__ || Platform.OS !== 'ios') return false;
  const store = appleModule();
  if (!store) return false;
  const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), STORE_CHECK_MS));
  const copy = await Promise.race([store.getAppTransactionIOS().catch(() => null), timeout]);
  return copy?.environment?.toLowerCase() === 'production';
}

/** `realAds` comes from prepareAds(). Previews and TestFlight get Google's test units. Null means no ad. */
export function unitID(kind: AdKind, realAds: boolean): string | null {
  const ads = adsModule();
  if (!ads) return null;
  if (realAds) return (Platform.OS === 'ios' ? IOS_UNITS : ANDROID_UNITS)[kind] || null;
  if (kind === 'banner') return ads.TestIds.BANNER;
  return kind === 'native' ? ads.TestIds.NATIVE : ads.TestIds.REWARDED;
}

interface Prepared {
  canRequest: boolean;
  personalized: boolean;
  realAds: boolean;
}

let prepared: Promise<Prepared> | null = null;

const SAVED_CONSENT_AFTER_MS = 6000;

/** If the consent check stalls, answers with the choice saved earlier. Never settles without one, so a first-time form is never skipped. */
function savedConsent(ads: Ads) {
  return new Promise<Awaited<ReturnType<Ads['AdsConsent']['getConsentInfo']>>>((resolve) => {
    setTimeout(() => {
      ads.AdsConsent.getConsentInfo()
        .then((info) => {
          if (info.canRequestAds) resolve(info);
        })
        .catch(() => {});
    }, SAVED_CONSENT_AFTER_MS);
  });
}

async function prepare(): Promise<Prepared> {
  const ads = adsModule();
  if (!ads) return { canRequest: false, personalized: false, realAds: false };
  // Consent where the law asks for it (Google's consent form), then Apple's tracking prompt.
  const consent = await Promise.race([ads.AdsConsent.gatherConsent().catch(() => null), savedConsent(ads)]);
  if (consent && !consent.canRequestAds) return { canRequest: false, personalized: false, realAds: false };
  let personalized = true;
  if (consent?.status === ads.AdsConsentStatus.OBTAINED) {
    const choices = await ads.AdsConsent.getUserChoices().catch(() => null);
    personalized = choices?.selectPersonalisedAds === true;
  }
  const tracking = trackingModule();
  if (tracking) {
    const current = await tracking.getTrackingPermissionsAsync();
    const answer = current.canAskAgain && current.status === 'undetermined' ? await tracking.requestTrackingPermissionsAsync() : current;
    if (answer.status !== 'granted') personalized = false;
  }
  await ads.default().setRequestConfiguration({ maxAdContentRating: ads.MaxAdContentRating.G, tagForChildDirectedTreatment: false });
  await ads.default().initialize();
  // Android has no TestFlight: a release build is one that came from Google Play, or is headed there.
  return { canRequest: true, personalized, realAds: Platform.OS === 'android' ? !__DEV__ : await isAppStoreCopy() };
}

/** Runs once, the first time an ad is wanted. Never while ads are off or removed. */
export function prepareAds(): Promise<Prepared> {
  if (!prepared) prepared = prepare().catch(() => ({ canRequest: false, personalized: false, realAds: false }));
  return prepared;
}

/** No keywords or content URL: case text never reaches advertisers. */
export function requestOptions(personalized: boolean) {
  return { requestNonPersonalizedAdsOnly: !personalized };
}
