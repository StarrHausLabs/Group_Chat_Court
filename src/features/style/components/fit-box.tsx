import { useState, type ReactNode } from 'react';
import { View } from 'react-native';

/** Fills the space it's given and shrinks what's inside until all of it shows, so a card never cuts off its punchline. */
export function FitBox({ children }: { children: ReactNode }) {
  const [room, setRoom] = useState(0);
  const [needed, setNeeded] = useState(0);
  const scale = room > 0 && needed > room ? room / needed : 1;

  return (
    <View className="min-h-0 flex-1 justify-center" onLayout={(e) => setRoom(e.nativeEvent.layout.height)}>
      <View className="shrink-0 gap-5" style={{ transform: [{ scale }] }} onLayout={(e) => setNeeded(e.nativeEvent.layout.height)}>
        {children}
      </View>
    </View>
  );
}
