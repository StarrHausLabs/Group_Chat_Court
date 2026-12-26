import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { Choice, CourtCase, CourtRecord, DocketEntry, HotCase, HotSort, NewCaseInput } from '@/features/court/types/court';
import { apiDelete, apiGet, apiPost } from '@/lib/api';
import { zustandStorage } from '@/lib/storage';

interface CourtState {
  cases: Record<string, CourtCase>;
  dailyID: string | null;
  docket: DocketEntry[];
  hot: Partial<Record<HotSort, HotCase[]>>;
  record: CourtRecord | null;
  seatedCelebrated: boolean;
  loadDaily: () => Promise<void>;
  loadCase: (id: string) => Promise<void>;
  loadHot: (sort: HotSort) => Promise<void>;
  makePrivate: (id: string) => Promise<void>;
  loadDocket: () => Promise<void>;
  loadRecord: () => Promise<void>;
  vote: (id: string, choice: Choice) => Promise<CourtCase>;
  callVerdict: (id: string) => Promise<CourtCase>;
  submitDefense: (id: string, defense: string) => Promise<void>;
  appeal: (id: string, evidence: string) => Promise<void>;
  report: (id: string) => Promise<void>;
  fileCase: (input: NewCaseInput) => Promise<CourtCase>;
  join: (code: string) => Promise<string>;
  markSeated: () => void;
  reset: () => void;
  wipe: () => Promise<void>;
}

export const useCourtStore = create<CourtState>()(
  persist(
    (set, get) => {
      const put = (c: CourtCase) => set({ cases: { ...get().cases, [c.id]: c } });
      return {
        cases: {},
        dailyID: null,
        docket: [],
        hot: {},
        record: null,
        seatedCelebrated: false,
        loadDaily: async () => {
          const { case: c } = await apiGet<{ case: CourtCase }>('/court/daily');
          put(c);
          set({ dailyID: c.id });
        },
        loadCase: async (id) => {
          const { case: c } = await apiGet<{ case: CourtCase }>(`/court/cases/${id}`);
          put(c);
        },
        loadHot: async (sort) => {
          const { cases } = await apiGet<{ cases: HotCase[] }>(`/court/hot?sort=${sort}`);
          set({ hot: { ...get().hot, [sort]: cases } });
        },
        makePrivate: async (id) => {
          const { case: c } = await apiPost<{ case: CourtCase }>(`/court/cases/${id}/private`);
          put(c);
          set({ hot: {} });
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
          set({ cases, docket: get().docket.filter((d) => d.id !== id), hot: {} });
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
        reset: () => set({ cases: {}, dailyID: null, docket: [], hot: {}, record: null, seatedCelebrated: false }),
        wipe: async () => {
          await apiDelete('/court/me');
          get().reset();
        },
      };
    },
    {
      name: 'court',
      storage: createJSONStorage(() => zustandStorage),
      partialize: (s) => ({ cases: s.cases, dailyID: s.dailyID, docket: s.docket, record: s.record, seatedCelebrated: s.seatedCelebrated }),
    },
  ),
);
