export type Density = 'compact' | 'cozy' | 'spacious';

export interface SettingsState {
  density: Density;
  /** Every vibration in the app: the gavel, the stamp and taps. */
  vibrationOn: boolean;
  setDensity: (density: Density) => void;
  setVibrationOn: (on: boolean) => void;
}
