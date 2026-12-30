import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { zustandStorage } from '@/lib/storage';

interface WelcomeState {
  /** The welcome screen has been read on this phone. */
  seen: boolean;
  markSeen: () => void;
}

export const useWelcomeStore = create<WelcomeState>()(
  persist((set) => ({ seen: false, markSeen: () => set({ seen: true }) }), {
    name: 'welcome',
    storage: createJSONStorage(() => zustandStorage),
    partialize: ({ seen }) => ({ seen }),
  }),
);
