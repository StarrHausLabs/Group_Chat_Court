// @newly-subscriptions
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Button } from 'heroui-native';
import { Platform, ScrollView, View } from 'react-native';

import { Card } from '@/components/card';
import { ListRow } from '@/components/list-row';
import { Pressable, pressHaptic } from '@/components/pressable';
import { Text } from '@/components/text';
import { useAdFreeScreen } from '@/features/ads/hooks/use-ad-free-screen';
import { SerifText } from '@/features/court/components/serif-text';
import { useCourtColors } from '@/features/style/hooks/use-court-colors';

const HOW_TO_CANCEL =
  Platform.OS === 'android'
    ? 'Google Play > your profile > Payments & subscriptions > Subscriptions'
    : 'Settings > your name > Subscriptions';

export default function AdFreeScreen() {
  const Court = useCourtColors();
  const s = useAdFreeScreen();

  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="px-5 pt-6 pb-safe-offset-4 gap-6">
      <View className="flex-row items-start justify-between gap-4">
        <View className="flex-1 gap-1">
          <SerifText className="text-5xl text-gold">Ad-Free</SerifText>
          <Text className="text-base text-muted">All of the drama. None of the ads.</Text>
        </View>
        <Pressable
          testID="close-ad-free"
          accessibilityLabel="Close"
          onPress={() => router.back()}
          className="size-11 items-center justify-center rounded-full bg-surface">
          <SymbolView name="xmark" size={18} tintColor={Court.fg} fallback={<Text className="text-lg text-foreground">×</Text>} />
        </Pressable>
      </View>

      <Card tone="gold">
        {s.price ? (
          <View className="flex-row items-end gap-2">
            <SerifText className="text-5xl text-foreground">{s.price}</SerifText>
            <Text className="pb-1 text-base text-muted">per month</Text>
          </View>
        ) : null}
        <Text className="text-base text-foreground">
          {s.active ? 'Ad-Free is on. The banner and the ads in the case feed are gone.' : 'Removes the banner and the ads in the case feed.'}
        </Text>
        <Text className="text-sm text-muted">Reward videos stay available if you choose to watch one.</Text>
      </Card>

      <View className="gap-3">
        {!s.active && s.price ? (
          <Button testID="subscribe-ad-free" size="lg" isDisabled={s.busy !== null} onPress={() => (pressHaptic(), s.subscribe())}>
            {s.busy === 'buy' ? 'Opening the store…' : `Subscribe for ${s.price} per month`}
          </Button>
        ) : null}
        {!s.active && !s.price ? <Text className="text-base text-muted">Ad-Free isn’t available in the store right now.</Text> : null}
        <Text className="text-sm leading-5 text-muted">
          {`Renews every month until canceled. Cancel anytime in ${HOW_TO_CANCEL}. Ad-Free stays on until the end of the month you paid for. Deleting the app or your account doesn’t cancel it.`}
        </Text>
        {s.message ? <Text className="text-sm text-foreground">{s.message}</Text> : null}
      </View>

      <Card list>
        <ListRow testID="restore-ad-free" title={s.busy === 'restore' ? 'Restoring…' : 'Restore'} subtitle="Already subscribed? Bring it back" onPress={s.busy ? undefined : s.restore} />
        <ListRow testID="manage-ad-free" title="Manage or cancel" onPress={s.manage} />
        <ListRow testID="ad-free-terms" title="Terms of use" onPress={() => router.push('/legal?doc=terms')} />
        <ListRow testID="ad-free-privacy" title="Privacy policy" onPress={() => router.push('/legal?doc=privacy')} />
      </Card>
    </ScrollView>
  );
}
