/** The invite in whatever was pasted: the whole link from the email, or only the code. */
export function inviteTokenIn(text: string): string | null {
  return text.match(/ninv_[\w-]+/)?.[0] ?? null;
}
