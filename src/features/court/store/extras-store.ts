import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

import type { Judge } from '@/features/court/types/court';
import type { AftermathCase, CalendarDay, DayTheme, Divide, Month, WeekJudge } from '@/features/court/types/extras';
import { apiGet } from '@/lib/api';
import { zustandStorage } from '@/lib/storage';

interface ExtrasData {
  theme: DayTheme | null;
  weekJudge: WeekJudge | null;
  aftermaths: AftermathCase[];
  divide: Divide | null;
  months: Partial<Record<'this' | 'last', Month>>;
  /** The month whose recap card on Home was put away. */
  monthSeen: string | null;
}

interface ExtrasState extends ExtrasData {
  setTheme: (theme: DayTheme | null) => void;
  setWeekJudge: (judge: Judge | null | undefined, ends: string | undefined) => void;
  /** Asks for the Judge of the Week, once a week. */
  loadWeekJudge: () => Promise<void>;
  loadCalendar: () => Promise<CalendarDay[]>;
  loadStories: () => Promise<void>;
  loadMonth: (which: 'this' | 'last') => Promise<Month>;
  markMonthSeen: (month: string) => void;
  reset: () => void;
}

const EMPTY: ExtrasData = { theme: null, weekJudge: null, aftermaths: [], divide: null, months: {}, monthSeen: null };

/** Still this week's judge, or null once Monday has come. */
export const freeJudge = (week: WeekJudge | null, now = Date.now()): Judge | null => (week && Date.parse(week.ends) > now ? week.judge : null);

export const useExtrasStore = create<ExtrasState>()(
  persist(
    (set, get) => ({
      ...EMPTY,
      setTheme: (theme) => set({ theme }),
      setWeekJudge: (judge, ends) => set({ weekJudge: judge && ends ? { judge, ends } : null }),
      loadWeekJudge: async () => {
        if (freeJudge(get().weekJudge)) return;
        const reply = await apiGet<{ week?: Judge | null; weekEnds?: string }>('/judges');
        get().setWeekJudge(reply.week, reply.weekEnds);
      },
      loadCalendar: async () => (await apiGet<{ days: CalendarDay[] }>('/court/calendar')).days,
      loadStories: async () => {
        const { aftermaths, divide } = await apiGet<{ aftermaths: AftermathCase[]; divide: Divide | null }>('/court/stories');
        set({ aftermaths, divide });
      },
      loadMonth: async (which) => {
        const { month } = await apiGet<{ month: Month }>(`/court/month?which=${which}`);
        set({ months: { ...get().months, [which]: month } });
        return month;
      },
      markMonthSeen: (monthSeen) => set({ monthSeen }),
      reset: () => set(EMPTY),
    }),
    {
      name: 'extras',
      storage: createJSONStorage(() => zustandStorage),
      partialize: ({ theme, weekJudge, aftermaths, divide, monthSeen }) => ({ theme, weekJudge, aftermaths, divide, monthSeen }),
    },
  ),
);
