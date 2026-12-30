import { View } from 'react-native';

import { Text } from '@/components/text';
import { cn } from '@/lib/cn';

interface InitialDiscProps {
  name: string | null | undefined;
  tone: 'gold' | 'violet' | 'plain';
  size?: 'sm' | 'md' | 'lg';
}

const RING = { gold: 'border-gold', violet: 'border-violet', plain: 'border-border' } as const;
const INK = { gold: 'text-gold', violet: 'text-violet', plain: 'text-foreground' } as const;
const BOX = { sm: 'size-9', md: 'size-12', lg: 'size-20' } as const;
const TYPE = { sm: 'text-base', md: 'text-xl', lg: 'text-4xl' } as const;

/** A person shown by their first letter in a colored ring. No faces, no avatars. */
export function InitialDisc({ name, tone, size = 'md' }: InitialDiscProps) {
  const letter = name?.trim().charAt(0).toUpperCase() || '?';
  return (
    <View className={cn('items-center justify-center rounded-full border-2 bg-background', RING[tone], BOX[size])}>
      <Text className={cn('font-display', INK[tone], TYPE[size])}>{letter}</Text>
    </View>
  );
}
