import { View } from 'react-native';

import { ShareCardFace } from '@/features/court/components/share-card';
import type { CourtCase } from '@/features/court/types/court';
import { CARD_HEIGHT, CARD_WIDTH } from '@/features/style/components/look-frame';
import type { CardLook } from '@/features/style/types/style';

interface CardPreviewProps {
  courtCase: CourtCase;
  now: number;
  look: CardLook;
  /** How much of the full-size card to show, e.g. 0.5. */
  scale: number;
  testID?: string;
}

/** The real share card in a look, shrunk to fit. It's what gets shared, so a preview never lies. */
export function CardPreview({ courtCase, now, look, scale, testID }: CardPreviewProps) {
  return (
    <View
      testID={testID}
      className="self-center overflow-hidden rounded-xl border border-border"
      style={{ width: CARD_WIDTH * scale, height: CARD_HEIGHT * scale }}
      accessible
      accessibilityRole="image"
      accessibilityLabel={`Preview of the ${look} card`}>
      <View pointerEvents="none" style={{ transform: [{ scale }], transformOrigin: 'top left' }}>
        <ShareCardFace courtCase={courtCase} now={now} look={look} />
      </View>
    </View>
  );
}
