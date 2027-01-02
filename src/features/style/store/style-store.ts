import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { StyleState } from '@/features/style/types/style';
import { PREVIEW_MS, today } from '@/features/style/utils/preview';
import { zustandStorage } from '@/lib/storage';

export const useStyleStore = create<StyleState>()(
  persist(
    (set, get) => ({
      theme: 'classic',
      courtHours: 'auto',
      cardLook: 'classic',
      preview: null,
      previewEnds: null,
      previewOver: null,
      tried: {},
      owned: [],
      allAccess: false,
      setTheme: (theme) => set({ theme, preview: null, previewEnds: null, previewOver: null }),
      setCourtHours: (courtHours) => set({ courtHours }),
      setCardLook: (cardLook) => set({ cardLook }),
      startPreview: (preview) => {
        if (get().tried[preview] === today()) return;
        set({ preview, previewEnds: Date.now() + PREVIEW_MS, previewOver: null, tried: { ...get().tried, [preview]: today() } });
      },
      endPreview: (timeUp = false) => set({ preview: null, previewEnds: null, previewOver: timeUp ? get().preview : null }),
      setOwned: (owned, allAccess) => set({ owned, allAccess }),
    }),
    {
      name: 'style',
      storage: createJSONStorage(() => zustandStorage),
      partialize: ({ theme, courtHours, cardLook, tried, owned, allAccess }) => ({ theme, courtHours, cardLook, tried, owned, allAccess }),
    },
  ),
);
