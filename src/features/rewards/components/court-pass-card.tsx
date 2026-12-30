import { Button } from 'heroui-native';
import { useEffect, useState } from 'react';

import { Card } from '@/components/card';
import { pressHaptic } from '@/components/pressable';
import { Text } from '@/components/text';
import { useAdsStore } from '@/features/ads/store/ads-store';
import { SerifText } from '@/features/court/components/serif-text';
import { passLength, useCourtPass } from '@/features/rewards/hooks/use-court-pass';
import { useRewardsStore } from '@/features/rewards/store/rewards-store';
import { playRewardedAd } from '@/features/rewards/utils/rewarded-ad';

/** Watch one ad, get 30 minutes of everything. Shows the time left while a pass is running. */
export function CourtPassCard() {
  const minutes = useCourtPass();
  const left = useRewardsStore((s) => s.rewards?.adPassesLeft ?? 0);
  const adsOn = useAdsStore((s) => s.config?.enabled === true);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    useRewardsStore.getState().load().catch(() => {});
    useAdsStore.getState().load().catch(() => {});
  }, []);

  const watch = async () => {
    pressHaptic();
    setNote(null);
    setBusy(true);
    try {
      const result = await playRewardedAd();
      if (result === 'earned') await useRewardsStore.getState().claimAd();
      else setNote(result === 'skipped' ? 'Watch to the end to get the pass.' : 'No video is available right now. Try again later.');
    } catch (e) {
      setNote(e instanceof Error ? e.message : 'The pass didn’t go through. Try again.');
    } finally {
      setBusy(false);
    }
  };

  const canWatch = adsOn && left > 0;
  if (!minutes && !canWatch) return null;

  return (
    <Card tone="gold">
      <SerifText testID="court-pass" className="text-2xl text-gold">
        {minutes ? `Court Pass: ${passLength(minutes)} left` : 'Get a free Court Pass'}
      </SerifText>
      <Text className="text-sm leading-5 text-foreground">
        {minutes ? 'Every judge, theme and card style is open. Cases you file now keep their judge.' : 'Watch one ad and use every judge, theme and card style for 30 minutes.'}
      </Text>
      {canWatch ? (
        <Button testID="watch-pass" variant={minutes ? 'secondary' : 'primary'} onPress={watch} isDisabled={busy}>
          {busy ? 'Loading the ad…' : minutes ? 'Watch another, add 30 minutes' : 'Watch an ad'}
        </Button>
      ) : null}
      {canWatch ? <Text className="text-xs text-muted">{left === 1 ? '1 left today. Always optional.' : `${left} left today. Always optional.`}</Text> : null}
      {note ? <Text className="text-sm text-danger">{note}</Text> : null}
    </Card>
  );
}
