import { Button } from 'heroui-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Text } from '@/components/text';

import { Card } from '@/components/card';
import { SerifText } from '@/features/court/components/serif-text';
import { useCourtStore } from '@/features/court/store/court-store';

/** Opened from the other side's private web page: ties their account to their side of the case. */
export default function ClaimScreen() {
  const { key } = useLocalSearchParams<{ key: string }>();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    useCourtStore
      .getState()
      .claim(key)
      .then((id) => router.replace(`/case/${id}`))
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'That case couldn’t be found.'));
  }, [key]);

  return (
    <View className="flex-1 bg-background px-5 pt-safe-offset-12 pb-safe-offset-4 gap-6">
      <SerifText className="text-3xl font-bold text-foreground">Opening your case…</SerifText>
      <Card>{error ? <Text className="text-base text-foreground">{error}</Text> : <ActivityIndicator />}</Card>
      {error ? <Button onPress={() => router.replace('/(tabs)/docket')}>Go to my docket</Button> : null}
    </View>
  );
}
