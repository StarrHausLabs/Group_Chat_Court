import { useEffect, useState } from 'react';
import { Image, Text as NativeText, View } from 'react-native';
import type { NativeAd } from 'react-native-google-mobile-ads';

import { Pressable } from '@/components/pressable';
import { Text } from '@/components/text';
import { useAdsStore } from '@/features/ads/store/ads-store';
import { openRemoveAds } from '@/features/ads/utils/open-remove-ads';
import { AD_REPORT_REASONS } from '@/features/ads/utils/ad-reasons';
import { adsModule, prepareAds, requestOptions, unitID } from '@/features/ads/utils/admob';
import { chooseOne, explain } from '@/lib/confirm';

/** One native ad row in a case list, styled like the cases around it and labeled "Ad". */
export function FeedAd() {
  const config = useAdsStore((s) => s.config);
  const show = config?.enabled === true && !config.removeAds;
  const [ad, setAd] = useState<NativeAd | null>(null);

  useEffect(() => {
    if (!show) return;
    const ads = adsModule();
    if (!ads) return;
    let live = true;
    let loaded: NativeAd | null = null;
    // Frees the ad's native memory; nothing of the user's is touched.
    const release = (a: NativeAd | null) => a?.['destroy']();
    prepareAds()
      .then(async (p) => {
        const id = unitID('native', p.realAds);
        if (!p.canRequest || !live || !id) return;
        loaded = await ads.NativeAd.createForAdRequest(id, requestOptions(p.personalized));
        if (live) setAd(loaded);
        else release(loaded);
      })
      .catch(() => {});
    return () => {
      live = false;
      release(loaded);
    };
  }, [show]);

  const ads = adsModule();
  if (!show || !ad || !ads) return null;
  const { NativeAdView, NativeAsset, NativeAssetType } = ads;

  const report = () =>
    chooseOne({
      title: 'Report this ad',
      message: 'What’s wrong with it?',
      options: AD_REPORT_REASONS,
      onPick: async (reason) => {
        await useAdsStore.getState().reportAd(reason, [ad.headline, ad.advertiser].filter(Boolean).join(' · '));
        explain('Thanks for telling us', 'The owner of the app will look at this ad and can block it.');
      },
    });

  return (
    <View testID="feed-ad" className="gap-2 py-4">
      <NativeAdView nativeAd={ad}>
        <View className="gap-2">
          <View className="flex-row items-center gap-2">
            <View className="rounded-md bg-gold px-2 py-0.5">
              <Text className="text-xs font-bold text-gold-ink">Ad</Text>
            </View>
            {ad.advertiser ? (
              <NativeAsset assetType={NativeAssetType.ADVERTISER}>
                <NativeText className="flex-1 text-xs font-semibold uppercase tracking-wide text-muted" numberOfLines={1}>
                  {ad.advertiser}
                </NativeText>
              </NativeAsset>
            ) : null}
          </View>
          <View className="flex-row items-center gap-3">
            {ad.icon ? (
              <NativeAsset assetType={NativeAssetType.ICON}>
                <Image source={{ uri: ad.icon.url }} className="size-10 rounded-lg" />
              </NativeAsset>
            ) : null}
            <NativeAsset assetType={NativeAssetType.HEADLINE}>
              <NativeText className="flex-1 text-lg font-semibold text-foreground" numberOfLines={2}>
                {ad.headline}
              </NativeText>
            </NativeAsset>
          </View>
          <NativeAsset assetType={NativeAssetType.BODY}>
            <NativeText className="text-sm leading-5 text-muted" numberOfLines={2}>
              {ad.body}
            </NativeText>
          </NativeAsset>
          <NativeAsset assetType={NativeAssetType.CALL_TO_ACTION}>
            <NativeText className="self-start rounded-full border border-border px-4 py-2 text-sm font-semibold text-gold">{ad.callToAction}</NativeText>
          </NativeAsset>
        </View>
      </NativeAdView>
      <View className="flex-row gap-4">
        <Pressable testID="remove-ads-link" accessibilityRole="link" onPress={openRemoveAds}>
          <Text className="text-xs font-semibold text-muted underline">Remove ads</Text>
        </Pressable>
        <Pressable testID="report-ad" accessibilityRole="button" onPress={report}>
          <Text className="text-xs font-semibold text-muted underline">Report ad</Text>
        </Pressable>
      </View>
    </View>
  );
}
