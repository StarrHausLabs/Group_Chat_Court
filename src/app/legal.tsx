import { router, useLocalSearchParams } from 'expo-router';
import { Button } from 'heroui-native';
import { ScrollView, View } from 'react-native';
import { Text } from '@/components/text';

import { Card } from '@/components/card';
import { pressHaptic } from '@/components/pressable';
import { MonoText } from '@/features/court/components/mono-text';
import { SerifText } from '@/features/court/components/serif-text';

const CONTACT = 'mtnvmolehillcontact@yahoo.com';

const TERMS = [
  { title: 'Who can use it', body: 'You must be 18 or older. By creating an account you confirm your age and agree to these terms and the rules of the court.' },
  { title: 'Petty stuff only', body: 'Mountain v. Molehill is for low-stakes, everyday disagreements. Serious, private or intimate matters, anything about a child, and anyone’s real name are not allowed and are removed.' },
  { title: 'Child safety', body: 'Zero tolerance for child sexual abuse and exploitation. Anything that sexualizes or endangers a child is removed, the account is banned, and it is reported to the authorities.' },
  { title: 'Your content', body: 'You own what you write. You let us show it to the people who can see the case and to check it against the rules. Everything is checked before it appears, and content can be hidden or held for review.' },
  { title: 'Moderation', body: 'Automatic and AI checks can block, hide or hold content and pause an account for up to 24 hours. Only the owner of the app can permanently ban an account or decide an appeal. You can appeal hidden content and pauses from the Profile tab.' },
  { title: 'AI sentences', body: 'The jury’s verdict comes only from jurors’ votes. The judge’s sentence is written by an AI model for entertainment. It is not advice, and it can be wrong.' },
  { title: 'Purchases', body: 'Judges, judge bundles and styles are one-time purchases through the App Store or Google Play and are tied to your account. All Access, when it is offered in the app, is a one-time purchase that unlocks every judge, theme and card style; it does not remove ads. Restore Purchases brings them back on a new phone. Refunds are handled by the store.' },
  { title: 'Ad-Free subscription', body: 'When it is offered in the app, Ad-Free is a monthly subscription, $2.99 per month in the US. Prices in other countries are shown before you buy. It removes the banner and the ads in the case feed. Payment is charged to your Apple or Google account, and it renews every month until canceled. Cancel at least 24 hours before the renewal date: on iPhone in Settings > your name > Subscriptions, on Android in Google Play > your profile > Payments & subscriptions > Subscriptions. Ad-Free stays on until the end of the month you paid for. Deleting the app or your account does not cancel it.' },
  { title: 'Ads', body: 'The app can show clearly labeled ads in the case feed, a banner above the tab bar, and optional reward videos. Ad-Free turns the banner and feed ads off while you are subscribed; reward videos stay optional.' },
  { title: 'Ending your account', body: 'You can delete your account at any time from the Profile tab. We can suspend accounts that break the rules.' },
  { title: 'No warranty', body: 'The app is provided as is. To the extent the law allows, we are not liable for what users post or for losses from using the app.' },
  { title: 'Contact', body: `Questions about these terms: ${CONTACT}` },
];

const PRIVACY = [
  { title: 'What we collect', body: 'Your email and username; the cases, stories, evidence text, summons responses, votes, statements, reviews, reports (including ad reports) and blocks you make; and your purchases. The app also makes a random code for your phone and sends it with your votes, so one phone can’t vote twice on a case. It isn’t your advertising ID and says nothing about you. We also count app usage, such as which screens open, to improve the app.' },
  { title: 'Why', body: 'To run your account and cases, show results and rankings, keep the court safe, restore purchases, and fix problems. We do not sell your personal information.' },
  { title: 'OpenAI', body: 'The case title, both sides’ stories, evidence text and vote count are sent to OpenAI to write the sentence. The names on the case go with it: the filer’s username, unless the case is anonymous, and the name used for the other side. Usernames, cases, replies, comments and anything that gets reported are also sent to OpenAI to check them against the rules. Emails and who voted which way are never sent. You agree to this before you send anything you write, including your username. You can turn it off any time in Profile, under AI and privacy.' },
  { title: 'Google AdMob', body: 'When ads are on, Google AdMob may receive your device’s advertising ID, IP address and ad interactions to show and measure ads. If you decline tracking or ad consent, only non-personalized ads are shown. Your cases, stories and evidence are never sent to advertisers.' },
  { title: 'App Store and Google Play', body: 'Purchases are processed by Apple or Google. We receive a receipt to confirm the purchase, not your payment details.' },
  { title: 'RevenueCat', body: 'RevenueCat keeps track of judge, style, All Access and Ad-Free purchases using your account’s ID, so they come back on a new phone.' },
  { title: 'OneSignal', body: 'If you turn notifications on, OneSignal receives your account’s ID, your device’s notification token and basic device details to deliver them. Notifications can show a case title. You choose which ones you get in Profile > Notifications.' },
  { title: 'Who sees your cases', body: 'Private cases are seen only by people with the invite. Public cases can be seen by anyone, with your username on them, or “Anonymous” if you pick that. The app’s owner can still see which account filed a case, to act on reports. Jurors stay anonymous to other users.' },
  { title: 'Reports', body: 'Reports go to the app owner for review. The person reported is never told who reported them.' },
  { title: 'Deleting your data', body: 'Delete account in the Profile tab erases your account, cases, votes, statements and record for good. Moderation logs about rule-breaking and reports about ads may be kept to keep the court safe. Apple, Google and RevenueCat may keep their own purchase records.' },
  { title: 'Age', body: 'The app is for adults 18 and older and is not directed at children.' },
  { title: 'Contact', body: `Privacy questions or requests: ${CONTACT}` },
];

export default function LegalScreen() {
  const { doc } = useLocalSearchParams<{ doc?: string }>();
  const privacy = doc === 'privacy';
  const items = privacy ? PRIVACY : TERMS;

  return (
    <ScrollView className="flex-1 bg-background" contentContainerClassName="px-5 pt-safe-offset-6 pb-safe-offset-4 gap-6">
      <View className="flex-row items-start justify-between gap-4">
        <View className="flex-1 gap-2" testID={privacy ? 'privacy-screen' : 'terms-screen'}>
          <MonoText className="text-xs tracking-widest text-guilty">{privacy ? 'PRIVACY' : 'TERMS'}</MonoText>
          <SerifText className="text-3xl font-bold text-foreground">{privacy ? 'Privacy policy' : 'Terms of use'}</SerifText>
          <Text className="text-base leading-6 text-muted">Mountain v. Molehill</Text>
        </View>
        <Button testID="close-legal" size="sm" variant="secondary" onPress={() => (pressHaptic(), router.back())}>
          Done
        </Button>
      </View>

      <Card list>
        {items.map((r) => (
          <View key={r.title} className="gap-1 py-3">
            <Text className="text-base font-semibold text-foreground">{r.title}</Text>
            <Text className="text-sm leading-5 text-muted">{r.body}</Text>
          </View>
        ))}
      </Card>

      <Button size="lg" variant="secondary" onPress={() => (pressHaptic(), router.back())}>
        Done
      </Button>
    </ScrollView>
  );
}
