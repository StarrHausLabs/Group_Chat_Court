import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { Choice, CourtCase, CourtRecord, DocketEntry, HotCase, NewCaseInput } from '@/features/court/types/court';
import { apiDelete, apiGet, apiPost } from '@/lib/api';
import { zustandStorage } from '@/lib/storage';

interface CourtState {
  cases: Record<string, CourtCase>;
  dailyID: string | null;
  featuredID: string | null;
  docket: DocketEntry[];
  hot: HotCase[];
  record: CourtRecord | null;
  seatedCelebrated: boolean;
  loadDaily: () => Promise<void>;
  loadHot: () => Promise<void>;
  loadFeatured: () => Promise<void>;
  loadCase: (id: string) => Promise<void>;
  loadDocket: () => Promise<void>;
  loadRecord: () => Promise<void>;
  vote: (id: string, choice: Choice) => Promise<CourtCase>;
  callVerdict: (id: string) => Promise<CourtCase>;
  submitDefense: (id: string, defense: string) => Promise<void>;
  appeal: (id: string, evidence: string) => Promise<void>;
  report: (id: string) => Promise<void>;
  block: (id: string) => Promise<boolean>;
  fileCase: (input: NewCaseInput) => Promise<CourtCase>;
  join: (code: string) => Promise<string>;
  markSeated: () => void;
  wipe: () => Promise<void>;
}

export const useCourtStore = create<CourtState>()(
  persist(
    (set, get) => {
      const put = (c: CourtCase) => set({ cases: { ...get().cases, [c.id]: c } });
      return {
        cases: {},
        dailyID: null,
        featuredID: null,
        docket: [],
        hot: [],
        record: null,
        seatedCelebrated: false,
        loadDaily: async () => {
          const { case: c } = await apiGet<{ case: CourtCase }>('/court/daily');
          put(c);
          set({ dailyID: c.id });
        },
        loadFeatured: async () => {
          const { case: c } = await apiGet<{ case: CourtCase | null }>('/court/featured');
          if (c) put(c);
          set({ featuredID: c ? c.id : null });
        },
        loadHot: async () => {
          const { cases } = await apiGet<{ cases: HotCase[] }>('/court/hot');
          set({ hot: cases });
        },
        loadCase: async (id) => {
          const { case: c } = await apiGet<{ case: CourtCase }>(`/court/cases/${id}`);
          put(c);
        },
        loadDocket: async () => {
          const { cases } = await apiGet<{ cases: DocketEntry[] }>('/court/cases');
          set({ docket: cases });
        },
        loadRecord: async () => {
          const record = await apiGet<CourtRecord>('/court/record');
          set({ record });
        },
        vote: async (id, choice) => {
          const { case: c } = await apiPost<{ case: CourtCase }>(`/court/cases/${id}/vote`, { choice });
          put(c);
          return c;
        },
        callVerdict: async (id) => {
          const { case: c } = await apiPost<{ case: CourtCase }>(`/court/cases/${id}/verdict`);
          put(c);
          return c;
        },
        submitDefense: async (id, defense) => {
          const { case: c } = await apiPost<{ case: CourtCase }>(`/court/cases/${id}/defense`, { defense });
          put(c);
        },
        appeal: async (id, evidence) => {
          const { case: c } = await apiPost<{ case: CourtCase }>(`/court/cases/${id}/appeal`, { evidence });
          put(c);
        },
        report: async (id) => {
          await apiPost(`/court/cases/${id}/report`);
          const cases = { ...get().cases };
          delete cases[id];
          set({ cases, docket: get().docket.filter((d) => d.id !== id) });
        },
        block: async (id) => {
          const { leftCase } = await apiPost<{ leftCase: boolean }>(`/court/cases/${id}/block`);
          if (!leftCase) return false;
          const cases = { ...get().cases };
          delete cases[id];
          set({ cases, docket: get().docket.filter((d) => d.id !== id) });
          return true;
        },
        fileCase: async (input) => {
          const { case: c } = await apiPost<{ case: CourtCase }>('/court/cases', input);
          put(c);
          return c;
        },
        join: async (code) => {
          const { id } = await apiPost<{ id: string }>('/court/join', { code: code.trim().toUpperCase() });
          return id;
        },
        markSeated: () => set({ seatedCelebrated: true }),
        wipe: async () => {
          await apiDelete('/court/me');
          set({ cases: {}, dailyID: null, featuredID: null, docket: [], hot: [], record: null, seatedCelebrated: false });
        },
      };
    },
    {
      name: 'court',
      storage: createJSONStorage(() => zustandStorage),
      partialize: (s) => ({ cases: s.cases, dailyID: s.dailyID, featuredID: s.featuredID, docket: s.docket, hot: s.hot, record: s.record, seatedCelebrated: s.seatedCelebrated }),
    },
  ),
);
