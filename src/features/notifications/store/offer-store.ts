import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import { zustandStorage } from '@/lib/storage';

interface OfferState {
  /** Notifications were offered on this phone, so they aren't offered again. */
  offered: boolean;
  markOffered: () => void;
}

export const useOfferStore = create<OfferState>()(
  persist((set) => ({ offered: false, markOffered: () => set({ offered: true }) }), {
    name: 'notification-offer',
    storage: createJSONStorage(() => zustandStorage),
  }),
);
