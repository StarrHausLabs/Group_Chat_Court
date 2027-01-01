import { router, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';

import CaseScreen from '@/app/case/[id]';
import { StoreScene } from '@/features/store-scene/components/store-scene';

/** The real case screen on a sample case. */
export function CaseScene({ caseID }: { caseID: string }) {
  const { id } = useLocalSearchParams<{ id?: string }>();
  useEffect(() => {
    if (id !== caseID) router.setParams({ id: caseID });
  }, [id, caseID]);
  return <StoreScene>{id === caseID ? <CaseScreen /> : null}</StoreScene>;
}
