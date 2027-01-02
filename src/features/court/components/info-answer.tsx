import { Button, TextArea } from 'heroui-native';
import { View } from 'react-native';

import { Card } from '@/components/card';
import { pressHaptic } from '@/components/pressable';
import { Section } from '@/components/section';
import { Text } from '@/components/text';
import { FormError } from '@/features/court/components/form-error';
import type { CaseInfo } from '@/features/court/types/court';
import { DETAIL_MAX, NEEDS, NEED_LABELS, totalAsks } from '@/features/court/utils/needs';

interface InfoAnswerProps {
  info: CaseInfo;
  draft: string;
  busy: boolean;
  error: string | null;
  onChange: (text: string) => void;
  onSend: () => void;
}

export function InfoAnswer({ info, draft, busy, error, onChange, onSend }: InfoAnswerProps) {
  const total = totalAsks(info);
  return (
    <Section title={total ? 'Something’s missing' : 'New evidence'}>
      <Card>
        <Text testID="info-asks" className="text-base font-semibold text-foreground">
          {total === 0 ? 'Got something to add?' : total === 1 ? '1 juror needs more info' : `${total} jurors need more info`}
        </Text>
        {total ? (
          <View className="gap-1">
            {NEEDS.filter((need) => info.needs?.[need]).map((need) => (
              <Text key={need} className="text-sm text-foreground">
                {NEED_LABELS[need]} · {info.needs?.[need]}
              </Text>
            ))}
          </View>
        ) : null}
        {total === 0 ? <Text className="text-sm leading-5 text-muted">It goes with your case, and everyone who voted hears about it. Votes already cast don’t change.</Text> : null}
        {info.canAdd ? (
          <View className="gap-3">
            <TextArea testID="info-detail" placeholder={total ? 'Add what’s missing…' : 'I found the receipt, and…'} value={draft} onChangeText={onChange} maxLength={DETAIL_MAX} />
            <Text className="text-sm text-muted">
              {DETAIL_MAX - draft.length} characters left · You can add {info.left} more
            </Text>
            <FormError text={error} />
            <Button testID="send-info" variant="secondary" onPress={() => (pressHaptic(), onSend())} isDisabled={busy}>
              Add to the case
            </Button>
          </View>
        ) : (
          <Text className="text-sm leading-5 text-muted">You’ve added all you can to this case.</Text>
        )}
      </Card>
    </Section>
  );
}
