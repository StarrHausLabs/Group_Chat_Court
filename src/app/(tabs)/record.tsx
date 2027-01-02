import { Button, Input } from 'heroui-native';
import { router } from 'expo-router';
import { useRef } from 'react';
import { Linking, Platform, RefreshControl, View } from 'react-native';
import { KeyboardAwareScrollView, type KeyboardAwareScrollViewRef } from 'react-native-keyboard-controller';
import { Switch } from '@/components/switch';
import { Text } from '@/components/text';

import { Card } from '@/components/card';
import { ListRow } from '@/components/list-row';
import { Pressable, pressHaptic } from '@/components/pressable';
import { Section } from '@/components/section';
import { useTabPadding } from '@/features/ads/hooks/use-tab-padding';
import { JurorAvatar } from '@/features/court/components/juror-avatar';
import { useCourtSound } from '@/features/court/hooks/use-court-sound';
import { useCourtStore } from '@/features/court/store/court-store';
import { MonoText } from '@/features/court/components/mono-text';
import { CourtHoursPicker } from '@/features/style/components/court-hours';
import { SerifText } from '@/features/court/components/serif-text';
import { TallyBars } from '@/features/court/components/tally-bars';
import { useAdsStore } from '@/features/ads/store/ads-store';
import { useAdFreeStore } from '@/features/ads/store/ad-free-store';
import { usePurchases } from '@/features/purchases/hooks/use-purchases';
import { useRecordScreen } from '@/features/court/hooks/use-record-screen';
import { SCORE_RULES, choiceLabel, juryPersonality } from '@/features/court/utils/verdicts';
import { BadgeGrid } from '@/features/rewards/components/badge-grid';
import { CourtPassCard } from '@/features/rewards/components/court-pass-card';
import { useRewardsStore } from '@/features/rewards/store/rewards-store';
import { useSettingsStore } from '@/features/settings/store/settings-store';
import { FORM_ROOM, UsernameForm } from '@/features/username/components/username-form';
import { useUsernameStore } from '@/features/username/store/username-store';
import { StatusBarScrim } from '@/components/status-bar-scrim';
import { explain } from '@/lib/confirm';
import { buzz } from '@/lib/haptics';
import { openReviewPage } from '@/lib/rating';

const IDEA_MAIL = `mailto:mtnvmolehillcontact@yahoo.com?subject=${encodeURIComponent('Idea for Mountain v. Molehill')}`;

export default function RecordScreen() {
  const padding = useTabPadding();
  const s = useRecordScreen();
  const avatar = useCourtStore((st) => st.avatar);
  const soundOn = useCourtStore((st) => st.soundOn);
  const sound = useCourtSound();
  const vibrationOn = useSettingsStore((st) => st.vibrationOn);
  const setVibrationOn = useSettingsStore((st) => st.setVibrationOn);
  const username = useUsernameStore((st) => st.name);
  const listed = useUsernameStore((st) => st.listed);
  const setListed = useUsernameStore((st) => st.setListed);
  const badges = useRewardsStore((st) => st.rewards?.badges);
  const setSoundOn = useCourtStore((st) => st.setSoundOn);
  const adsRemoved = useAdsStore((st) => st.config?.removeAds === true);
  const adsOn = useAdsStore((st) => st.config?.enabled === true);
  const adFree = useAdFreeStore();
  // Nothing to remove while ads are off, so Ad-Free isn't offered until the owner turns them on.
  const offerAdFree = adsOn && !adsRemoved && adFree.product !== null;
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

  const scroll = useRef<KeyboardAwareScrollViewRef>(null);
  const showEnd = () => requestAnimationFrame(() => scroll.current?.scrollToEnd({ animated: true }));

  return (
    <View className="flex-1 bg-background">
    <KeyboardAwareScrollView
      ref={scroll}
      bottomOffset={FORM_ROOM}
      className="flex-1 bg-background"
      contentContainerClassName={padding}
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={s.refreshing} onRefresh={s.onRefresh} />}>
      <View className="flex-row items-center gap-4">
        <View className="flex-1 gap-1">
          <Text className="text-3xl font-bold text-foreground">Profile</Text>
          <Text className="text-sm text-muted">{username ?? s.user?.email}</Text>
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
        <Section title={n.notices.every((x) => x.status.startsWith('Waiting')) ? 'Waiting for review' : 'Reviews'}>
          <Card list>
            {n.notices.map((x) => (
              <View key={x.id} className="gap-2 py-3">
                <Text className="text-base font-semibold text-foreground">{`Your ${x.kind === 'nickname' ? 'username' : x.kind}: ${x.status.toLowerCase()}`}</Text>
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
              { label: 'SCORE', value: String(r.score) },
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
            <SerifText className="text-2xl font-bold text-foreground">{r.rank}</SerifText>
            <Text className="text-sm leading-5 text-foreground">{SCORE_RULES}</Text>
            {r.match === null ? null : (
              <Text className="text-sm leading-5 text-muted">{`Just for fun: you agree with the majority ${r.match}% of the time.`}</Text>
            )}
          </Card>

          <CourtPassCard />

          {badges ? (
            <Section title={`Badges · ${badges.filter((b) => b.earned).length} of ${badges.length}`}>
              <BadgeGrid badges={badges} />
            </Section>
          ) : null}

          <Card list>
            <ListRow testID="open-avatar" title={avatar ? 'Edit your juror avatar' : 'Make your juror avatar'} subtitle="Free. Original parts, no photos" onPress={() => router.push('/avatar')} />
            <ListRow testID="open-month" title="Your month in court" subtitle="How you ruled, ready to share" onPress={() => router.push('/month')} />
            <ListRow title="Leaderboard" onPress={() => router.push('/ranks')} />
            <ListRow title="Judges" subtitle="Same case, very different attitude" onPress={() => router.push('/judges')} />
            {s.isAdmin ? <ListRow title="Admin" subtitle="Ads switch, review queue and appeals" onPress={() => router.push('/moderation')} /> : null}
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
          {adFree.active || offerAdFree ? (
            <ListRow
              testID="ad-free"
              title="Ad-Free"
              subtitle={adFree.active ? 'On. Banner and feed ads are gone' : `${adFree.product?.priceString} per month. No banner or feed ads`}
              onPress={() => router.push('/ad-free')}
            />
          ) : null}
          <ListRow testID="restore-all" title={shop.busy ? 'Restoring…' : 'Restore purchases'} subtitle={adFree.active || offerAdFree ? 'Judges, styles and Ad-Free' : 'Judges and styles'} onPress={shop.busy ? undefined : shop.restore} />
        </Card>
        {shop.message ? <Text className="text-sm text-muted">{shop.message}</Text> : null}
      </Section>

      <Section title="Tell us what you think">
        <Card list>
          {Platform.OS === 'ios' ? <ListRow testID="rate-app" title="Leave a review" subtitle="Like it or not, in the App Store" onPress={() => void openReviewPage()} /> : null}
          <ListRow
            testID="suggest-idea"
            title="Suggest an idea"
            subtitle="Email us what you’d add or change"
            onPress={() => Linking.openURL(IDEA_MAIL).catch(() => explain('No email app found', 'Send your idea to mtnvmolehillcontact@yahoo.com.'))}
          />
        </Card>
      </Section>

      <Section title="Help">
        <Card list>
          <ListRow testID="open-how-it-works" title="How it works" subtitle="How to vote, file and invite friends" onPress={() => router.push('/how-it-works')} />
          <ListRow testID="support-email" title="Contact support" subtitle="mtnvmolehillcontact@yahoo.com" onPress={() => Linking.openURL('mailto:mtnvmolehillcontact@yahoo.com?subject=Mountain%20v.%20Molehill')} />
          <ListRow title="Terms of use" onPress={() => router.push('/legal?doc=terms')} />
          <ListRow title="Privacy policy" onPress={() => router.push('/legal?doc=privacy')} />
        </Card>
      </Section>

      <Section title="Court hours">
        <Card>
          <CourtHoursPicker />
        </Card>
      </Section>

      <Section title="Sound and vibration">
        <Card list>
          <ListRow
            title="Gavel sound"
            subtitle={soundOn ? 'On. You hear the gavel land' : 'Off. The gavel is silent'}
            right={<Switch testID="sound-switch" accessibilityLabel="Gavel sound" isSelected={soundOn} onSelectedChange={(on) => (setSoundOn(on), on ? sound.gavel() : undefined)} />}
          />
          <ListRow
            title="Vibration"
            subtitle={vibrationOn ? 'On. You feel the gavel land' : 'Off. Your phone never buzzes here'}
            right={<Switch testID="vibration-switch" accessibilityLabel="Vibration" isSelected={vibrationOn} onSelectedChange={(on) => (setVibrationOn(on), on ? buzz.gavel() : undefined)} />}
          />
        </Card>
        <Text className="px-1 text-xs leading-4 text-muted">If your phone is on silent, the gavel stays silent too. No buzz? On your iPhone, open Settings, then Accessibility, Touch, and turn on Vibration.</Text>
      </Section>

      <Section title="AI and privacy">
        <Card list>
          <ListRow
            title="Send to OpenAI"
            subtitle={n?.aiConsent ? 'On. It checks what you write' : 'Off. You’re asked before you post'}
            right={<Switch testID="ai-consent-switch" accessibilityLabel="Send what I write to OpenAI" isSelected={n?.aiConsent ?? false} isDisabled={!n} onSelectedChange={(on) => void s.setAiConsent(on)} />}
          />
        </Card>
        <Text className="px-1 text-xs leading-4 text-muted">
          OpenAI checks your username and posts against the rules, and writes the judge’s sentences. Turning this off doesn’t take back what was already sent. Something you already posted is checked again if it’s reported, and a case you’re in still gets its sentence. You can delete a case you filed to stop that.
        </Text>
      </Section>

      <Section title="Username">
        <Card>
          <UsernameForm cta="Change my username" />
          <View className="flex-row items-center justify-between gap-3 border-t border-border pt-3">
            <Text className="flex-1 text-base text-foreground">Show me in the rankings</Text>
            <Switch testID="listed-switch" accessibilityLabel="Show me in the rankings" isSelected={listed} onSelectedChange={(on) => void setListed(on).catch(() => {})} />
          </View>
        </Card>
      </Section>

      <Section title="Account">
        <Card list>
          <ListRow testID="open-notifications" title="Notifications" subtitle="Verdicts, answers and summonses" onPress={() => router.push('/notifications')} />
          <ListRow title="Rules of the court" onPress={() => router.push('/rules')} />
          <ListRow title="Sign out" onPress={s.signOut} />
          <ListRow title="Delete account" onPress={() => s.setDeleting(!s.deleting)} />
        </Card>
      </Section>

      {s.deleting ? (
        // It opens at the very end of the page, so bring it into view.
        <View onLayout={showEnd}>
        <Card>
          <Text className="text-sm text-foreground">Enter your password to delete your account and your personal data: cases, votes, statements and record. This can’t be undone.</Text>
          <Input className="leading-none" testID="delete-password" secureTextEntry autoComplete="current-password" placeholder="Password" value={s.password} onChangeText={s.setPassword} />
          {s.error ? <Text className="text-sm text-danger">{s.error}</Text> : null}
          <Button variant="danger" onPress={() => (pressHaptic(), s.closeAccount())}>
            Delete my account
          </Button>
        </Card>
        </View>
      ) : null}
    </KeyboardAwareScrollView>
    <StatusBarScrim />
    </View>
  );
}
