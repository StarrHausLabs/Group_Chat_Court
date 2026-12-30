import * as Crypto from 'expo-crypto';

import { tokenStorage } from '@/lib/auth';

const KEY = 'court_device';
let code: string | null = null;

/**
 * A random code made once per phone, sent with votes so one phone can't vote twice on a case.
 * It holds nothing about the phone or the person. Kept with the sign-in keys, so it outlives signing out.
 */
export async function deviceCode(): Promise<string> {
  if (code) return code;
  const saved = await tokenStorage.getItemAsync(KEY).catch(() => null);
  if (saved) return (code = saved);
  code = Crypto.randomUUID();
  await tokenStorage.setItemAsync(KEY, code).catch(() => {});
  return code;
}
