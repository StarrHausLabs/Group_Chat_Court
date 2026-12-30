import { Modal, ScrollView, View } from 'react-native';

import { Pressable, pressHaptic } from '@/components/pressable';
import { Text } from '@/components/text';
import { usePickerStore } from '@/features/settings/store/picker-store';

/** A list to pick one thing from, sliding up from the bottom. Mounted once, opened by chooseOne(). */
export function OptionSheet() {
  const pick = usePickerStore((s) => s.pick);
  const close = usePickerStore((s) => s.close);

  const choose = (option: string) => {
    pressHaptic();
    close();
    pick?.onPick(option);
  };

  return (
    <Modal visible={pick !== null} transparent animationType="slide" statusBarTranslucent navigationBarTranslucent onRequestClose={close}>
      <View className="flex-1 justify-end">
        <Pressable testID="option-sheet-backdrop" accessibilityLabel="Close" onPress={close} className="absolute inset-0 bg-black/60" />
        <View testID="option-sheet" className="max-h-5/6 gap-4 rounded-t-3xl bg-surface px-5 pt-6 pb-safe-offset-4">
          <View className="gap-1">
            <Text className="text-xl font-bold text-foreground">{pick?.title}</Text>
            {pick?.message ? <Text className="text-sm leading-5 text-muted">{pick.message}</Text> : null}
          </View>
          <ScrollView className="shrink">
            {pick?.options.map((option) => (
              <Pressable key={option} accessibilityRole="button" onPress={() => choose(option)} className="min-h-12 justify-center border-t border-border py-3">
                <Text className="text-base font-semibold text-foreground">{option}</Text>
              </Pressable>
            ))}
          </ScrollView>
          <Pressable testID="option-sheet-cancel" accessibilityRole="button" onPress={close} className="min-h-12 items-center justify-center rounded-full bg-surface-secondary">
            <Text className="text-base font-semibold text-foreground">Cancel</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}
