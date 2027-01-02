import { router, useLocalSearchParams } from 'expo-router';
import { Button } from 'heroui-native';
import { ScrollView, View } from 'react-native';
import { Text } from '@/components/text';

import { Card } from '@/components/card';
import { pressHaptic } from '@/components/pressable';
import { Section } from '@/components/section';
import { MonoText } from '@/features/court/components/mono-text';
import { SerifText } from '@/features/court/components/serif-text';
import { STORE_OWNER } from '@/lib/store-name';

const RULES = [
  {
    title: 'Adults only',
    body: 'You must be 18 or older to use Mountain v. Molehill. Real people only: one account each, no bots, no fake accounts.',
  },
  {
    title: 'Keep it petty',
    body: 'Food, chores, roommates, group chats, plans, pets, TV shows, gifts, bad manners, splitting a small bill, silly couple arguments. Low stakes, everyday stuff.',
  },
  {
    title: 'Not for this court',
    body: 'Sex, bodies or private photos and messages. Cheating, breakups, divorce, custody or pregnancy. Abuse, violence, crime, legal fights, addiction, self-harm, death or grief. Medical or mental health. Firing, discrimination or workplace complaints. Money over $100. Politics or religion. Anything about a child, or anyone’s real name.',
  },
  {
    title: 'Zero tolerance for abuse',
    body: 'No hate, slurs, sexual insults, threats, harassment, blackmail or private details. A “damn” or a “shit” is fine in stories and comments, as long as it isn’t aimed at a person. The F-word and stronger aren’t, and titles and usernames stay cleaner. Everything is checked before it posts. Swearing too hard just needs a reword. Breaking another rule gets a warning, then a 24-hour pause, and the owner can ban an account.',
  },
  {
    title: 'Serious matters need real help',
    body: 'If something involves abuse, danger or self-harm, the court won’t take the case and will show you where to get support. You’re never penalized for that.',
  },
  {
    title: 'The weekly race',
    body: `Free to enter, no purchase needed. The highest Jury Score wins: 5 points a vote (up to 10 votes a day), 5 for a comment of 40 characters or more that explains your vote (up to 3 a day), and 10 for each day you vote. Only public cases count, and voting with the majority earns nothing extra. A tie goes to whoever voted on more days. The week runs Monday to Monday, midnight UTC, and you need at least 5 votes. The top 3 get a 7-day Court Pass, which has no cash value. Extra accounts or trading votes gets you removed. Mountain v. Molehill runs the race. ${STORE_OWNER} doesn’t sponsor it and has nothing to do with it.`,
  },
  {
    title: 'Report and block',
    body: 'Report harassment, hate, identifying details, inappropriate posts, made-up stories, bots and fake accounts on any case or comment, and block anyone you don’t want to hear from. Reported people are never told who reported them. Hidden content can be appealed from your Profile tab.',
  },
];

const VOTES = [
  { title: 'One person, one vote', body: 'Each account gets one vote per case, and so does each phone. You need a confirmed email. The two sides can’t vote on their own case.' },
  { title: 'Final and sealed', body: 'You can’t change a vote once it’s cast. Nobody sees the count until they’ve voted, so nobody can copy the crowd.' },
  { title: 'With The Flip', body: 'You vote after one side, then again after hearing both. Only the last vote counts.' },
  { title: 'Who wins', body: 'The choice with the most votes when voting closes. A tie, or fewer than 3 votes, is a hung jury. The AI judge never votes and can’t change the result.' },
  { title: 'Bots and cheating', body: 'Voting faster than a person can read, or from lots of accounts on one phone, gets stopped and sent to the owner. A banned account’s votes come off every open case.' },
  { title: 'No made-up votes', body: 'The court never adds votes, not even to its own example cases.' },
];

const PRIVACY_RULES = [
  { title: 'Usernames only', body: 'Nobody’s real name goes in a case. Not yours, not theirs. You can also file as Anonymous, and other people see no name at all.' },
  { title: 'Leave out', body: 'Names, phone numbers, addresses, emails, social handles, workplaces, schools, and any detail that would let a stranger work out who it is.' },
  { title: 'What Anonymous means', body: 'Other users never see who filed it. The owner of the app still can, so nobody can hide behind it to hurt someone.' },
  { title: 'Is it about you?', body: 'Open the case and tap “This case is about me” to ask for it to come down.' },
];

const TRUTH = [
  { title: 'A verified account isn’t a verified story', body: '“Verified account” means that person confirmed their email. The court doesn’t fact-check stories.' },
  { title: 'Think it’s made up?', body: 'Vote on the case, then tap “I think this is made up.” It opens after 5 votes and 3 days on the jury, 3 times a day.' },
  { title: 'What happens then', body: 'If at least 5 people and a quarter of the jury flag it, the case leaves public view. The filer is told why, keeps it, and can still share it with friends.' },
  { title: 'False flags cost the flagger', body: 'Don’t flag a case just because you disagree with it. We review every case that jurors flag out of public view, and only we can put it back. If it was flagged unfairly, nothing happens to the person who filed it. Jurors who flag unfairly 3 times lose the flag button.' },
];

function RuleList({ title, items }: { title: string; items: { title: string; body: string }[] }) {
  return (
    <Section title={title}>
      <Card list>
        {items.map((r) => (
          <View key={r.title} className="gap-1 py-3">
            <Text className="text-base font-semibold text-foreground">{r.title}</Text>
            <Text className="text-sm leading-5 text-muted">{r.body}</Text>
          </View>
        ))}
      </Card>
    </Section>
  );
}

export default function RulesScreen() {
  // Opened from a ballot or a case, the part they asked about comes first.
  const { part } = useLocalSearchParams<{ part?: string }>();
  const lists = [
    { key: 'conduct', title: 'Conduct', items: RULES },
    { key: 'votes', title: 'How votes are counted', items: VOTES },
    { key: 'privacy', title: 'Privacy', items: PRIVACY_RULES },
    { key: 'truth', title: 'True or made up', items: TRUTH },
  ].sort((a, b) => Number(b.key === part) - Number(a.key === part));
  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="px-5 pt-safe-offset-6 pb-safe-offset-4 gap-6">
      <View className="gap-2" testID="rules-screen">
        <MonoText className="text-xs tracking-widest text-guilty">COURT RULES</MonoText>
        <SerifText className="text-3xl font-bold text-foreground">Rules of the court</SerifText>
        <Text className="text-base leading-6 text-muted">Everyone who joins the court agrees to these.</Text>
      </View>

      {lists.map((l) => (
        <RuleList key={l.key} title={l.title} items={l.items} />
      ))}

      <Section title="The AI judge">
        <Card>
          <Text className="text-base font-semibold text-foreground">Your friends decide who’s guilty. The judge decides what they owe.</Text>
          <Text className="text-sm leading-5 text-muted">
            The jury’s verdict comes only from counting jurors’ final votes. A tie, or fewer than 3 votes, is a hung jury with no
            sentence. The judge never picks, changes or questions the verdict. Sentences are written by an AI model from OpenAI. The case title, both sides’ stories, any evidence and the vote count
            are sent to OpenAI to write the sentence and to check posts against these rules. The names on the case go with it, and
            usernames and comments are sent to be checked too. Emails and who voted which way are never sent. You agree first, and
            can turn it off in Profile. Nothing you write is shared with advertisers. Sentences are for fun and are not advice.
          </Text>
        </Card>
      </Section>

      <Button size="lg" variant="secondary" onPress={() => (pressHaptic(), router.back())}>
        Got it
      </Button>
    </ScrollView>
  );
}
