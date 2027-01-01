import { Redirect } from 'expo-router';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { useStoreScene } from '@/features/store-scene/hooks/use-store-scene';

/** A screen set up for a store screenshot. Development only: a released app goes home instead. */
export function StoreScene({ children }: { children: ReactNode }) {
  const ready = useStoreScene();
  if (!__DEV__) return <Redirect href="/" />;
  return ready ? children : <View className="flex-1 bg-background" />;
}
