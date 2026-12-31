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

/** They said "Not now" to the AI notice, so nothing was sent. */
export class ConsentDeclined extends Error {
  constructor() {
    super('Nothing was sent. You need to agree before OpenAI can check what you write.');
  }
}

/** Sends, and if this person hasn't yet agreed to the AI notice, asks once and sends again. */
export async function withConsent<T>(send: () => Promise<T>): Promise<T> {
  try {
    return await send();
  } catch (e) {
    if (!(e instanceof ApiError) || e.code !== 'ai_consent') throw e;
    if (!(await askForConsent(e.body.message))) throw new ConsentDeclined();
    await useCourtStore.getState().giveConsent();
    return send();
  }
}

/** The one AI notice, used before the first thing someone writes and by the switch in Profile. */
export function askForConsent(message?: string): Promise<boolean> {
  return agree({
    title: 'OpenAI checks what you write',
    message:
      message ??
      'Your username and what you write here are sent to OpenAI, an AI service, to check them against the rules. Cases are also sent to write the judge’s sentence, with the names on them. Your email and how you voted are never sent. You can turn this off in Profile.',
    confirmLabel: 'I agree',
  });
}
