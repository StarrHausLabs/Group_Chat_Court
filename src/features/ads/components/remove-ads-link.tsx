import { router } from 'expo-router';

import { Pressable } from '@/components/pressable';
import { Text } from '@/components/text';
import { useAdFreeStore } from '@/features/ads/store/ad-free-store';

/** Shown next to an ad, and only once Ad-Free can really be bought. */
export function RemoveAdsLink({ testID }: { testID: string }) {
  const available = useAdFreeStore((s) => s.product !== null);
  if (!available) return null;
  return (
    <Pressable testID={testID} accessibilityRole="link" hitSlop={8} onPress={() => router.push('/ad-free')}>
      <Text className="text-xs font-semibold text-muted underline">Remove ads</Text>
    </Pressable>
  );
}
