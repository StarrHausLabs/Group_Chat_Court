import { useEffect, useState } from 'react';
import { LogBox } from 'react-native';

import { useExtrasStore } from '@/features/court/store/extras-store';
import { useCourtStore } from '@/features/court/store/court-store';
import { useRewardsStore } from '@/features/rewards/store/rewards-store';
import { SCENE_AVATAR, sceneCases, sceneFlips, sceneHot, sceneRewards, sceneWeek } from '@/features/store-scene/utils/scene-data';
import { useStyleStore } from '@/features/style/store/style-store';
import { useUsernameStore } from '@/features/username/store/username-store';

const nothing = async () => {};

/** Fills the app with sample cases for a store screenshot. Loading and signing out are switched off so nothing replaces them. */
function seed() {
  const hot = sceneHot();
  useCourtStore.setState({
    reset: () => {},
    loadDaily: nothing,
    loadCase: nothing,
    loadHot: nothing,
    loadDocket: nothing,
    loadRecord: nothing,
    loadFlips: nothing,
    loadNotices: nothing,
    loadAvatar: nothing,
    setOwnedJudges: () => {},
    cases: sceneCases(),
    dailyID: 'scene-daily',
    docket: [],
    hot: { juicy: hot, trending: hot, voted: hot, new: hot, 'juicy-both': hot, 'trending-both': hot, 'voted-both': hot, 'new-both': hot },
    flips: sceneFlips(),
    ownedJudges: ['sassy', 'comedian', 'rude'],
    seatedCelebrated: true,
    clipsSeen: { 'scene-verdict': true },
    avatar: SCENE_AVATAR,
  });
  useExtrasStore.setState({ reset: () => {}, loadStories: nothing, loadWeekJudge: nothing, setWeekJudge: () => {}, theme: null, weekJudge: null, aftermaths: [], divide: null, months: {}, monthSeen: null });
  useRewardsStore.setState({ reset: () => {}, load: nothing, loadWeek: nothing, rewards: sceneRewards(), week: sceneWeek() });
  useUsernameStore.setState({ reset: () => {}, load: nothing, name: 'WaffleDocket', listed: true, status: 'set' });
  useStyleStore.setState({ theme: 'classic', courtHours: 'day', cardLook: 'classic', preview: null, previewEnds: null, previewOver: null });
}

export function useStoreScene(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (!__DEV__) return;
    LogBox.ignoreAllLogs();
    seed();
    setReady(true);
  }, []);
  return ready;
}
