import { Button } from 'heroui-native';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { Card } from '@/components/card';
import { pressHaptic } from '@/components/pressable';
import { Text } from '@/components/text';
import { useAdsStore } from '@/features/ads/store/ads-store';
import { adsModule, prepareAds, requestOptions, unitID } from '@/features/ads/utils/admob';
import { ChoiceChips } from '@/features/court/components/choice-chips';
import { MonoText } from '@/features/court/components/mono-text';
import { SerifText } from '@/features/court/components/serif-text';
import type { CourtCase, Judge } from '@/features/court/types/court';
import { judgeName } from '@/features/court/utils/verdicts';
import { apiGet } from '@/lib/api';

const NO_UNLOCKS: never[] = [];

/** Optional rewarded video: one other judge's take on this one closed case. Stays even with Remove Ads. */
export function BonusJudge({ courtCase }: { courtCase: CourtCase }) {
  const config = useAdsStore((s) => s.config);
  const unlocks = useAdsStore((s) => s.unlocks[courtCase.id] ?? NO_UNLOCKS);
  const [judges, setJudges] = useState<Judge[]>([]);
  const [pick, setPick] = useState<Judge | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const eligible =
    config?.enabled === true && courtCase.closed && !!courtCase.ruling && courtCase.ruling !== 'hung' && !courtCase.paused && !courtCase.underReview && !courtCase.verdict?.serious;

  useEffect(() => {
    if (!eligible) return;
    useAdsStore.getState().loadUnlocks(courtCase.id).catch(() => {});
    apiGet<{ products: { judge: Judge }[] }>('/judges')
      .then((r) => setJudges(r.products.map((p) => p.judge)))
      .catch(() => {});
  }, [eligible, courtCase.id]);

  if (!eligible) return null;
  const options = judges.filter((j) => j !== courtCase.judge && !unlocks.some((u) => u.judge === j));
  const chosen = pick && options.includes(pick) ? pick : (options[0] ?? null);

  const watch = async () => {
    pressHaptic();
    const ads = adsModule();
    if (!chosen) return;
    if (!ads) return setMessage('Bonus judges need the latest version of the app.');
    setMessage(null);
    setBusy(true);
    const prepared = await prepareAds();
    const id = unitID('rewarded', prepared.realAds);
    if (!prepared.canRequest || !id) {
      setBusy(false);
      return setMessage('Ads can’t play on this device right now.');
    }
    const ad = ads.RewardedAd.createForAdRequest(id, requestOptions(prepared.personalized));
    let earned = false;
    const subs = [
      ad.addAdEventListener(ads.RewardedAdEventType.LOADED, () => ad.show().catch(() => setBusy(false))),
      ad.addAdEventListener(ads.RewardedAdEventType.EARNED_REWARD, () => {
        earned = true;
      }),
      ad.addAdEventListener(ads.AdEventType.ERROR, () => {
        setBusy(false);
        setMessage('No video is available right now. Try again later.');
      }),
      ad.addAdEventListener(ads.AdEventType.CLOSED, async () => {
        for (const s of subs) s();
        if (!earned) return setBusy(false);
        try {
          await useAdsStore.getState().reward(courtCase.id, chosen);
        } catch (e) {
          setMessage(e instanceof Error ? e.message : 'The bonus judge couldn’t be reached.');
        } finally {
          setBusy(false);
        }
      }),
    ];
    ad.load();
  };

  return (
    <View className="gap-6">
      {unlocks.map((u) => (
        <Card key={u.judge}>
          <MonoText className="text-xs tracking-widest text-gold">BONUS SENTENCE · {judgeName(u.judge).toUpperCase()}</MonoText>
          <Text className="text-base leading-6 text-foreground">{u.sentence}</Text>
        </Card>
      ))}
      {chosen ? (
        <Card>
          <SerifText className="text-lg font-semibold text-foreground">Hear it from another judge</SerifText>
          <ChoiceChips options={options.map((j) => ({ value: j as Judge | null, label: judgeName(j) }))} value={chosen} onChange={setPick} />
          {busy ? (
            <ActivityIndicator />
          ) : (
            <Button testID="watch-bonus" variant="secondary" isDisabled={(config?.rewardsLeft ?? 0) === 0} onPress={watch}>
              {`Watch an ad to hear this case from ${judgeName(chosen)}`}
            </Button>
          )}
          <Text className="text-sm text-muted">
            {config && config.rewardsLeft > 0 ? `Optional. Unlocks this judge for this case only. ${config.rewardsLeft} left today.` : 'That’s 3 bonus judges today. Come back tomorrow.'}
          </Text>
          {message ? <Text className="text-sm text-danger">{message}</Text> : null}
        </Card>
      ) : null}
    </View>
  );
}
