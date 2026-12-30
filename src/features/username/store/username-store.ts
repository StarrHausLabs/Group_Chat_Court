import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { UsernameCheck, UsernameStatus } from '@/features/username/types/username';
import { ApiError, apiGet, apiPost } from '@/lib/api';
import { zustandStorage } from '@/lib/storage';

interface UsernameState {
  name: string | null;
  /** Shows up in the rankings. */
  listed: boolean;
  status: UsernameStatus;
  load: () => Promise<void>;
  check: (name: string) => Promise<UsernameCheck>;
  /** Null when saved, or why not, with free names to try instead. */
  save: (name: string) => Promise<UsernameCheck | null>;
  setListed: (listed: boolean) => Promise<void>;
  reset: () => void;
}

const EMPTY = { name: null, listed: true, status: 'unknown' as UsernameStatus };

export const useUsernameStore = create<UsernameState>()(
  persist(
    (set, get) => ({
      ...EMPTY,
      load: async () => {
        const me = await apiGet<{ nickname: string | null; listed: boolean }>('/jurors/me');
        set({ name: me.nickname, listed: me.listed, status: me.nickname ? 'set' : 'needed' });
      },
      check: (name) => apiGet<UsernameCheck>(`/jurors/username?name=${encodeURIComponent(name)}`),
      save: async (name) => {
        try {
          const me = await apiPost<{ nickname: string; listed: boolean }>('/jurors/me', { nickname: name });
          set({ name: me.nickname, listed: me.listed, status: 'set' });
          return null;
        } catch (e) {
          const suggestions = e instanceof ApiError ? (e.body.suggestions ?? []) : [];
          return { ok: false, message: e instanceof Error ? e.message : 'That didn’t save. Try again.', suggestions };
        }
      },
      setListed: async (listed) => {
        const before = get().listed;
        set({ listed });
        try {
          await apiPost('/jurors/me', { listed });
        } catch (e) {
          set({ listed: before });
          throw e;
        }
      },
      reset: () => set(EMPTY),
    }),
    { name: 'username', storage: createJSONStorage(() => zustandStorage), partialize: ({ name, listed, status }) => ({ name, listed, status }) },
  ),
);
