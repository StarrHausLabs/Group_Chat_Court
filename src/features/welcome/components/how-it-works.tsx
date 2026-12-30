import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { View } from 'react-native';

import { Card } from '@/components/card';
import { Section } from '@/components/section';
import { Text } from '@/components/text';
import { SerifText } from '@/features/court/components/serif-text';
import { JURIES } from '@/features/court/utils/juries';
import { useCourtColors } from '@/features/style/hooks/use-court-colors';

type Icon = ComponentProps<typeof Ionicons>['name'];

const TRUST: { icon: Icon; title: string; body: string }[] = [
  {
    icon: 'eye-off-outline',
    title: 'No real names',
    body: 'Everyone goes by a username, and you can file as Anonymous. Other people never see who filed. The app’s owner still can, if a case is reported.',
  },
  {
    icon: 'chatbubbles-outline',
    title: 'Both sides get a say',
    body: 'Send the other person a private link. They have 48 hours to answer, no app needed.',
  },
  {
    icon: 'checkmark-done-outline',
    title: 'One person, one vote',
    body: 'Votes are final, and the count stays hidden until you’ve voted. The court never adds fake votes.',
  },
];

function Point({ icon, title, body }: { icon: Icon; title: string; body: string }) {
  const Court = useCourtColors();
  return (
    <View className="flex-row gap-3 py-3">
      <Ionicons name={icon} size={22} color={Court.gold} />
      <View className="flex-1 gap-1">
        <Text className="text-base font-semibold text-foreground">{title}</Text>
        <Text className="text-sm leading-5 text-muted">{body}</Text>
      </View>
    </View>
  );
}

/** The app in one read. Shown once after joining, and any time from Profile. */
export function HowItWorks() {
  return (
    <View className="gap-6">
      <View className="gap-2">
        <SerifText className="text-5xl text-gold" accessibilityRole="header">
          You’re the jury
        </SerifText>
        <Text className="text-base leading-6 text-muted">
          Hear the petty argument and vote on who’s guilty. When voting closes, an AI judge writes a silly sentence.
        </Text>
      </View>

      <Section title="Your case, your audience">
        <Card list>
          {JURIES.map((j) => (
            <Point key={j.value} icon={j.icon} title={j.label} body={j.note} />
          ))}
        </Card>
        <Text className="px-1 text-sm leading-5 text-muted">You choose each time you file a case.</Text>
      </Section>

      <Section title="Fair and private">
        <Card list>
          {TRUST.map((t) => (
            <Point key={t.title} {...t} />
          ))}
        </Card>
      </Section>
    </View>
  );
}
