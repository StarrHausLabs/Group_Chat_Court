import type { Judge } from '@/features/court/types/court';

export interface AdsConfig {
  enabled: boolean;
  /** Bought the earlier one-time Remove Ads, which is no longer sold. */
  removeAds: boolean;
  rewardsLeft: number;
  rewardsPerDay: number;
}

export interface AdUnlock {
  judge: Judge;
  sentence: string;
}
