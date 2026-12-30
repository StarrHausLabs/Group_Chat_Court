import { useEffect, useState } from 'react';

import { useCourtStore } from '@/features/court/store/court-store';
import type { Judge } from '@/features/court/types/court';
import { usePurchases } from '@/features/purchases/hooks/use-purchases';
import { apiGet, apiPost } from '@/lib/api';
import { ALL_ACCESS } from '@/lib/purchases';

interface JudgesReply {
  owned: Judge[];
  nicknames?: Partial<Record<Judge, string>>;
  products: { judge: Judge; productId: string }[];
}

const text = (e: unknown, fallback: string) => (e instanceof Error && e.message ? e.message : fallback);

export function useJudges() {
  const owned = useCourtStore((s) => s.ownedJudges);
  const [products, setProducts] = useState<JudgesReply['products']>([]);
  const [nicknames, setNicknames] = useState<Partial<Record<Judge, string>>>({});
  const [asked, setAsked] = useState(false);
  const [saving, setSaving] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const shop = usePurchases([ALL_ACCESS, ...products.map((p) => p.productId)]);

  useEffect(() => {
    let live = true;
    apiGet<JudgesReply>('/judges')
      .then((reply) => {
        if (!live) return;
        useCourtStore.getState().setOwnedJudges(reply.owned);
        setProducts(reply.products);
        setNicknames(reply.nicknames ?? {});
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

  /** Returns null when saved, or the reason the name was turned down. */
  const rename = async (judge: Judge, name: string): Promise<string | null> => {
    setSaving(`name-${judge}`);
    try {
      const reply = await apiPost<{ nicknames: Partial<Record<Judge, string>> }>('/judges/nickname', { judge, name: name.trim() });
      setNicknames(reply.nicknames ?? {});
      return null;
    } catch (e) {
      return text(e, 'That name couldn’t be saved. Try again.');
    } finally {
      setSaving(null);
    }
  };

  return {
    owned,
    nicknames,
    rename,
    products,
    shop,
    price: shop.price,
    loading: !asked || !shop.loaded,
    busy: saving ?? shop.busy,
    message: shop.message ?? problem,
    onSale: products.some((p) => shop.price(p.productId) !== null),
  };
}
