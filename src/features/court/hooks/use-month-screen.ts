import * as Sharing from 'expo-sharing';
import { useEffect, useRef, useState } from 'react';
import { Platform, type View } from 'react-native';
import { captureRef } from 'react-native-view-shot';

import { shareText } from '@/features/court/hooks/use-share-case';
import { useExtrasStore } from '@/features/court/store/extras-store';
import { monthName } from '@/features/court/utils/month';

type Which = 'this' | 'last';

export function useMonthScreen(first: Which) {
  const [which, setWhich] = useState<Which>(first);
  const month = useExtrasStore((s) => s.months[which]);
  const loadMonth = useExtrasStore((s) => s.loadMonth);
  const [error, setError] = useState<string | null>(null);
  const [shareError, setShareError] = useState<string | null>(null);
  const [sharing, setSharing] = useState(false);
  const card = useRef<View>(null);

  useEffect(() => {
    setError(null);
    loadMonth(which).catch((e) => setError(e instanceof Error ? e.message : 'Your month didn’t load. Try again.'));
  }, [which, loadMonth]);

  const share = async () => {
    if (!month) return;
    setSharing(true);
    setShareError(null);
    const message = `I judged ${month.votes} petty ${month.votes === 1 ? 'case' : 'cases'} in ${monthName(month.month)} on Mountain v. Molehill.`;
    try {
      if (Platform.OS === 'web') {
        await shareText(message);
        return;
      }
      const uri = await captureRef(card, { format: 'png', quality: 1, width: 1080, height: 1920 });
      const file = uri.startsWith('file://') ? uri : `file://${uri}`;
      // iPhone's sheet takes the picture and the words together. Android's takes one or the other.
      if (Platform.OS === 'ios') await shareText(message, file);
      else await Sharing.shareAsync(file, { mimeType: 'image/png', dialogTitle: 'Share my recap' });
    } catch {
      setShareError('The picture couldn’t be made. Try again.');
    } finally {
      setSharing(false);
    }
  };

  return { which, setWhich, month, error, share, sharing, shareError, card };
}
