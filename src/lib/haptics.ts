import { Presets } from 'react-native-pulsar';

import { useSettingsStore } from '@/features/settings/store/settings-store';

const on = () => useSettingsStore.getState().vibrationOn;

/** When the library's gavel lands its second knock. The gavel sound uses the same gap. */
const KNOCK_GAP_MS = 190;

/** Every vibration in the app goes through here, so the one Vibration switch covers all of them. */
export const buzz = {
  tap: () => {
    if (on()) Presets.System.selection();
  },
  medium: () => {
    if (on()) Presets.System.impactMedium();
  },
  heavy: () => {
    if (!on()) return;
    Presets.System.impactHeavy();
    Presets.impact();
  },
  success: () => {
    if (on()) Presets.System.notificationSuccess();
  },
  warning: () => {
    if (on()) Presets.System.notificationWarning();
  },
  /**
   * The gavel landing: two knocks on the block. Played both ways on purpose: iPhone drops the System
   * taps when System Haptics is off in Settings, and the gavel pattern doesn't go through that switch.
   */
  gavel: () => {
    if (!on()) return;
    Presets.gavel();
    Presets.System.impactHeavy();
    setTimeout(() => Presets.System.impactHeavy(), KNOCK_GAP_MS);
  },
};
