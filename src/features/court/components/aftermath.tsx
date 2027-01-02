import { Button, TextArea } from 'heroui-native';
import { View } from 'react-native';

import { Card } from '@/components/card';
import { pressHaptic } from '@/components/pressable';
import { Section } from '@/components/section';
import { Text } from '@/components/text';
import { FormError } from '@/features/court/components/form-error';
import { MonoText } from '@/features/court/components/mono-text';
import type { CourtCase } from '@/features/court/types/court';

export const AFTERMATH_MAX = 500;

interface AftermathProps {
  courtCase: CourtCase;
  draft: string;
  busy: boolean;
  error: string | null;
  onChange: (text: string) => void;
  onSend: () => void;
}

/** What happened after the verdict. Each side can tell it once, and everyone who judged the case can read it. */
export function Aftermath({ courtCase: c, draft, busy, error, onChange, onSend }: AftermathProps) {
  const told = c.aftermath ?? [];
  if (!told.length && !c.canTellAftermath) return null;
  return (
    <Section title="The aftermath">
      {told.length ? (
        <Card list>
          {told.map((a) => (
            <View key={a.side} testID={`told-${a.side}`} className="gap-1 py-3">
              <MonoText className="text-xs tracking-widest text-muted">{(a.side === 'a' ? c.sideA : c.sideB).toUpperCase()}</MonoText>
              <Text className="text-base leading-6 text-foreground">{a.text}</Text>
            </View>
          ))}
        </Card>
      ) : null}
      {c.canTellAftermath ? (
        <Card>
          <Text className="text-base font-semibold text-foreground">So, what happened next?</Text>
          <Text className="text-sm leading-5 text-muted">
            Did they do the sentence? Are you still talking? Tell your jurors once. Leave out real names and anything private.
          </Text>
          <TextArea testID="aftermath-text" placeholder="They bought the pizza, but…" value={draft} onChangeText={onChange} maxLength={AFTERMATH_MAX} />
          <Text className="text-sm text-muted">{AFTERMATH_MAX - draft.length} characters left</Text>
          <FormError text={error} />
          <Button testID="send-aftermath" variant="secondary" onPress={() => (pressHaptic(), onSend())} isDisabled={busy}>
            {busy ? 'Sending…' : 'Tell the jury'}
          </Button>
        </Card>
      ) : null}
    </Section>
  );
}
