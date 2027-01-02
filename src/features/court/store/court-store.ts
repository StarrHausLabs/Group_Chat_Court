import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { useExtrasStore } from '@/features/court/store/extras-store';
import type { DayTheme } from '@/features/court/types/extras';
import type { Choice, CourtCase, CourtRecord, DocketEntry, FlipCase, HotCase, HotSort, Judge, Need, NewCaseInput, Notices, Scale, UpdateKind } from '@/features/court/types/court';
import type { AvatarParts } from '@/features/court/types/avatar';
import { asAvatar } from '@/features/court/utils/avatar';
import { ApiError, apiDelete, apiGet, apiPost } from '@/lib/api';
import { zustandStorage } from '@/lib/storage';

/** Same words as the report list and the server's AI_JUDGE. */
const AI_JUDGE = 'What the AI judge wrote';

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
  /** Cases whose verdict clip has already played here. */
  clipsSeen: Record<string, true>;
  /** The gavel and stamp sounds. */
  soundOn: boolean;
  /** The juror's drawn avatar, once they make one. */
  avatar: AvatarParts | null;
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
  withdrawConsent: () => Promise<void>;
  callVerdict: (id: string) => Promise<CourtCase>;
  markClipSeen: (id: string) => void;
  setSoundOn: (on: boolean) => void;
  loadAvatar: () => Promise<void>;
  saveAvatar: (parts: AvatarParts) => Promise<void>;
  submitDefense: (id: string, defense: string) => Promise<void>;
  sendRebuttal: (id: string, text: string) => Promise<void>;
  askInfo: (id: string, need: Need) => Promise<void>;
  addInfo: (id: string, text: string) => Promise<void>;
  tellAftermath: (id: string, kind: UpdateKind, text: string) => Promise<void>;
  continueOneSided: (id: string) => Promise<void>;
  makePrivate: (id: string) => Promise<void>;
  countShare: (id: string) => Promise<void>;
  approveCard: (id: string, ok: boolean) => Promise<void>;
  report: (id: string, reason?: string) => Promise<void>;
  reportSentence: (id: string) => Promise<void>;
  /** True when this flag was the one that took the case out of public view. */
  flagMadeUp: (id: string) => Promise<boolean>;
  block: (id: string) => Promise<void>;
  requestRemoval: (id: string, reason: string) => Promise<void>;
  deleteCase: (id: string) => Promise<void>;
  fileCase: (input: NewCaseInput) => Promise<{ courtCase: CourtCase; held: string | null }>;
  join: (code: string) => Promise<string>;
  claim: (key: string) => Promise<string>;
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
  clipsSeen: {},
  soundOn: true,
  avatar: null,
};

export const useCourtStore = create<CourtState>()(
  persist(
    (set, get) => {
      const put = (c: CourtCase) => {
        // A case without both names is an old or broken reply. Saving it would break Home on every open.
        if (typeof c?.sideA !== 'string' || typeof c.sideB !== 'string') throw new Error('This case didn’t load properly. Pull down to try again.');
        set({ cases: { ...get().cases, [c.id]: c } });
      };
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
          const { case: c, theme } = await apiGet<{ case: CourtCase; theme?: DayTheme | null }>('/court/daily');
          put(c);
          set({ dailyID: c.id });
          useExtrasStore.getState().setTheme(theme ?? null);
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
        withdrawConsent: async () => {
          await apiDelete('/court/consent');
          const notices = get().notices;
          if (notices) set({ notices: { ...notices, aiConsent: false } });
        },
        callVerdict: (id) => act(id, 'verdict'),
        submitDefense: async (id, defense) => {
          await act(id, 'defense', { defense });
        },
        sendRebuttal: async (id, text) => {
          await act(id, 'rebuttal', { text });
        },
        askInfo: async (id, need) => {
          await act(id, 'ask-info', { need });
        },
        addInfo: async (id, text) => {
          await act(id, 'add-info', { text });
        },
        tellAftermath: async (id, kind, text) => {
          await act(id, 'aftermath', { kind, text });
          // Home asked them for it, and now it's told.
          set({ docket: get().docket.map((d) => (d.id === id && d.news === 'tell_us' ? { ...d, news: null } : d)) });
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
        reportSentence: async (id) => {
          await apiPost(`/court/cases/${id}/report`, { reason: AI_JUDGE });
        },
        flagMadeUp: async (id) => {
          const { hidden } = await apiPost<{ hidden: boolean }>(`/court/cases/${id}/made-up`);
          if (hidden) set({ hot: {} });
          return hidden;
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
        setOwnedJudges: (owned) => set({ ownedJudges: owned }),
        markSeated: () => set({ seatedCelebrated: true }),
        markClipSeen: (id) => set({ clipsSeen: { ...get().clipsSeen, [id]: true } }),
        setSoundOn: (soundOn) => set({ soundOn }),
        loadAvatar: async () => {
          const reply = await apiGet<{ avatar: unknown }>('/jurors/avatar');
          set({ avatar: asAvatar(reply.avatar) });
        },
        saveAvatar: async (parts) => {
          const reply = await apiPost<{ avatar: unknown }>('/jurors/avatar', { avatar: parts });
          set({ avatar: asAvatar(reply.avatar) ?? parts });
        },
        reset: () => {
          useExtrasStore.getState().reset();
          set(EMPTY);
        },
        wipe: async () => {
          await apiDelete('/court/me');
          get().reset();
        },
      };
    },
    {
      name: 'court',
      // 3: version 2 could hold nameless cases, saved while the live service was older than the app.
      version: 3,
      // Older versions saved cases in an old shape. They load again from the server.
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
        clipsSeen: s.clipsSeen,
        soundOn: s.soundOn,
        avatar: s.avatar,
      }),
    },
  ),
);
