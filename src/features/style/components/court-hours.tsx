import { Segmented } from '@/components/segmented';
import { Text } from '@/components/text';
import { useStyleStore } from '@/features/style/store/style-store';
import type { CourtHours } from '@/features/style/types/style';

const HOURS: CourtHours[] = ['auto', 'day', 'night'];

const NOTE: Record<CourtHours, string> = {
  auto: 'Day colors when your phone is light, night colors when it’s dark.',
  day: 'Day colors, all the time.',
  night: 'Night colors, all the time.',
};

/** Day, night or follow the phone. Works with every theme. */
export function CourtHoursPicker() {
  const hours = useStyleStore((s) => s.courtHours);
  const setHours = useStyleStore((s) => s.setCourtHours);
  return (
    <>
      <Segmented values={HOURS} labels={['Auto', 'Day', 'Night']} value={hours} onChange={setHours} />
      <Text testID="court-hours-note" className="min-h-10 text-sm leading-5 text-muted">
        {NOTE[hours]}
      </Text>
    </>
  );
}
