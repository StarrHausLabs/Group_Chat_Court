import { Button } from 'heroui-native';
import { router } from 'expo-router';
import { SymbolView } from 'expo-symbols';
import { ScrollView, View } from 'react-native';

import { Card } from '@/components/card';
import { Pressable, pressHaptic } from '@/components/pressable';
import { Section } from '@/components/section';
import { Text } from '@/components/text';
import { AvatarPalette } from '@/constants/theme';
import { JurorAvatar } from '@/features/court/components/juror-avatar';
import { SerifText } from '@/features/court/components/serif-text';
import { useAvatarScreen } from '@/features/court/hooks/use-avatar-screen';
import type { AvatarPart } from '@/features/court/types/avatar';
import { AVATAR_OPTIONS } from '@/features/court/utils/avatar';
import { useCourtColors } from '@/features/style/hooks/use-court-colors';
import { cn } from '@/lib/cn';

const SWATCH: Partial<Record<AvatarPart, readonly string[]>> = {
  skin: AvatarPalette.skin,
  hairColor: AvatarPalette.hair,
  outfitColor: AvatarPalette.outfit,
  background: AvatarPalette.background,
};

export default function AvatarScreen() {
  const Court = useCourtColors();
  const s = useAvatarScreen();

  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="px-5 pt-6 pb-safe-offset-4 gap-6">
      <View className="flex-row items-start justify-between gap-4">
        <View className="flex-1 gap-1">
          <SerifText className="text-5xl leading-tight text-gold">Your juror</SerifText>
          <Text className="text-base text-muted">Build a face for the leaderboard. Free, and no photos.</Text>
        </View>
        <Pressable
          testID="close-avatar"
          accessibilityLabel="Close"
          onPress={() => router.back()}
          className="size-11 items-center justify-center rounded-full bg-surface">
          <SymbolView name="xmark" size={18} tintColor={Court.fg} fallback={<Text className="text-lg text-foreground">×</Text>} />
        </Pressable>
      </View>

      <View className="items-center gap-4">
        <View className="rounded-full border-4 border-gold" style={{ boxShadow: Court.goldGlow }}>
          <JurorAvatar parts={s.draft} size={168} testID="avatar-preview" label="Your juror avatar" />
        </View>
        <Button testID="avatar-randomize" variant="secondary" onPress={() => (pressHaptic(), s.randomize())}>
          Randomize
        </Button>
      </View>

      {AVATAR_OPTIONS.map((o) => (
        <Section key={o.part} title={o.label}>
          <View className="flex-row flex-wrap gap-2">
            {o.names.map((name, i) => {
              const selected = s.draft[o.part] === i;
              const swatch = SWATCH[o.part];
              return (
                <Pressable
                  key={name}
                  testID={`avatar-${o.part}-${i}`}
                  accessibilityRole="button"
                  accessibilityLabel={o.color && o.part === 'skin' ? `Skin tone ${name}` : `${o.label}: ${name}`}
                  accessibilityState={{ selected }}
                  onPress={() => s.set(o.part, i)}
                  className={cn('rounded-full border-2', selected ? 'border-gold' : 'border-transparent')}>
                  {swatch ? (
                    <View className="size-11 rounded-full border border-border" style={{ backgroundColor: swatch[i] }} />
                  ) : (
                    <JurorAvatar parts={{ ...s.draft, [o.part]: i }} size={52} />
                  )}
                </Pressable>
              );
            })}
          </View>
        </Section>
      ))}

      <Card>
        {s.message ? <Text className="text-sm leading-5 text-foreground">{s.message}</Text> : null}
        <Button testID="avatar-save" size="lg" isDisabled={s.busy || !s.changed} onPress={() => (pressHaptic(), s.save())}>
          {s.busy ? 'Saving…' : s.changed || !s.hasSaved ? 'Save my juror' : 'Saved'}
        </Button>
        <Text className="text-xs leading-4 text-muted">Every part is an original drawing. Your avatar shows next to your username on the leaderboard.</Text>
      </Card>
    </ScrollView>
  );
}
