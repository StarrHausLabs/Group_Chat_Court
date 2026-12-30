import { Presets } from 'react-native-pulsar';

import { useSettingsStore } from '@/features/settings/store/settings-store';

const on = () => useSettingsStore.getState().vibrationOn;

const KNOCK_GAP_MS = 90;

/** Every vibration in the app goes through here, so the one Vibration switch covers all of them. */
export const buzz = {
  tap: () => {
    if (on()) Presets.System.selection();
  },
  medium: () => {
    if (on()) Presets.System.impactMedium();
  },
  heavy: () => {
    if (on()) Presets.System.impactHeavy();
  },
  success: () => {
    if (on()) Presets.System.notificationSuccess();
  },
  warning: () => {
    if (on()) Presets.System.notificationWarning();
  },
  /** The gavel landing: one hard hit, and a second as it settles on the block. */
  gavel: () => {
    if (!on()) return;
    Presets.System.impactHeavy();
    setTimeout(() => Presets.System.impactHeavy(), KNOCK_GAP_MS);
  },
};
