import { Segmented } from '@/components/segmented';
import { Text } from '@/components/text';
import { useStyleStore } from '@/features/style/store/style-store';
import type { CourtHours } from '@/features/style/types/style';
import { THEMES } from '@/features/style/utils/catalog';

const HOURS: CourtHours[] = ['auto', 'day', 'night'];

const NOTE: Record<CourtHours, string> = {
  auto: 'Day Session when your phone is light, Night Session when it’s dark.',
  day: 'Day Session, all the time.',
  night: 'Night Session, all the time.',
};

/** Picks between the two free looks. Paid themes have one look, so it waits while one is on. */
export function CourtHoursPicker() {
  const hours = useStyleStore((s) => s.courtHours);
  const setHours = useStyleStore((s) => s.setCourtHours);
  const theme = useStyleStore((s) => s.preview ?? s.theme);
  const paid = theme === 'classic' ? null : THEMES.find((t) => t.id === theme)?.name;
  return (
    <>
      <Segmented values={HOURS} labels={['Auto', 'Day', 'Night']} value={hours} onChange={setHours} />
      <Text testID="court-hours-note" className="min-h-10 text-sm leading-5 text-muted">
        {paid ? `${paid} looks the same day and night. Court hours works with the free look.` : NOTE[hours]}
      </Text>
    </>
  );
}
