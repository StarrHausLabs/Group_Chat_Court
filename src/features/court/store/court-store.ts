import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { Choice, CourtCase, CourtRecord, DocketEntry, HotCase, HotSort, Judge, NewCaseInput, Review } from '@/features/court/types/court';
import { ApiError, apiDelete, apiGet, apiPost } from '@/lib/api';
import { zustandStorage } from '@/lib/storage';

type HotKey = `${HotSort}${'' | '-both'}`;

export const hotKey = (sort: HotSort, bothOnly: boolean): HotKey => `${sort}${bothOnly ? '-both' : ''}`;

interface CourtData {
  cases: Record<string, CourtCase>;
  dailyID: string | null;
  docket: DocketEntry[];
  hot: Partial<Record<HotKey, HotCase[]>>;
  record: CourtRecord | null;
  ownedJudges: Judge[];
  seatedCelebrated: boolean;
}

interface CourtState extends CourtData {
  loadDaily: () => Promise<void>;
  loadCase: (id: string) => Promise<void>;
  loadHot: (sort: HotSort, bothOnly?: boolean) => Promise<void>;
  loadDocket: () => Promise<void>;
  loadRecord: () => Promise<void>;
  vote: (id: string, choice: Choice) => Promise<void>;
  callVerdict: (id: string) => Promise<CourtCase>;
  reviewSentence: (id: string, choice: Review) => Promise<void>;
  submitDefense: (id: string, defense: string) => Promise<void>;
  sendRebuttal: (id: string, text: string) => Promise<void>;
  continueOneSided: (id: string) => Promise<void>;
  makePrivate: (id: string) => Promise<void>;
  countShare: (id: string) => Promise<void>;
  report: (id: string) => Promise<void>;
  block: (id: string) => Promise<void>;
  requestRemoval: (id: string, reason: string) => Promise<void>;
  deleteCase: (id: string) => Promise<void>;
  fileCase: (input: NewCaseInput) => Promise<CourtCase>;
  join: (code: string) => Promise<string>;
  claim: (key: string) => Promise<string>;
  saveNickname: (nickname: string) => Promise<void>;
  setOwnedJudges: (owned: Judge[]) => void;
  markSeated: () => void;
  reset: () => void;
  wipe: () => Promise<void>;
}

const EMPTY: CourtData = {
  cases: {},
  dailyID: null,
  docket: [],
  hot: {},
  record: null,
  ownedJudges: [],
  seatedCelebrated: false,
};

export const useCourtStore = create<CourtState>()(
  persist(
    (set, get) => {
      const put = (c: CourtCase) => set({ cases: { ...get().cases, [c.id]: c } });
      const act = async (id: string, action: string, body?: unknown) => {
        const { case: c } = await apiPost<{ case: CourtCase }>(`/court/cases/${id}/${action}`, body);
        put(c);
        return c;
      };
      const drop = (id: string) => {
        const cases = { ...get().cases };
        delete cases[id];
        set({ cases, docket: get().docket.filter((d) => d.id !== id), dailyID: get().dailyID === id ? null : get().dailyID, hot: {} });
      };
      return {
        ...EMPTY,
        loadDaily: async () => {
          const { case: c } = await apiGet<{ case: CourtCase }>('/court/daily');
          put(c);
          set({ dailyID: c.id });
        },
        loadCase: async (id) => {
          try {
            const { case: c } = await apiGet<{ case: CourtCase }>(`/court/cases/${id}`);
            put(c);
          } catch (e) {
            // Removed or sealed since it was saved: the copy on this phone goes too.
            if (e instanceof ApiError && e.status === 404) drop(id);
            throw e;
          }
        },
        loadHot: async (sort, bothOnly = false) => {
          const { cases } = await apiGet<{ cases: HotCase[] }>(`/court/hot?sort=${sort}${bothOnly ? '&both=1' : ''}`);
          set({ hot: { ...get().hot, [hotKey(sort, bothOnly)]: cases } });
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
          await act(id, 'vote', { choice });
        },
        callVerdict: (id) => act(id, 'verdict'),
        reviewSentence: async (id, choice) => {
          await act(id, 'review', { choice });
        },
        submitDefense: async (id, defense) => {
          await act(id, 'defense', { defense });
        },
        sendRebuttal: async (id, text) => {
          await act(id, 'rebuttal', { text });
        },
        continueOneSided: async (id) => {
          await act(id, 'continue');
        },
        makePrivate: async (id) => {
          await act(id, 'private');
          set({ hot: {} });
        },
        countShare: async (id) => {
          await apiPost(`/court/cases/${id}/share`);
        },
        report: async (id) => {
          await apiPost(`/court/cases/${id}/report`);
          drop(id);
        },
        block: async (id) => {
          await apiPost(`/court/cases/${id}/block`);
          drop(id);
        },
        requestRemoval: async (id, reason) => {
          await apiPost(`/court/cases/${id}/removal`, { reason });
        },
        deleteCase: async (id) => {
          await apiDelete(`/court/cases/${id}`);
          drop(id);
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
        claim: async (key) => {
          const { id } = await apiPost<{ id: string }>('/court/claim', { key });
          return id;
        },
        saveNickname: async (nickname) => {
          const saved = await apiPost<{ nickname: string | null }>('/jurors/me', { nickname });
          const record = get().record;
          if (record) set({ record: { ...record, nickname: saved.nickname } });
        },
        setOwnedJudges: (owned) => set({ ownedJudges: owned }),
        markSeated: () => set({ seatedCelebrated: true }),
        reset: () => set(EMPTY),
        wipe: async () => {
          await apiDelete('/court/me');
          get().reset();
        },
      };
    },
    {
      name: 'court',
      version: 1,
      // Version 0 saved cases in the old shape. They load again from the server.
      migrate: () => EMPTY,
      storage: createJSONStorage(() => zustandStorage),
      partialize: (s) => ({
        cases: s.cases,
        dailyID: s.dailyID,
        docket: s.docket,
        record: s.record,
        ownedJudges: s.ownedJudges,
        seatedCelebrated: s.seatedCelebrated,
      }),
    },
  ),
);
