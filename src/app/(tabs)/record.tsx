import { Button, Input } from 'heroui-native';
import { router } from 'expo-router';
import { Linking, RefreshControl, ScrollView, View } from 'react-native';
import { Switch } from '@/components/switch';
import { Text } from '@/components/text';

import { Card } from '@/components/card';
import { ListRow } from '@/components/list-row';
import { Pressable, pressHaptic } from '@/components/pressable';
import { Section } from '@/components/section';
import { useTabPadding } from '@/features/ads/hooks/use-tab-padding';
import { JurorAvatar } from '@/features/court/components/juror-avatar';
import { useCourtStore } from '@/features/court/store/court-store';
import { MonoText } from '@/features/court/components/mono-text';
import { CourtHoursPicker } from '@/features/style/components/court-hours';
import { SerifText } from '@/features/court/components/serif-text';
import { TallyBars } from '@/features/court/components/tally-bars';
import { useAdsStore } from '@/features/ads/store/ads-store';
import { useAdFreeStore } from '@/features/ads/store/ad-free-store';
import { usePurchases } from '@/features/purchases/hooks/use-purchases';
import { useRecordScreen } from '@/features/court/hooks/use-record-screen';
import { NICKNAME_MAX, RANKED_VOTES, choiceLabel, juryPersonality } from '@/features/court/utils/verdicts';
import { StatusBarScrim } from '@/components/status-bar-scrim';

export default function RecordScreen() {
  const padding = useTabPadding();
  const s = useRecordScreen();
  const avatar = useCourtStore((st) => st.avatar);
  const soundOn = useCourtStore((st) => st.soundOn);
  const setSoundOn = useCourtStore((st) => st.setSoundOn);
  const adsRemoved = useAdsStore((st) => st.config?.removeAds === true);
  const adFree = useAdFreeStore();
  const shop = usePurchases();
  const n = s.notices;
  const r = s.record;
  const persona = r ? juryPersonality(r) : null;

  const appealBox = (id: string) =>
    s.appealing === id ? (
      <View className="gap-2">
        <Input className="leading-none" testID="appeal-text" placeholder="Why should this come back?" maxLength={500} value={s.appealText} onChangeText={s.setAppealText} />
        {s.appealError ? <Text className="text-sm text-danger">{s.appealError}</Text> : null}
        <Button testID="send-appeal" onPress={() => (pressHaptic(), s.sendAppeal())}>Send appeal</Button>
      </View>
    ) : null;

  return (
    <View className="flex-1 bg-background">
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName={padding}
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={s.refreshing} onRefresh={s.onRefresh} />}>
      <View className="flex-row items-center gap-4">
        <View className="flex-1 gap-1">
          <Text className="text-3xl font-bold text-foreground">Record</Text>
          <Text className="text-sm text-muted">{s.user?.name ? `Juror ${s.user.name}` : s.user?.email}</Text>
        </View>
        {avatar ? (
          <Pressable testID="record-avatar" accessibilityLabel="Edit your juror avatar" onPress={() => router.push('/avatar')} className="rounded-full border-2 border-gold">
            <JurorAvatar parts={avatar} size={56} />
          </Pressable>
        ) : null}
      </View>

      {n?.account ? (
        <Card>
          <View testID="account-paused" className="gap-2">
            <MonoText className="text-xs tracking-widest text-guilty">ACCOUNT PAUSED</MonoText>
            <Text className="text-base leading-6 text-foreground">{n.account.message}</Text>
            {n.accountAppeal ? (
              <Text className="text-sm text-muted">Appeal {n.accountAppeal === 'open' ? 'sent. The owner will review it.' : n.accountAppeal}.</Text>
            ) : (
              <Pressable onPress={() => s.openAppeal('account')}>
                <Text className="text-sm font-semibold text-foreground underline">Appeal this pause</Text>
              </Pressable>
            )}
            {appealBox('account')}
          </View>
        </Card>
      ) : null}

      {n && n.notices.length > 0 ? (
        <Section title="Hidden by moderation">
          <Card list>
            {n.notices.map((x) => (
              <View key={x.id} className="gap-2 py-3">
                <Text className="text-base font-semibold text-foreground">Your {x.kind} was {x.status}</Text>
                <Text className="text-sm leading-5 text-muted">{x.reason}</Text>
                {x.appeal ? (
                  <Text className="text-sm text-muted">Appeal {x.appeal === 'open' ? 'sent. The owner will review it.' : x.appeal}.</Text>
                ) : null}
                {x.canAppeal && !x.appeal ? (
                  <Pressable onPress={() => s.openAppeal(x.id)}>
                    <Text className="text-sm font-semibold text-foreground underline">Appeal</Text>
                  </Pressable>
                ) : null}
                {appealBox(x.id)}
              </View>
            ))}
          </Card>
          <Text className="text-xs text-muted">Appeals go to the owner of the court, who decides each one personally.</Text>
        </Section>
      ) : null}

      {r && persona ? (
        <View className="gap-6">
          <Card>
            <MonoText className="text-xs tracking-widest text-muted">YOUR JURY PERSONALITY</MonoText>
            <SerifText className="text-3xl font-bold text-foreground">{persona.title}</SerifText>
            <Text className="text-base leading-6 text-muted">{persona.blurb}</Text>
          </Card>

          <View className="flex-row gap-3">
            {[
              { label: 'VOTES', value: String(r.votes) },
              { label: 'MATCH', value: r.match === null ? 'TBD' : `${r.match}%` },
              { label: 'FILED', value: String(r.filed) },
            ].map((stat) => (
              <View key={stat.label} className="flex-1">
                <Card>
                  <MonoText className="text-2xl font-bold text-foreground">{stat.value}</MonoText>
                  <MonoText className="text-xs tracking-widest text-muted">{stat.label}</MonoText>
                </Card>
              </View>
            ))}
          </View>

          <Card>
            <MonoText className="text-xs tracking-widest text-muted">YOUR RANK</MonoText>
            <SerifText className="text-2xl font-bold text-foreground">{r.rank ?? 'Not ranked yet'}</SerifText>
            {r.rebel ? (
              <View className="self-start rounded-lg bg-guilty px-2.5 py-1">
                <Text className="text-xs font-semibold text-danger-foreground">Rebel Juror</Text>
              </View>
            ) : null}
            <Text className="text-sm leading-5 text-muted">
              {r.rank
                ? `Your vote matched the majority on ${r.match}% of ${r.counted} closed cases. Hung juries don’t count.`
                : `${r.counted} of ${RANKED_VOTES} counted votes. A vote counts when its case closes without a hung jury.`}
            </Text>
            <Input
              className="leading-none"
              testID="juror-nickname"
              placeholder="Nickname for the leaderboard"
              maxLength={NICKNAME_MAX}
              value={s.nickname ?? r.nickname ?? ''}
              onChangeText={s.setNickname}
            />
            <Text className="text-sm text-muted">Only jurors who pick a nickname are listed. Clear it to leave.</Text>
            {s.nicknameError ? <Text className="text-sm text-danger">{s.nicknameError}</Text> : null}
            {s.nickname !== null && s.nickname !== (r.nickname ?? '') ? (
              <Button onPress={() => (pressHaptic(), s.saveNickname())}>Save nickname</Button>
            ) : null}
          </Card>

          <Card list>
            <ListRow testID="open-avatar" title={avatar ? 'Edit your juror avatar' : 'Make your juror avatar'} subtitle="Free. Original parts, no photos" onPress={() => router.push('/avatar')} />
            <ListRow title="Leaderboard" onPress={() => router.push('/ranks')} />
            <ListRow title="Judges" subtitle="Pick one or give yours a nickname" onPress={() => router.push('/judges')} />
            {s.isAdmin ? <ListRow title="Admin: review queue" onPress={() => router.push('/moderation')} /> : null}
          </Card>

          {r.mostControversial ? (
            <Section title="Your most controversial call">
              <Card list>
                <ListRow
                  title={r.mostControversial.title}
                  subtitle={`Only ${r.mostControversial.share}% of the jury agreed with you`}
                  onPress={() => r.mostControversial && router.push(`/case/${r.mostControversial.id}`)}
                />
              </Card>
            </Section>
          ) : null}

          {r.votes > 0 ? (
            <Section title="How you vote">
              <Card>
                <TallyBars counts={r.split} total={r.votes} myVote={null} names={{ sideA: 'Whoever filed', sideB: 'The other side' }} footer={`${r.votes} ${r.votes === 1 ? 'VOTE' : 'VOTES'} CAST`} />
              </Card>
            </Section>
          ) : null}

          {r.history.length > 0 ? (
            <Section title="Voting history">
              <Card list>
                {r.history.map((h) => (
                  <ListRow
                    key={h.id}
                    title={h.title}
                    subtitle={`You said ${choiceLabel(h.choice, h)} · ${h.share}% agreed`}
                    onPress={() => router.push(`/case/${h.id}`)}
                  />
                ))}
              </Card>
            </Section>
          ) : (
            <Card>
              <Text className="text-base text-muted">Vote on today’s case and your record starts here.</Text>
            </Card>
          )}
        </View>
      ) : null}

      <Section title="Purchases">
        <Card list>
          <ListRow testID="style-shop" title="Style Shop" subtitle="App themes and share card styles" onPress={() => router.push('/style-shop')} />
          {adsRemoved ? <ListRow title="Ads removed" subtitle="Thanks for supporting the court" /> : null}
          {adFree.active || (adFree.product && !adsRemoved) ? (
            <ListRow
              testID="ad-free"
              title="Ad-Free"
              subtitle={adFree.active ? 'On. Banner and feed ads are gone' : `${adFree.product?.priceString} per month. No banner or feed ads`}
              onPress={() => router.push('/ad-free')}
            />
          ) : null}
          <ListRow testID="restore-all" title={shop.busy ? 'Restoring…' : 'Restore purchases'} subtitle={adFree.active || adFree.product ? 'Judges, styles and Ad-Free' : 'Judges and styles'} onPress={shop.busy ? undefined : shop.restore} />
        </Card>
        {shop.message ? <Text className="text-sm text-muted">{shop.message}</Text> : null}
      </Section>

      <Section title="Help">
        <Card list>
          <ListRow testID="support-email" title="Contact support" subtitle="misslilamist@gmail.com" onPress={() => Linking.openURL('mailto:misslilamist@gmail.com?subject=Mountain%20v.%20Molehill')} />
          <ListRow title="Terms of use" onPress={() => router.push('/legal?doc=terms')} />
          <ListRow title="Privacy policy" onPress={() => router.push('/legal?doc=privacy')} />
        </Card>
      </Section>

      <Section title="Court hours">
        <Card>
          <CourtHoursPicker />
        </Card>
      </Section>

      <Section title="Account">
        <Card list>
          <ListRow
            title="Gavel and stamp sounds"
            subtitle="Your phone’s silent switch wins"
            right={<Switch testID="sound-switch" accessibilityLabel="Gavel and stamp sounds" isSelected={soundOn} onSelectedChange={setSoundOn} />}
          />
          <ListRow testID="open-notifications" title="Notifications" subtitle="Verdicts, answers and summonses" onPress={() => router.push('/notifications')} />
          <ListRow title="Rules of the court" onPress={() => router.push('/rules')} />
          <ListRow title="Sign out" onPress={s.signOut} />
          <ListRow title="Delete account" onPress={() => s.setDeleting(!s.deleting)} />
        </Card>
      </Section>

      {s.deleting ? (
        <Card>
          <Text className="text-sm text-foreground">Enter your password to delete your account and your personal data: cases, votes, statements and record. This can’t be undone.</Text>
          <Input className="leading-none" secureTextEntry placeholder="Password" value={s.password} onChangeText={s.setPassword} />
          {s.error ? <Text className="text-sm text-danger">{s.error}</Text> : null}
          <Button variant="danger" onPress={() => (pressHaptic(), s.closeAccount())}>
            Delete my account
          </Button>
        </Card>
      ) : null}
    </ScrollView>
    <StatusBarScrim />
    </View>
  );
}
