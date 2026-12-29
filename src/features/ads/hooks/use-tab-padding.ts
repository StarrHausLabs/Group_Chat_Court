import { useAdsStore } from '@/features/ads/store/ads-store';

/** Padding for a tab screen: clears the tab bar, and the banner above it while one is showing. */
export function useTabPadding(): string {
  const bannerUp = useAdsStore((s) => s.bannerUp);
  return bannerUp ? 'px-5 pt-safe-offset-2 pb-safe-offset-46 gap-6' : 'px-5 pt-safe-offset-2 pb-safe-offset-22 gap-6';
}
