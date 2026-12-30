import { adsModule, prepareAds, requestOptions, unitID } from '@/features/ads/utils/admob';

export type AdResult = 'earned' | 'skipped' | 'unavailable';

/** Plays one rewarded video. 'earned' only when it was watched to the end. */
export async function playRewardedAd(): Promise<AdResult> {
  const ads = adsModule();
  if (!ads) return 'unavailable';
  const prepared = await prepareAds();
  const id = unitID('rewarded', prepared.realAds);
  if (!prepared.canRequest || !id) return 'unavailable';
  return new Promise((resolve) => {
    const ad = ads.RewardedAd.createForAdRequest(id, requestOptions(prepared.personalized));
    let earned = false;
    const finish = (result: AdResult) => {
      for (const s of subs) s();
      resolve(result);
    };
    const subs = [
      ad.addAdEventListener(ads.RewardedAdEventType.LOADED, () => {
        ad.show().catch(() => finish('unavailable'));
      }),
      ad.addAdEventListener(ads.RewardedAdEventType.EARNED_REWARD, () => {
        earned = true;
      }),
      ad.addAdEventListener(ads.AdEventType.ERROR, () => finish('unavailable')),
      ad.addAdEventListener(ads.AdEventType.CLOSED, () => finish(earned ? 'earned' : 'skipped')),
    ];
    ad.load();
  });
}
