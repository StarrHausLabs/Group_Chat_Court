import { ScrollView, View } from 'react-native';

import { StatusBarScrim } from '@/components/status-bar-scrim';
import { SharePanel } from '@/features/court/components/share-panel';
import { useShareCase } from '@/features/court/hooks/use-share-case';
import { StoreScene } from '@/features/store-scene/components/store-scene';
import { sceneCases } from '@/features/store-scene/utils/scene-data';

/** Scrolls the style picker under the status bar, so the card, message and send button all sit clear of the frame's crop. */
const PAST_STYLE_PICKER = { x: 0, y: 116 };

/** The real share panel from a closed case, scrolled to the card and the message. */
export default function ShareScene() {
  const courtCase = sceneCases()['scene-verdict'];
  const sharing = useShareCase(courtCase);
  return (
    <StoreScene>
      <View className="flex-1 bg-background">
        <ScrollView
          className="flex-1"
          contentOffset={PAST_STYLE_PICKER}
          showsVerticalScrollIndicator={false}
          contentContainerClassName="px-5 pt-safe-offset-4 pb-safe-offset-4 gap-6">
          <SharePanel sharing={sharing} courtCase={courtCase} now={Date.now()} />
        </ScrollView>
        <StatusBarScrim />
      </View>
    </StoreScene>
  );
}
