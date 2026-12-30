import { APP_SCHEME, authClient } from '@/lib/auth';
import { agree, explain } from '@/lib/confirm';

/** Where the link in the email lands once it's tapped: back in the app. */
export const VERIFIED_URL = `${APP_SCHEME}://`;

/** Emails a new confirmation link to whoever is signed in. */
export async function sendConfirmation(): Promise<void> {
  const session = await authClient.getSession();
  const email = session?.data?.user?.email;
  if (!email) return explain('It didn’t send', 'Check your connection and try again.');
  const { error } = await authClient.sendVerificationEmail({ email, callbackURL: VERIFIED_URL });
  if (error) explain('It didn’t send', error.status === 429 ? 'That’s a lot of tries. Wait a minute, then try again.' : 'Try again in a minute.');
  else explain('Check your email', `We sent a link to ${email}. Open it on this phone, then come back. Look in spam if it isn’t there in a few minutes.`);
}

/** Shown when a vote, case or comment is turned away for want of a confirmed email. */
export async function askToConfirm(): Promise<void> {
  const yes = await agree({
    title: 'Confirm your email',
    message: 'Real people only. Tap the link in the email you got when you signed up, and you can vote, file and comment.',
    confirmLabel: 'Send it again',
  });
  if (yes) await sendConfirmation().catch(() => explain('It didn’t send', 'Check your connection and try again.'));
}
