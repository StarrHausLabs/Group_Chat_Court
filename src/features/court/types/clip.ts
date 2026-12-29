export type GavelPose = 'up' | 'mid' | 'down';
export type StampPose = 'none' | 'big' | 'landed';

/** One still moment of the verdict clip. */
export interface ClipBeat {
  gavel: GavelPose;
  /** Sideways jolt in points, for the screen shake. */
  shake: number;
  headline: boolean;
  /** How many sentence lines are showing. */
  lines: number;
  stamp: StampPose;
  outro: boolean;
}

/** A beat held for a while, as one frame of the exported clip. */
export interface ClipShot {
  beat: ClipBeat;
  seconds: number;
  /** Cross-fade frames into this shot. 0 is a hard cut. */
  fade: number;
}
