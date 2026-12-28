import { Ionicons } from '@expo/vector-icons';
import { useThemeColor } from 'heroui-native';
import { router } from 'expo-router';
import { View } from 'react-native';
import { Text } from '@/components/text';

import { Pressable } from '@/components/pressable';

export function BackLink() {
  const ink = useThemeColor('foreground');
  return (
    <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))}>
      <View className="flex-row items-center gap-1 py-2">
        <Ionicons name="chevron-back" size={22} color={ink} />
        <Text className="text-base text-foreground">Back</Text>
      </View>
    </Pressable>
  );
}
