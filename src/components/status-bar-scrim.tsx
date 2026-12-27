import { View } from 'react-native';

/** Solid strip behind the clock so scrolled content never shows through the status bar. */
export function StatusBarScrim() {
  return <View pointerEvents="none" className="absolute left-0 right-0 top-0 bg-background pt-safe" />;
}
