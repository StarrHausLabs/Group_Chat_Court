import { View } from 'react-native';
import { Text } from '@/components/text';

import { Pressable } from '@/components/pressable';
import { cn } from '@/lib/cn';

interface ChoiceChipsProps<T extends string | number | null> {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

export function ChoiceChips<T extends string | number | null>({ options, value, onChange }: ChoiceChipsProps<T>) {
  return (
    <View className="flex-row flex-wrap gap-2">
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable key={o.label} accessibilityRole="button" accessibilityState={{ selected }} onPress={() => onChange(o.value)}>
            <View className={cn('rounded-full border px-4 py-2', selected ? 'border-accent bg-accent' : 'border-border bg-surface')}>
              <Text className={cn('text-sm font-semibold', selected ? 'text-accent-foreground' : 'text-foreground')}>{o.label}</Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}
