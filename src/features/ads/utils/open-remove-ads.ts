import { router } from 'expo-router';

import { useAdsStore } from '@/features/ads/store/ads-store';

/** Opens Profile at its purchases, even when Profile is already showing. */
export function openRemoveAds(): void {
  useAdsStore.getState().askRemove();
  router.navigate('/record');
}
