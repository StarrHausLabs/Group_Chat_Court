import { useEffect, useState } from 'react';

import { useCourtStore } from '@/features/court/store/court-store';
import { freeJudge, useExtrasStore } from '@/features/court/store/extras-store';
import type { Judge } from '@/features/court/types/court';
import { usePurchases } from '@/features/purchases/hooks/use-purchases';
import { apiGet } from '@/lib/api';
import { ALL_ACCESS } from '@/lib/purchases';

/** The first three judges, sold together. The server unlocks the same three. */
export const TRIO_PRODUCT = 'judge_trio';
export const TRIO: Judge[] = ['sassy', 'comedian', 'rude'];

interface JudgesReply {
  owned: Judge[];
  week?: Judge | null;
  weekEnds?: string;
  products: { judge: Judge; productId: string }[];
}

const text = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback);

export function useJudges() {
  const owned = useCourtStore((s) => s.ownedJudges);
  const week = useExtrasStore((s) => s.weekJudge);
  const [products, setProducts] = useState<JudgesReply['products']>([]);
  const [asked, setAsked] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const shop = usePurchases([ALL_ACCESS, TRIO_PRODUCT, ...products.map((p) => p.productId)]);

  useEffect(() => {
    let live = true;
    apiGet<JudgesReply>('/judges')
      .then((reply) => {
        if (!live) return;
        useCourtStore.getState().setOwnedJudges(reply.owned);
        useExtrasStore.getState().setWeekJudge(reply.week, reply.weekEnds);
        setProducts(reply.products);
      })
      .catch((e) => {
        if (live) setProblem(text(e, 'The judges couldn’t be reached.'));
      })
      .finally(() => {
        if (live) setAsked(true);
      });
    return () => {
      live = false;
    };
  }, []);

  return {
    owned,
    /** Judge of the Week: free for everyone until Monday, and still for sale. */
    free: freeJudge(week),
    products,
    shop,
    price: shop.price,
    loading: !asked || !shop.loaded,
    busy: shop.busy,
    message: shop.message ?? problem,
    onSale: products.some((p) => shop.price(p.productId) !== null),
  };
}
