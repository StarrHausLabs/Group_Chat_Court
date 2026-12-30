import { useState } from 'react';
import { Text, View } from 'react-native';

import { useCrashStore } from '@/features/crash/store/crash-store';

export function TempBar({ children }: { children: React.ReactNode }) {
  const b = (label: string, onPress: () => void) => (
    <Text key={label} onPress={onPress} accessibilityRole="button" testID={label} style={{ color: 'black', backgroundColor: 'cyan', padding: 10 }}>{label}</Text>
  );
  return (
    <View style={{ flex: 1 }}>
      {children}
      <View style={{ position: 'absolute', bottom: 110, left: 10, flexDirection: 'row', gap: 6 }}>
        {b('T-screen', () => tempRender?.())}
        {b('T-tap', () => { throw new TypeError('TEST error from a tap'); })}
        {b('T-file', () => { require('@/features/crash/temp-throws'); })}
        {b('T-async', () => { setTimeout(() => { throw new Error('TEST error from a timer'); }, 100); })}
        {b('T-reset', () => useCrashStore.setState({ crash: null }))}
      </View>
    </View>
  );
}
let tempRender: (() => void) | null = null;
export function TempThrower() {
  const [bad, setBad] = useState(false);
  tempRender = () => setBad(true);
  if (bad) throw new Error('TEST error while drawing a screen');
  return null;
}
