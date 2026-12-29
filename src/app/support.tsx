import { router } from 'expo-router';
import { Button } from 'heroui-native';
import { Linking, ScrollView, View } from 'react-native';

import { Card } from '@/components/card';
import { ListRow } from '@/components/list-row';
import { pressHaptic } from '@/components/pressable';
import { Section } from '@/components/section';
import { Text } from '@/components/text';
import { MonoText } from '@/features/court/components/mono-text';
import { SerifText } from '@/features/court/components/serif-text';

const US = [
  { title: '988 Suicide & Crisis Lifeline', subtitle: 'Call or text 988, any time', url: 'tel:988' },
  { title: 'Crisis Text Line', subtitle: 'Text HOME to 741741', url: 'sms:741741&body=HOME' },
  { title: 'National Domestic Violence Hotline', subtitle: 'Call 1-800-799-7233', url: 'tel:18007997233' },
];

export default function SupportScreen() {
  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="px-5 pt-safe-offset-6 pb-safe-offset-4 gap-6">
      <View className="gap-2" testID="support-screen">
        <MonoText className="text-xs tracking-widest text-innocent">YOU’RE NOT ALONE</MonoText>
        <SerifText className="text-3xl font-bold text-foreground">Help is here</SerifText>
        <Text className="text-base leading-6 text-muted">
          What you wrote sounds like more than a petty argument, so the court set it aside. Nothing bad happens to your account. If you or
          someone else might be in danger, please reach out to someone now.
        </Text>
      </View>

      <Card>
        <Text className="text-base font-semibold text-foreground">In immediate danger?</Text>
        <Text className="text-sm leading-5 text-muted">Call 911 in the US, or your local emergency number.</Text>
        <Button testID="call-emergency" variant="danger" onPress={() => (pressHaptic(), Linking.openURL('tel:911'))}>
          Call 911
        </Button>
      </Card>

      <Section title="In the US, free and confidential">
        <Card list>
          {US.map((r) => (
            <ListRow key={r.title} title={r.title} subtitle={r.subtitle} onPress={() => Linking.openURL(r.url)} />
          ))}
        </Card>
      </Section>

      <Section title="Outside the US">
        <Card list>
          <ListRow title="Find a helpline" subtitle="findahelpline.com lists free services by country" onPress={() => Linking.openURL('https://findahelpline.com')} />
        </Card>
      </Section>

      <Button size="lg" variant="secondary" onPress={() => (pressHaptic(), router.back())}>
        Close
      </Button>
    </ScrollView>
  );
}
