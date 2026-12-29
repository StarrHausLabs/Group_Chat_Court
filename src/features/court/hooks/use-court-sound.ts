import { setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import { useEffect } from 'react';

import { useCourtStore } from '@/features/court/store/court-store';

const GAVEL = require('../../../../assets/sounds/gavel.wav');
const STAMP = require('../../../../assets/sounds/stamp.wav');

/** The gavel knock and the stamp thud. Silent when sound is off in the app or the phone is on silent. */
export function useCourtSound() {
  const soundOn = useCourtStore((s) => s.soundOn);
  const gavel = useAudioPlayer(GAVEL);
  const stamp = useAudioPlayer(STAMP);

  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: false, interruptionMode: 'mixWithOthers' }).catch(() => undefined);
  }, []);

  const play = (player: typeof gavel) => {
    if (!useCourtStore.getState().soundOn) return;
    try {
      player.seekTo(0);
      player.play();
    } catch {
      // A sound that can't play never blocks the verdict.
    }
  };

  return { soundOn, gavel: () => play(gavel), stamp: () => play(stamp) };
}
