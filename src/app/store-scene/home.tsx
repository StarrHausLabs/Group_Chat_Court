import CourtScreen from '@/app/(tabs)/index';
import { StoreScene } from '@/features/store-scene/components/store-scene';

export default function HomeScene() {
  return (
    <StoreScene>
      <CourtScreen />
    </StoreScene>
  );
}
