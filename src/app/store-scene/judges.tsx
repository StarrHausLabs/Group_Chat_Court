import { View } from 'react-native';

import JudgesScreen from '@/app/judges';
import { StoreScene } from '@/features/store-scene/components/store-scene';

export default function JudgesScene() {
  return (
    <StoreScene>
      <View className="flex-1 bg-background pt-safe">
        <JudgesScreen />
      </View>
    </StoreScene>
  );
}
