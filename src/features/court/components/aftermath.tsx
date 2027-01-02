import { Button, TextArea } from 'heroui-native';
import { View } from 'react-native';

import { Card } from '@/components/card';
import { pressHaptic } from '@/components/pressable';
import { Section } from '@/components/section';
import { Text } from '@/components/text';
import { ChoiceChips } from '@/features/court/components/choice-chips';
import { FormError } from '@/features/court/components/form-error';
import { MonoText } from '@/features/court/components/mono-text';
import type { CourtCase, UpdateKind } from '@/features/court/types/court';

export const AFTERMATH_MAX = 500;

const KINDS: { value: UpdateKind; label: string }[] = [
  { value: 'aftermath', label: 'What happened next' },
  { value: 'late', label: 'New evidence' },
];

const HINT: Record<UpdateKind, { ask: string; example: string }> = {
  aftermath: { ask: 'Did they do the sentence? Are you still talking?', example: 'They bought the pizza, but…' },
  late: { ask: 'Found something after the verdict? It won’t change the votes, but the jury will want to see it.', example: 'I found the receipt, and…' },
};

interface AftermathProps {
  courtCase: CourtCase;
  draft: string;
  kind: UpdateKind;
  busy: boolean;
  error: string | null;
  onKind: (kind: UpdateKind) => void;
  onChange: (text: string) => void;
  onSend: () => void;
}

/** Everything the two sides add after the verdict. It stays with the case, and everyone who judged it can read it. */
export function Aftermath({ courtCase: c, draft, kind, busy, error, onKind, onChange, onSend }: AftermathProps) {
  const told = c.aftermath ?? [];
  const left = c.updatesLeft ?? 0;
  if (!told.length && !left) return null;
  return (
    <Section title="The aftermath">
      {told.length ? (
        <Card list>
          {told.map((a) => (
            <View key={`${a.side}-${a.at}`} testID={`told-${a.side}`} className="gap-1 py-3">
              <MonoText className="text-xs tracking-widest text-muted">{(a.side === 'a' ? c.sideA : c.sideB).toUpperCase()}</MonoText>
              {a.kind === 'late' ? <Text className="text-xs font-bold text-gold">New evidence</Text> : null}
              <Text className="text-base leading-6 text-foreground">{a.text}</Text>
            </View>
          ))}
        </Card>
      ) : null}
      {left ? (
        <Card>
          <Text className="text-base font-semibold text-foreground">{told.length ? 'Anything else for the jury?' : 'Update your jury'}</Text>
          <ChoiceChips options={KINDS} value={kind} onChange={onKind} />
          <Text className="text-sm leading-5 text-muted">{HINT[kind].ask} Leave out real names and anything private.</Text>
          <TextArea testID="aftermath-text" placeholder={HINT[kind].example} value={draft} onChangeText={onChange} maxLength={AFTERMATH_MAX} />
          <Text className="text-sm text-muted">{`${AFTERMATH_MAX - draft.length} characters left · ${left} ${left === 1 ? 'update' : 'updates'} left`}</Text>
          <FormError text={error} />
          <Button testID="send-aftermath" variant="secondary" onPress={() => (pressHaptic(), onSend())} isDisabled={busy}>
            {busy ? 'Sending…' : 'Tell the jury'}
          </Button>
        </Card>
      ) : null}
    </Section>
  );
}
