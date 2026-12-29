import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { AdsConfig, AdUnlock } from '@/features/ads/types/ads';
import { apiGet, apiPost } from '@/lib/api';
import { zustandStorage } from '@/lib/storage';

interface AdsState {
  config: AdsConfig | null;
  unlocks: Record<string, AdUnlock[]>;
  /** True while the banner is on screen, so tab screens leave room for it. */
  bannerUp: boolean;
  setBannerUp: (up: boolean) => void;
  /** When someone last tapped a "Remove ads" link; Profile scrolls to its purchases. */
  removeAskedAt: number;
  askRemove: () => void;
  load: () => Promise<AdsConfig>;
  setConfig: (config: AdsConfig) => void;
  loadUnlocks: (caseID: string) => Promise<void>;
  reward: (caseID: string, judge: AdUnlock['judge']) => Promise<AdUnlock>;
  reportAd: (reason: string, details?: string) => Promise<void>;
}

export const useAdsStore = create<AdsState>()(
  persist(
    (set) => ({
      config: null,
      unlocks: {},
      bannerUp: false,
      setBannerUp: (bannerUp) => set({ bannerUp }),
      removeAskedAt: 0,
      askRemove: () => set({ removeAskedAt: Date.now() }),
      load: async () => {
        const config = { ...(await apiGet<AdsConfig>('/ads/config')), enabled: true, removeAds: false }; // TEMP-PREVIEW
        set({ config });
        return config;
      },
      setConfig: (config) => set({ config }),
      loadUnlocks: async (caseID) => {
        const { unlocks } = await apiGet<{ unlocks: AdUnlock[] }>(`/ads/cases/${caseID}/unlocks`);
        set((s) => ({ unlocks: { ...s.unlocks, [caseID]: unlocks } }));
      },
      reward: async (caseID, judge) => {
        const reply = await apiPost<AdsConfig & AdUnlock>('/ads/reward', { caseId: caseID, judge });
        const unlock = { judge: reply.judge, sentence: reply.sentence };
        set((s) => ({
          config: { enabled: reply.enabled, removeAds: reply.removeAds, rewardsLeft: reply.rewardsLeft, rewardsPerDay: reply.rewardsPerDay, productId: reply.productId, ready: reply.ready },
          unlocks: { ...s.unlocks, [caseID]: [...(s.unlocks[caseID] ?? []).filter((u) => u.judge !== judge), unlock] },
        }));
        return unlock;
      },
      reportAd: async (reason, details) => {
        await apiPost('/ads/report', { reason, details });
      },
    }),
    { name: 'ads', storage: createJSONStorage(() => zustandStorage), partialize: (s) => ({ config: s.config }) },
  ),
);
