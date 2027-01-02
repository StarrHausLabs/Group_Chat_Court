import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { zustandStorage } from '@/lib/storage';

interface WelcomeState {
  /** How it works has been read, and no new account has been made on this phone since. */
  seen: boolean;
  markSeen: () => void;
  /** A new account always starts with How it works, even on a phone that has shown it before. */
  showAgain: () => void;
}

export const useWelcomeStore = create<WelcomeState>()(
  persist((set) => ({ seen: false, markSeen: () => set({ seen: true }), showAgain: () => set({ seen: false }) }), {
    name: 'welcome',
    storage: createJSONStorage(() => zustandStorage),
    partialize: ({ seen }) => ({ seen }),
  }),
);
