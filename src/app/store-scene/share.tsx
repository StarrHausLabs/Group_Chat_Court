import { useWindowDimensions, View } from 'react-native';

import { StoreScene } from '@/features/store-scene/components/store-scene';
import { sceneCases } from '@/features/store-scene/utils/scene-data';
import { CardPreview } from '@/features/style/components/card-preview';
import { CARD_WIDTH } from '@/features/style/components/look-frame';

export default function ShareScene() {
  const { width } = useWindowDimensions();
  return (
    <StoreScene>
      <View className="flex-1 items-center justify-center bg-background pt-safe pb-safe">
        <CardPreview courtCase={sceneCases()['scene-verdict']} now={Date.now()} look="classic" scale={(width - 40) / CARD_WIDTH} />
      </View>
    </StoreScene>
  );
}
