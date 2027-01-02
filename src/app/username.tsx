import { View } from 'react-native';
import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

import { Card } from '@/components/card';
import { Text } from '@/components/text';
import { SerifText } from '@/features/court/components/serif-text';
import { FORM_ROOM, UsernameForm } from '@/features/username/components/username-form';

/** Shown once, right after joining, before anything else opens. */
export default function UsernameScreen() {
  return (
    <KeyboardAwareScrollView bottomOffset={FORM_ROOM} className="flex-1 bg-background" contentContainerClassName="px-5 pt-safe-offset-12 pb-safe-offset-4 gap-6" keyboardShouldPersistTaps="handled">
      <View className="gap-2" testID="username-screen">
        <SerifText className="text-5xl leading-tight text-gold">Who’s on the jury?</SerifText>
        <Text className="text-base leading-6 text-muted">
          Pick a username. It’s the only name anyone sees here, on your cases and in the rankings. Make it silly, and leave your real name out of it.
        </Text>
      </View>
      <Card>
        <UsernameForm cta="Take my seat" />
      </Card>
    </KeyboardAwareScrollView>
  );
}
