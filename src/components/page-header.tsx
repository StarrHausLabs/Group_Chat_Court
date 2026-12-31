import type { ReactNode } from 'react';
import { View } from 'react-native';

/** The bar a full page keeps at the top: below the clock, and always there while the page scrolls. */
export function PageHeader({ children }: { children: ReactNode }) {
  return <View className="flex-row items-center justify-between bg-background px-5 pb-2 pt-safe-offset-2">{children}</View>;
}
