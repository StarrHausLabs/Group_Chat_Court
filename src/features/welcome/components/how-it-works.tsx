import { Ionicons } from '@expo/vector-icons';
import { Button } from 'heroui-native';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { Card } from '@/components/card';
import { Pressable, pressHaptic } from '@/components/pressable';
import { Section } from '@/components/section';
import { Text } from '@/components/text';
import { SerifText } from '@/features/court/components/serif-text';
import { useCourtColors } from '@/features/style/hooks/use-court-colors';
import { PAGES, type Point } from '@/features/welcome/utils/pages';

function PointRow({ icon, title, body }: Point) {
  const Court = useCourtColors();
  return (
    <View className="flex-row gap-3 py-3">
      <Ionicons name={icon} size={24} color={Court.gold} />
      <View className="flex-1 gap-1">
        <Text className="text-base font-semibold text-foreground">{title}</Text>
        <Text className="text-sm leading-5 text-muted">{body}</Text>
      </View>
    </View>
  );
}

/** How to use the app, in three short pages. Shown once after joining, and any time from Profile. */
export function HowItWorks({ cta, onDone }: { cta: string; onDone: () => void }) {
  const [index, setIndex] = useState(0);
  const page = PAGES[index];
  const last = index === PAGES.length - 1;
  const go = (to: number) => {
    pressHaptic();
    setIndex(to);
  };

  return (
    <View className="flex-1 bg-background">
      <View className="min-h-11 flex-row items-center justify-between px-5 pt-safe-offset-4">
        <Text accessibilityLabel={`Page ${index + 1} of ${PAGES.length}`} className="text-sm font-semibold text-muted">
          {index + 1} of {PAGES.length}
        </Text>
        {last ? null : (
          <Pressable testID="walkthrough-skip" accessibilityRole="button" onPress={() => (pressHaptic(), onDone())} className="min-h-11 justify-center pl-5">
            <Text className="text-sm font-semibold text-gold">Skip</Text>
          </Pressable>
        )}
      </View>
      <ScrollView key={page.key} testID={`walkthrough-${page.key}`} className="flex-1" contentContainerClassName="px-5 pt-2 pb-6 gap-6">
        <View className="gap-2">
          <SerifText className="text-5xl leading-tight text-gold" accessibilityRole="header">
            {page.title}
          </SerifText>
          <Text className="text-base leading-6 text-muted">{page.intro}</Text>
        </View>
        {page.sections.map((s) => (
          <Section key={s.title ?? page.key} title={s.title}>
            <Card list>
              {s.points.map((p) => (
                <PointRow key={p.title} {...p} />
              ))}
            </Card>
            {s.note ? <Text className="px-1 text-sm leading-5 text-muted">{s.note}</Text> : null}
          </Section>
        ))}
      </ScrollView>
      <View className="flex-row gap-3 border-t border-border px-5 pt-3 pb-safe-offset-3">
        {index > 0 ? (
          <Button testID="walkthrough-back" size="lg" variant="secondary" onPress={() => go(index - 1)}>
            Back
          </Button>
        ) : null}
        <Button testID="walkthrough-next" size="lg" className="flex-1" onPress={() => (last ? (pressHaptic(), onDone()) : go(index + 1))}>
          {last ? cta : 'Next'}
        </Button>
      </View>
    </View>
  );
}
