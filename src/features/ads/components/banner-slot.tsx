import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { Pressable } from '@/components/pressable';
import { Text } from '@/components/text';
import { useAdsStore } from '@/features/ads/store/ads-store';
import { openRemoveAds } from '@/features/ads/utils/open-remove-ads';
import { AD_REPORT_REASONS } from '@/features/ads/utils/ad-reasons';
import { adsModule, prepareAds, requestOptions, unitID } from '@/features/ads/utils/admob';
import { chooseOne, explain } from '@/lib/confirm';

/** The banner above the tab bar. Takes no room until an ad has loaded. */
export function BannerSlot() {
  const config = useAdsStore((s) => s.config);
  const up = useAdsStore((s) => s.bannerUp);
  const show = config?.enabled === true && !config.removeAds;
  const [request, setRequest] = useState<ReturnType<typeof requestOptions> | null>(null);
  const [id, setID] = useState<string | null>(null);
  const [responseID, setResponseID] = useState<string | null>(null);

  useEffect(() => {
    useAdsStore.getState().load().catch(() => {});
  }, []);

  useEffect(() => {
    if (!show) return;
    let live = true;
    prepareAds().then((p) => {
      if (!live || !p.canRequest) return;
      setID(unitID('banner', p.realAds));
      setRequest(requestOptions(p.personalized));
    });
    return () => {
      live = false;
      useAdsStore.getState().setBannerUp(false);
    };
  }, [show]);

  const ads = adsModule();
  if (!show || !request || !ads || !id) return null;
  const { BannerAd, BannerAdSize } = ads;

  const report = () =>
    chooseOne({
      title: 'Report this ad',
      message: 'What’s wrong with it?',
      options: AD_REPORT_REASONS,
      onPick: async (reason) => {
        await useAdsStore.getState().reportAd(reason, ['Bottom banner', responseID].filter(Boolean).join(' · '));
        explain('Thanks for telling us', 'The owner of the app will look at this ad and can block it.');
      },
    });

  return (
    <View testID="banner-ad" className={up ? 'items-center gap-2 border-t border-border pt-2 pb-3' : 'h-0 items-center overflow-hidden'}>
      <View className="w-full flex-row items-center gap-4 px-5">
        <View className="rounded-md bg-gold px-2 py-0.5">
          <Text className="text-xs font-bold text-gold-ink">Ad</Text>
        </View>
        <View className="flex-1" />
        <Pressable testID="banner-remove-ads" accessibilityRole="link" hitSlop={8} onPress={openRemoveAds}>
          <Text className="text-xs font-semibold text-muted underline">Remove ads</Text>
        </Pressable>
        <Pressable testID="banner-report-ad" accessibilityRole="button" hitSlop={8} onPress={report}>
          <Text className="text-xs font-semibold text-muted underline">Report ad</Text>
        </Pressable>
      </View>
      <BannerAd
        unitId={id}
        size={BannerAdSize.BANNER}
        requestOptions={request}
        onAdLoaded={(ad) => {
          setResponseID(ad.responseInfo?.responseId ?? null);
          useAdsStore.getState().setBannerUp(true);
        }}
      />
    </View>
  );
}
