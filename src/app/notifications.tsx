import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { Button } from 'heroui-native';
import { ScrollView, View } from 'react-native';

import { PageHeader } from '@/components/page-header';
import { Card } from '@/components/card';
import { ListRow } from '@/components/list-row';
import { Pressable, pressHaptic } from '@/components/pressable';
import { Section } from '@/components/section';
import { Switch } from '@/components/switch';
import { Text } from '@/components/text';
import { SerifText } from '@/features/court/components/serif-text';
import { useNotificationSettings } from '@/features/notifications/hooks/use-notification-settings';
import type { PushKind } from '@/features/notifications/types/notifications';
import { useCourtColors } from '@/features/style/hooks/use-court-colors';

const KINDS: { kind: PushKind; title: string; subtitle: string }[] = [
  { kind: 'verdict', title: 'The verdict is in', subtitle: 'Cases you filed or voted on' },
  { kind: 'answered', title: 'The other side answered', subtitle: 'Cases you filed, and new evidence' },
  { kind: 'expiring', title: 'A summons is about to run out', subtitle: '6 hours before the 48 are up' },
  { kind: 'aftermath', title: 'The aftermath is in', subtitle: 'Updates on cases you judged' },
];

export default function NotificationsScreen() {
  const Court = useCourtColors();
  const s = useNotificationSettings();
  const off = !s.loading && !s.hasPermission;

  return (
    <View className="flex-1 bg-background">
      <PageHeader>
        <Pressable testID="notifications-back" accessibilityLabel="Back" onPress={() => router.back()} className="size-11 items-center justify-center rounded-full bg-surface">
          <SymbolView name="chevron.left" size={18} tintColor={Court.fg} fallback={<Text className="text-lg text-foreground">‹</Text>} />
        </Pressable>
      </PageHeader>
    <ScrollView className="flex-1 bg-background" contentContainerClassName="px-5 pt-2 pb-safe-offset-4 gap-6">
      <View className="gap-3">
        <SerifText className="text-4xl text-foreground">Notifications</SerifText>
      </View>

      {off ? (
        <Card tone="gold">
          <Text className="text-base font-semibold text-foreground">Notifications are off on this phone</Text>
          <Text className="text-sm text-muted">
            {s.isWeb ? 'They only work in the phone app.' : s.permissionDenied ? 'Turn them on for Mountain v. Molehill in your phone’s Settings.' : 'Turn them on to hear about your cases.'}
          </Text>
          {s.isWeb ? null : (
            <Button testID="enable-notifications" onPress={() => (pressHaptic(), s.requestPermission())}>
              {s.permissionDenied ? 'Open Settings' : 'Turn on'}
            </Button>
          )}
        </Card>
      ) : null}

      <Section title="Tell me when">
        <Card list>
          {KINDS.map((k) => (
            <ListRow
              key={k.kind}
              title={k.title}
              subtitle={k.subtitle}
              right={
                <Switch
                  testID={`notify-${k.kind}`}
                  accessibilityLabel={k.title}
                  isDisabled={!s.prefs}
                  isSelected={s.prefs?.[k.kind] ?? false}
                  onSelectedChange={(on) => s.change(k.kind, on)}
                />
              }
            />
          ))}
        </Card>
        {s.error ? <Text className="text-sm text-danger">{s.error}</Text> : null}
        {s.error && !s.prefs ? (
          <Button variant="secondary" onPress={() => (pressHaptic(), s.load())}>
            Try again
          </Button>
        ) : null}
      </Section>
    </ScrollView>
    </View>
  );
}
