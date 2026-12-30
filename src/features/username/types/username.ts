/** unknown: not checked yet, or the server couldn't be reached. Nobody is locked out over that. */
export type UsernameStatus = 'unknown' | 'needed' | 'set';

export interface UsernameCheck {
  ok: boolean;
  message: string;
  suggestions: string[];
}
