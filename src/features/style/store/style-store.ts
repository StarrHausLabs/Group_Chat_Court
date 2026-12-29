import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { StyleState } from '@/features/style/types/style';
import { zustandStorage } from '@/lib/storage';

export const useStyleStore = create<StyleState>()(
  persist(
    (set) => ({
      theme: 'classic',
      cardLook: 'classic',
      preview: null,
      owned: [],
      setTheme: (theme) => set({ theme, preview: null }),
      setCardLook: (cardLook) => set({ cardLook }),
      setPreview: (preview) => set({ preview }),
      setOwned: (owned) => set({ owned }),
    }),
    {
      name: 'style',
      storage: createJSONStorage(() => zustandStorage),
      partialize: ({ theme, cardLook, owned }) => ({ theme, cardLook, owned }),
    },
  ),
);
