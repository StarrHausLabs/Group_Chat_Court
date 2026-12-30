import { create } from 'zustand';

export interface Pick {
  title: string;
  message?: string;
  options: string[];
  onPick: (option: string) => void;
}

interface PickerState {
  pick: Pick | null;
  open: (pick: Pick) => void;
  close: () => void;
}

/** What the option sheet is showing. Android's own dialogs hold 3 buttons at most, so longer lists go here. */
export const usePickerStore = create<PickerState>()((set) => ({
  pick: null,
  open: (pick) => set({ pick }),
  close: () => set({ pick: null }),
}));
