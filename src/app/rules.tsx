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
    title: 'Adults only',
    body: 'You must be 18 or older to use Mountain v. Molehill.',
  },
  {
    title: 'Keep it petty',
    body: 'Food, chores, roommates, group chats, plans, pets, TV shows, gifts, bad manners, splitting a small bill, silly couple arguments. Low stakes, everyday stuff.',
  },
  {
    title: 'Not for this court',
    body: 'Sex, bodies or private photos and messages. Cheating, breakups, divorce, custody or pregnancy. Abuse, violence, crime, legal fights, addiction, self-harm, death or grief. Medical or mental health. Firing, discrimination or workplace complaints. Money over $100. Politics or religion. Anything about a child, or naming someone in full.',
  },
  {
    title: 'Zero tolerance for abuse',
    body: 'No hate, slurs, strong profanity, sexual insults, threats, harassment, blackmail or private details. Everything is checked before it posts. Breaking a rule gets a warning, then a 24-hour pause, and the owner can ban an account.',
  },
  {
    title: 'Serious matters need real help',
    body: 'If something involves abuse, danger or self-harm, the court won’t take the case and will show you where to get support. You’re never penalized for that.',
  },
  {
    title: 'The weekly race',
    body: 'Free to enter, no purchase needed. Points come only from voting on public cases. The week runs Monday to Monday, midnight UTC, and you need at least 5 counted cases. The top 3 get a 7-day Court Pass, which has no cash value. Extra accounts or trading votes gets you removed. Mountain v. Molehill runs the race. Apple and Google don’t sponsor it and have nothing to do with it.',
  },
  {
    title: 'Report and block',
    body: 'Report any case, statement or person that crosses a line, and block anyone you don’t want to hear from. Reported people are never told who reported them. Hidden content can be appealed from your Profile tab.',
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
          <Text className="text-base font-semibold text-foreground">Your friends decide who’s guilty. The judge decides what they owe.</Text>
          <Text className="text-sm leading-5 text-muted">
            The jury’s verdict comes only from counting jurors’ final votes. A tie, or fewer than 3 votes, is a hung jury with no
            sentence. The judge never picks, changes or questions the verdict. Sentences are written by an AI model from OpenAI. The case title, both sides’ stories, any evidence and the vote count
            are sent to OpenAI to write the sentence and to check posts against these rules. Juror names are never sent, and nothing
            you write is shared with advertisers. Sentences are for fun and are not advice.
          </Text>
        </Card>
      </Section>

      <Button size="lg" variant="secondary" onPress={() => (pressHaptic(), router.back())}>
        Got it
      </Button>
    </ScrollView>
  );
}
