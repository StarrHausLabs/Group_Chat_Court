import type { Judge } from '@/features/court/types/court';

export interface AdsConfig {
  enabled: boolean;
  removeAds: boolean;
  rewardsLeft: number;
  rewardsPerDay: number;
  productId: string;
  ready: Record<'apple' | 'google', boolean>;
}

export interface AdUnlock {
  judge: Judge;
  sentence: string;
}
