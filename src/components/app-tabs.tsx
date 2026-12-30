import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { Tabs, type BottomTabBarProps } from 'expo-router/tabs';
import { View } from 'react-native';

import { Pressable } from '@/components/pressable';
import { Text } from '@/components/text';
import { BannerSlot } from '@/features/ads/components/banner-slot';
import { useCourtColors } from '@/features/style/hooks/use-court-colors';

type IconName = keyof typeof Ionicons.glyphMap;

const ITEMS: { name: string; label: string; icon: IconName; active: IconName }[] = [
  { name: 'index', label: 'Home', icon: 'home-outline', active: 'home' },
  { name: 'ranks', label: 'Ranks', icon: 'trophy-outline', active: 'trophy' },
  { name: 'docket', label: 'My cases', icon: 'folder-outline', active: 'folder' },
  { name: 'record', label: 'Profile', icon: 'person-outline', active: 'person' },
];

function TabItem({
  item,
  focused,
  onPress,
}: {
  item: (typeof ITEMS)[number];
  focused: boolean;
  onPress: () => void;
}) {
  const Court = useCourtColors();
  return (
    <Pressable
      onPress={onPress}
      testID={`tab-${item.name}`}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      accessibilityLabel={item.label}
      className="flex-1 items-center gap-1 py-2">
      <Ionicons
        name={focused ? item.active : item.icon}
        size={24}
        color={focused ? Court.gold : Court.muted}
      />
      <Text className={focused ? 'text-xs font-bold text-accent' : 'text-xs font-semibold text-muted'}>
        {item.label}
      </Text>
    </Pressable>
  );
}

function CourtTabBar({ state, navigation }: BottomTabBarProps) {
  const Court = useCourtColors();
  const current = state.routes[state.index]?.name;
  const go = (name: string) => {
    if (current === name) return;
    navigation.navigate(name);
  };
  const [first, second, third, fourth] = ITEMS;
  return (
    <View className="absolute bottom-0 left-0 right-0 bg-background">
      <BannerSlot />
      <View className="flex-row items-center border-t border-border px-2 pt-1 pb-safe-offset-1">
      <TabItem item={first} focused={current === first.name} onPress={() => go(first.name)} />
      <TabItem item={second} focused={current === second.name} onPress={() => go(second.name)} />
      <View className="flex-1 items-center">
        <Pressable
          onPress={() => router.push('/file-case')}
          testID="tab-file-case"
          accessibilityRole="button"
          accessibilityLabel="File a case"
          className="size-16 items-center justify-center rounded-full bg-accent"
          style={{ boxShadow: Court.goldGlow }}>
          <Ionicons name="add" size={34} color={Court.onGold} />
        </Pressable>
      </View>
      <TabItem item={third} focused={current === third.name} onPress={() => go(third.name)} />
      <TabItem item={fourth} focused={current === fourth.name} onPress={() => go(fourth.name)} />
      </View>
    </View>
  );
}

export default function AppTabs() {
  const Court = useCourtColors();
  return (
    <Tabs
      tabBar={(props) => <CourtTabBar {...props} />}
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: Court.bg } }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="ranks" />
      <Tabs.Screen name="docket" />
      <Tabs.Screen name="record" />
      <Tabs.Screen name="discover" options={{ href: null }} />
    </Tabs>
  );
}
