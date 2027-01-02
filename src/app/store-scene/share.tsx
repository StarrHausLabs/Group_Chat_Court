import { ScrollView } from 'react-native';

import { SharePanel } from '@/features/court/components/share-panel';
import { useShareCase } from '@/features/court/hooks/use-share-case';
import { StoreScene } from '@/features/store-scene/components/store-scene';
import { sceneCases } from '@/features/store-scene/utils/scene-data';

/** The real share panel from a closed case, opened right at the card. */
export default function ShareScene() {
  const courtCase = sceneCases()['scene-verdict'];
  const sharing = useShareCase(courtCase);
  return (
    <StoreScene>
      <ScrollView className="flex-1 bg-background" contentContainerClassName="px-5 pt-safe-offset-4 pb-safe-offset-4 gap-6">
        <SharePanel sharing={sharing} courtCase={courtCase} now={Date.now()} />
      </ScrollView>
    </StoreScene>
  );
}
