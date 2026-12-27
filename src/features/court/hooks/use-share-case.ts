import * as Clipboard from 'expo-clipboard';
import * as Sharing from 'expo-sharing';
import { useRef, useState } from 'react';
import { Platform, Share, type View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { useCourtStore } from '@/features/court/store/court-store';
import type { CourtCase } from '@/features/court/types/court';
import { caseLink } from '@/features/court/utils/links';
import { DISCLAIMER, findingLine } from '@/features/court/utils/verdicts';

/** Opens the share sheet. False when there isn't one, as in some browsers. */
export async function shareText(message: string, url?: string): Promise<boolean> {
  try {
    await Share.share(url ? { message, url } : { message });
    return true;
  } catch (e) {
    // Closing a browser's share sheet also lands here, and isn't a failure.
    return e instanceof Error && e.name === 'AbortError';
  }
}

export function useShareCase(courtCase: CourtCase | undefined) {
  const card = useRef<View>(null);
  const [copied, setCopied] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const canShareImage = Platform.OS !== 'web';

  if (!courtCase?.canShare) return { card, copied, sharing, error, canShareImage, share: null, copyLink: null, shareImage: null };

  const link = caseLink(courtCase.id);
  const message = courtCase.ruling
    ? `The jury has decided: ${courtCase.title}\n${findingLine(courtCase.ruling, courtCase)}${courtCase.verdict ? `\nSentence: ${courtCase.verdict.sentence}` : ''}\n${DISCLAIMER}\n${link}`
    : `You’re on the jury: ${courtCase.title}\n${link}`;

  const picture = async () => {
    const uri = await captureRef(card, { format: 'png', quality: 1, width: 1080, height: 1920 });
    return uri.startsWith('file://') ? uri : `file://${uri}`;
  };

  // Shares move a case up in Juicy Cases. Losing one doesn't matter to the person sharing.
  const count = () => useCourtStore.getState().countShare(courtCase.id).catch(() => {});

  const run = async (fn: () => Promise<void>, failed: string) => {
    setSharing(true);
    setError(null);
    try {
      await fn();
      count();
    } catch {
      setError(failed);
    } finally {
      setSharing(false);
    }
  };

  const copyLink = () =>
    run(async () => {
      await Clipboard.setStringAsync(link);
      setCopied(true);
    }, 'The link didn’t copy. Try again.');

  const share = () =>
    run(async () => {
      // iPhone's sheet takes the card and the link together. Android's takes text, so the card has its own button.
      const image = Platform.OS === 'ios' ? await picture().catch(() => undefined) : undefined;
      if (await shareText(message, image)) return;
      await Clipboard.setStringAsync(link);
      setCopied(true);
    }, 'The share sheet didn’t open. Copy the link instead.');

  const shareImage = () =>
    run(async () => {
      await Sharing.shareAsync(await picture(), { mimeType: 'image/png', dialogTitle: 'Share this case' });
    }, 'The card couldn’t be made. Share the link instead.');

  return { card, copied, sharing, error, canShareImage, share, copyLink, shareImage };
}
