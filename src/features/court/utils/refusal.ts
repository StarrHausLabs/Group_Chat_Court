import { router } from 'expo-router';

import { askToConfirm } from '@/features/auth/utils/verify-email';
import { useCourtStore } from '@/features/court/store/court-store';
import { ApiError } from '@/lib/api';
import { agree } from '@/lib/confirm';

export const REPORT_REASONS = [
  'Harassment or bullying',
  'Hate or slurs',
  'Names or identifying details',
  'Sexual or inappropriate',
  'Threat or someone in danger',
  'Made up or misleading',
  'Bot or fake account',
  'What the AI judge wrote',
  'Too serious for this app',
  'Something else',
];

/**
 * The words to show when the court refuses something. The server's message already names the
 * part that broke the rules, without repeating it. Opens support resources when someone may be in danger.
 */
export function explainRefusal(e: unknown, fallback: string): string {
  if (!(e instanceof Error)) return fallback;
  if (e instanceof ApiError && e.code === 'verify_email') void askToConfirm();
  if (e instanceof ApiError && e.body.support) router.push('/support');
  return e.message || fallback;
}

/** Sends, and if this person hasn't yet agreed to the AI notice, asks once and sends again. */
export async function withConsent<T>(send: () => Promise<T>): Promise<T> {
  try {
    return await send();
  } catch (e) {
    if (!(e instanceof ApiError) || e.code !== 'ai_consent') throw e;
    const provider = e.body.provider ?? 'OpenAI';
    const yes = await agree({
      title: 'The AI judge reads this',
      message:
        e.body.message ??
        `To write the sentence, what you write here is sent to an AI service run by ${provider}. Leave out real names and anything private.`,
      confirmLabel: 'I agree',
    });
    if (!yes) throw new Error('Nothing was posted. You need to agree before the AI judge can read what you write.');
    await useCourtStore.getState().giveConsent();
    return send();
  }
}
