import { router } from 'expo-router';
import { Button } from 'heroui-native';
import { ScrollView, View } from 'react-native';
import { Text } from '@/components/text';

import { Card } from '@/components/card';
import { pressHaptic } from '@/components/pressable';
import { Section } from '@/components/section';
import { MonoText } from '@/features/court/components/mono-text';
import { SerifText } from '@/features/court/components/serif-text';

const RULES = [
  {
    title: 'Keep it in your circle',
    body: 'Cases are for everyday arguments between you and people you know. Never use the court to name, shame, expose or target anyone publicly.',
  },
  {
    title: 'Zero tolerance for abuse',
    body: 'No harassment, threats, hate, sexual content, or private details like addresses, phone numbers or photos of other people. Cases that break this are removed and the account can be closed.',
  },
  {
    title: 'Serious matters need real help',
    body: 'If an argument involves abuse, safety or a crime, the court dismisses it. Please talk to someone you trust or a local support service.',
  },
  {
    title: 'Report and block',
    body: 'Report any case that crosses a line, and block anyone you don’t want to hear from. Blocked people can’t see your cases or join them. Reports are reviewed within 24 hours.',
  },
];

export default function RulesScreen() {
  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="px-5 pt-safe-offset-6 pb-safe-offset-4 gap-6">
      <View className="gap-2" testID="rules-screen">
        <MonoText className="text-xs tracking-widest text-guilty">COURT RULES</MonoText>
        <SerifText className="text-3xl font-bold text-foreground">Rules of the court</SerifText>
        <Text className="text-base leading-6 text-muted">Everyone who joins the court agrees to these.</Text>
      </View>

      <Section title="Conduct">
        <Card list>
          {RULES.map((r) => (
            <View key={r.title} className="gap-1 py-3">
              <Text className="text-base font-semibold text-foreground">{r.title}</Text>
              <Text className="text-sm leading-5 text-muted">{r.body}</Text>
            </View>
          ))}
        </Card>
      </Section>

      <Section title="The AI judge">
        <Card>
          <Text className="text-sm leading-5 text-muted">
            Verdicts are written by an AI model. When someone calls the verdict, the case title, both sides’ statements, any
            evidence and the vote count are sent to the AI service that writes the ruling. Names of jurors are never sent.
            Verdicts are for fun and are not advice.
          </Text>
        </Card>
      </Section>

      <Button size="lg" variant="secondary" onPress={() => (pressHaptic(), router.back())}>
        Got it
      </Button>
    </ScrollView>
  );
}
