import { Platform } from 'react-native';

type Ads = typeof import('react-native-google-mobile-ads');
type Tracking = typeof import('expo-tracking-transparency');

// Google's test ads until the owner approves launch. Real unit IDs replace these then.
export const USE_TEST_ADS = true;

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

export function unitID(kind: 'native' | 'rewarded' | 'banner'): string | null {
  const ads = adsModule();
  if (!ads) return null;
  if (kind === 'banner') return ads.TestIds.BANNER;
  return kind === 'native' ? ads.TestIds.NATIVE : ads.TestIds.REWARDED;
}

interface Prepared {
  canRequest: boolean;
  personalized: boolean;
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
  if (!ads) return { canRequest: false, personalized: false };
  // Consent where the law asks for it (Google's consent form), then Apple's tracking prompt.
  const consent = await Promise.race([ads.AdsConsent.gatherConsent().catch(() => null), savedConsent(ads)]);
  if (consent && !consent.canRequestAds) return { canRequest: false, personalized: false };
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
  return { canRequest: true, personalized };
}

/** Runs once, the first time an ad is wanted. Never while ads are off or removed. */
export function prepareAds(): Promise<Prepared> {
  if (!prepared) prepared = prepare().catch(() => ({ canRequest: false, personalized: false }));
  return prepared;
}

/** No keywords or content URL: case text never reaches advertisers. */
export function requestOptions(personalized: boolean) {
  return { requestNonPersonalizedAdsOnly: !personalized };
}
