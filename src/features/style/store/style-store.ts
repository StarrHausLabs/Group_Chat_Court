import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { StyleState } from '@/features/style/types/style';
import { zustandStorage } from '@/lib/storage';

export const useStyleStore = create<StyleState>()(
  persist(
    (set) => ({
      theme: 'classic',
      courtHours: 'auto',
      cardLook: 'classic',
      preview: null,
      owned: [],
      allAccess: false,
      setTheme: (theme) => set({ theme, preview: null }),
      setCourtHours: (courtHours) => set({ courtHours }),
      setCardLook: (cardLook) => set({ cardLook }),
      setPreview: (preview) => set({ preview }),
      setOwned: (owned, allAccess) => set({ owned, allAccess }),
    }),
    {
      name: 'style',
      storage: createJSONStorage(() => zustandStorage),
      partialize: ({ theme, courtHours, cardLook, owned, allAccess }) => ({ theme, courtHours, cardLook, owned, allAccess }),
    },
  ),
);
