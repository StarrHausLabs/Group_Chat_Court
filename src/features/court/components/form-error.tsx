import { Text } from '@/components/text';

/** Why a form didn't send, shown right above its button. */
export function FormError({ text }: { text: string | null }) {
  return text ? (
    <Text testID="form-error" accessibilityLiveRegion="polite" className="text-sm leading-5 text-danger">
      {text}
    </Text>
  ) : null;
}
