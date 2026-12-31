import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { ConsentDeclined, withConsent } from '@/features/court/utils/refusal';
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
          const me = await withConsent(() => apiPost<{ nickname: string; listed: boolean }>('/jurors/me', { nickname: name }));
          set({ name: me.nickname, listed: me.listed, status: 'set' });
          return null;
        } catch (e) {
          if (e instanceof ConsentDeclined) return { ok: false, retry: true, message: e.message, suggestions: [] };
          if (!(e instanceof ApiError)) return { ok: false, retry: true, message: 'You look offline. Check your connection and try again.', suggestions: [] };
          if (e.status >= 500) return { ok: false, retry: true, message: 'That didn’t save. Try again.', suggestions: [] };
          return { ok: false, message: e.message, suggestions: e.body.suggestions ?? [] };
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
