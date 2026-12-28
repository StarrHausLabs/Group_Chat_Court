import { Button } from 'heroui-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Text } from '@/components/text';

import { Card } from '@/components/card';
import { SerifText } from '@/features/court/components/serif-text';
import { useCourtStore } from '@/features/court/store/court-store';

export default function JoinScreen() {
  const { code } = useLocalSearchParams<{ code: string }>();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    useCourtStore
      .getState()
      .join(code)
      .then((id) => router.replace(`/case/${id}`))
      .catch((e: unknown) => setError(e instanceof Error ? e.message : 'That case couldn’t be found.'));
  }, [code]);

  return (
    <View className="flex-1 bg-background px-5 pt-safe-offset-12 pb-safe-offset-4 gap-6">
      <SerifText className="text-3xl font-bold text-foreground">Taking your seat…</SerifText>
      <Card>
        {error ? <Text className="text-base text-foreground">{error}</Text> : <ActivityIndicator />}
      </Card>
      {error ? <Button onPress={() => router.replace('/(tabs)/docket')}>Go to my docket</Button> : null}
    </View>
  );
}
