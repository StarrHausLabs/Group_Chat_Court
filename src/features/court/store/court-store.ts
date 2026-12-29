import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { Choice, CourtCase, CourtRecord, DocketEntry, FlipCase, HotCase, HotSort, Judge, NewCaseInput, Notices, Review, Scale } from '@/features/court/types/court';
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
  flips: FlipCase[];
  notices: Notices | null;
  ownedJudges: Judge[];
  seatedCelebrated: boolean;
}

interface CourtState extends CourtData {
  loadDaily: () => Promise<void>;
  loadCase: (id: string) => Promise<void>;
  loadHot: (sort: HotSort, bothOnly?: boolean) => Promise<void>;
  loadDocket: () => Promise<void>;
  loadRecord: () => Promise<void>;
  vote: (id: string, choice: Choice, firstChoice?: Choice | null) => Promise<void>;
  callScale: (id: string, scale: Scale) => Promise<void>;
  loadFlips: () => Promise<void>;
  makeStatement: (id: string, text: string) => Promise<string | null>;
  deleteStatement: (id: string) => Promise<void>;
  agreeStatement: (id: string, key: string) => Promise<void>;
  reportStatement: (id: string, key: string, reason: string) => Promise<void>;
  blockStatement: (id: string, key: string) => Promise<void>;
  setStatementsOff: (id: string, off: boolean) => Promise<void>;
  loadNotices: () => Promise<void>;
  appeal: (text: string, itemID: string | null) => Promise<void>;
  giveConsent: () => Promise<void>;
  callVerdict: (id: string) => Promise<CourtCase>;
  reviewSentence: (id: string, choice: Review) => Promise<void>;
  submitDefense: (id: string, defense: string) => Promise<void>;
  sendRebuttal: (id: string, text: string) => Promise<void>;
  continueOneSided: (id: string) => Promise<void>;
  makePrivate: (id: string) => Promise<void>;
  countShare: (id: string) => Promise<void>;
  approveCard: (id: string, ok: boolean) => Promise<void>;
  report: (id: string, reason?: string) => Promise<void>;
  block: (id: string) => Promise<void>;
  requestRemoval: (id: string, reason: string) => Promise<void>;
  deleteCase: (id: string) => Promise<void>;
  fileCase: (input: NewCaseInput) => Promise<{ courtCase: CourtCase; held: string | null }>;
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
  flips: [],
  notices: null,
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
        vote: async (id, choice, firstChoice = null) => {
          await act(id, 'vote', { choice, firstChoice });
        },
        callScale: async (id, scale) => {
          await act(id, 'scale', { scale });
        },
        loadFlips: async () => {
          const { cases } = await apiGet<{ cases: FlipCase[] }>('/court/flips');
          set({ flips: cases });
        },
        makeStatement: async (id, text) => {
          const { case: c, held } = await apiPost<{ case: CourtCase; held: string | null }>(`/court/cases/${id}/statements`, { text });
          put(c);
          return held;
        },
        deleteStatement: async (id) => {
          const { case: c } = await apiDelete<{ case: CourtCase }>(`/court/cases/${id}/statements/mine`);
          put(c);
        },
        agreeStatement: async (id, key) => {
          await act(id, `statements/${key}/agree`);
        },
        reportStatement: async (id, key, reason) => {
          await act(id, `statements/${key}/report`, { reason });
        },
        blockStatement: async (id, key) => {
          await act(id, `statements/${key}/block`);
        },
        setStatementsOff: async (id, off) => {
          await act(id, 'statements-off', { off });
        },
        loadNotices: async () => {
          set({ notices: await apiGet<Notices>('/court/notices') });
        },
        appeal: async (text, itemID) => {
          await apiPost('/court/appeals', { text, itemID });
          await get().loadNotices();
        },
        giveConsent: async () => {
          await apiPost('/court/consent');
          const notices = get().notices;
          if (notices) set({ notices: { ...notices, aiConsent: true } });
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
        approveCard: async (id, ok) => {
          await act(id, 'card-approval', { ok });
        },
        report: async (id, reason) => {
          await apiPost(`/court/cases/${id}/report`, { reason });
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
          const { case: c, held } = await apiPost<{ case: CourtCase; held?: string | null }>('/court/cases', input);
          put(c);
          return { courtCase: c, held: held ?? null };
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
        flips: s.flips,
        ownedJudges: s.ownedJudges,
        seatedCelebrated: s.seatedCelebrated,
      }),
    },
  ),
);
