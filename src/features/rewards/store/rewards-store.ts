import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { refreshJudges } from '@/features/purchases/utils/apply-purchases';
import type { Rewards, Week } from '@/features/rewards/types/rewards';
import { apiGet, apiPost } from '@/lib/api';
import { zustandStorage } from '@/lib/storage';

interface RewardsState {
  rewards: Rewards | null;
  week: Week | null;
  load: () => Promise<void>;
  loadWeek: () => Promise<void>;
  /** Called once a rewarded video was watched to the end. */
  claimAd: () => Promise<void>;
  reset: () => void;
}

export const useRewardsStore = create<RewardsState>()(
  persist(
    (set, get) => ({
      rewards: null,
      week: null,
      load: async () => {
        const before = get().rewards?.passUntil ?? null;
        const rewards = await apiGet<Rewards>('/jurors/rewards');
        set({ rewards });
        // A streak or a top-3 week just opened every judge.
        if (rewards.passUntil !== before) await refreshJudges().catch(() => {});
      },
      loadWeek: async () => {
        const week = await apiGet<Week>('/jurors/week');
        set({ week });
      },
      claimAd: async () => {
        const reply = await apiPost<Pick<Rewards, 'passUntil' | 'adPassesLeft'>>('/ads/pass');
        const rewards = get().rewards;
        if (rewards) set({ rewards: { ...rewards, ...reply } });
        else await get().load();
        await refreshJudges().catch(() => {});
      },
      reset: () => set({ rewards: null, week: null }),
    }),
    { name: 'rewards', storage: createJSONStorage(() => zustandStorage), partialize: ({ rewards, week }) => ({ rewards, week }) },
  ),
);
