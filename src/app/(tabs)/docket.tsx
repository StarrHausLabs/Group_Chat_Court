import { Button, Input } from 'heroui-native';
import { router } from 'expo-router';
import { FlatList, RefreshControl, Text, View } from 'react-native';

import { Card } from '@/components/card';
import { ListRow } from '@/components/list-row';
import { pressHaptic } from '@/components/pressable';
import { Section } from '@/components/section';
import { MonoText } from '@/features/court/components/mono-text';
import { SerifText } from '@/features/court/components/serif-text';
import { useDocketScreen } from '@/features/court/hooks/use-docket-screen';
import { useNow } from '@/features/court/hooks/use-now';
import type { DocketEntry } from '@/features/court/types/court';
import { closesIn, isClosed } from '@/features/court/utils/deadline';
import { RULING_INK, RULING_STAMP } from '@/features/court/utils/verdicts';
import { cn } from '@/lib/cn';

const ROLE: Record<DocketEntry['role'], string> = { plaintiff: 'You filed', defendant: 'You’re the defendant', juror: 'You’re on the jury' };

export default function DocketScreen() {
  const s = useDocketScreen();
  const now = useNow();

  return (
    <FlatList
      className="flex-1 bg-background"
      contentContainerClassName="px-5 pt-safe-offset-2 pb-safe-offset-22 gap-6"
      data={s.docket.length ? [s.docket] : []}
      keyExtractor={() => 'docket'}
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={s.refreshing} onRefresh={s.onRefresh} />}
      ListHeaderComponent={
        <View className="gap-6">
          <Text className="text-3xl font-bold text-foreground">Docket</Text>
          <Card>
            <Text className="text-base font-semibold text-foreground">Got a case code?</Text>
            <View className="flex-row gap-3">
              <View className="flex-1">
                <Input
                  className="leading-none"
                  testID="join-code"
                  placeholder="e.g. K7Q2XM"
                  value={s.code}
                  onChangeText={(t) => s.setCode(t.toUpperCase())}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  maxLength={8}
                  onSubmitEditing={s.join}
                />
              </View>
              <Button testID="join-case" onPress={() => (pressHaptic(), s.join())} isDisabled={s.joining}>
                Join jury
              </Button>
            </View>
            {s.error ? <Text className="text-sm text-danger">{s.error}</Text> : null}
          </Card>
        </View>
      }
      renderItem={({ item }) => (
        <Section title="Your cases">
          <Card list>
            {item.map((d) => (
              <ListRow
                key={d.id}
                title={d.title}
                subtitle={[
                  d.isPublic ? 'Public' : d.category,
                  d.closesAt && !d.ruling && !isClosed(d.closesAt, now) ? closesIn(d.closesAt, now) : ROLE[d.role],
                  `${d.total} ${d.total === 1 ? 'juror' : 'jurors'}`,
                ].join(' · ')}
                right={
                  <MonoText className={cn('text-xs font-bold tracking-widest', d.ruling ? RULING_INK[d.ruling] : 'text-foreground')}>
                    {d.ruling ? RULING_STAMP[d.ruling] : isClosed(d.closesAt, now) ? 'CLOSED' : 'OPEN'}
                  </MonoText>
                }
                onPress={() => router.push(`/case/${d.id}`)}
              />
            ))}
          </Card>
        </Section>
      )}
      ListEmptyComponent={
        <Card>
          <SerifText className="text-xl font-semibold text-foreground">No cases on the docket</SerifText>
          <Text className="text-base leading-6 text-muted">
            File your own dispute, or enter a friend’s case code above to sit on their jury.
          </Text>
          <Button variant="secondary" onPress={() => (pressHaptic(), router.push('/file-case'))}>
            File a case
          </Button>
        </Card>
      }
    />
  );
}
