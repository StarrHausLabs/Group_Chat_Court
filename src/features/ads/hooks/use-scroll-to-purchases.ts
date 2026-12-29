import { useEffect, useRef } from 'react';
import type { LayoutChangeEvent, ScrollView } from 'react-native';

import { useAdsStore } from '@/features/ads/store/ads-store';

const ROOM_ABOVE = 120;
/** The record above the purchases loads late and pushes them down, so follow them for a moment. */
const FOLLOW_MS = 3000;

/** Brings Profile's purchases into view after a "Remove ads" link is tapped. */
export function useScrollToPurchases() {
  const askedAt = useAdsStore((s) => s.removeAskedAt);
  const scrollRef = useRef<ScrollView>(null);
  const top = useRef<number | null>(null);

  const scroll = () => {
    if (top.current === null) return;
    scrollRef.current?.scrollTo({ y: Math.max(0, top.current - ROOM_ABOVE), animated: true });
  };

  useEffect(() => {
    if (Date.now() - askedAt < FOLLOW_MS) scroll();
  }, [askedAt]);

  const onLayout = (e: LayoutChangeEvent) => {
    top.current = e.nativeEvent.layout.y;
    if (Date.now() - askedAt < FOLLOW_MS) scroll();
  };

  return { scrollRef, onLayout };
}
