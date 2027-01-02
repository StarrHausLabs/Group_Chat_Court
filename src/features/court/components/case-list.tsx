import { router } from "expo-router";
import { Fragment, useEffect } from "react";
import { View } from "react-native";
import { Text } from "@/components/text";

import { Card } from "@/components/card";
import { FeedAd } from "@/features/ads/components/feed-ad";
import { useAdsStore } from "@/features/ads/store/ads-store";
import { Pressable } from "@/components/pressable";
import { MonoText } from "@/features/court/components/mono-text";
import { SerifText } from "@/features/court/components/serif-text";
import { SidesBadge } from "@/features/court/components/sides-badge";
import { Stamp } from "@/features/court/components/stamp";
import type { HotCase } from "@/features/court/types/court";
import { closesIn } from "@/features/court/utils/deadline";

interface CaseListProps {
  cases: HotCase[];
  now: number;
}

/** Public cases open for voting. */
// One ad after every 6 cases, so a case always comes first.
const AD_EVERY = 6;

export function CaseList({ cases, now }: CaseListProps) {
  useEffect(() => {
    useAdsStore
      .getState()
      .load()
      .catch(() => {});
  }, []);

  return (
    <Card list>
      {cases.map((c, i) => (
        <Fragment key={c.id}>
          <Pressable
            testID={`hot-${c.id}`}
            accessibilityRole="button"
            onPress={() => router.push(`/case/${c.id}`)}
          >
            <View className="gap-2 py-4">
              <View className="flex-row flex-wrap items-center justify-between gap-2">
                <Text className="text-xs font-semibold uppercase tracking-wide text-muted">
                  {c.byCourt ? `${c.category} · By the court` : c.category}
                </Text>
                <View className="flex-row items-center gap-2">
                  {c.newEvidence ? (
                    <Text testID={`new-evidence-${c.id}`} className="text-xs font-bold text-gold">New evidence</Text>
                  ) : null}
                  <SidesBadge sides={c.sides} />
                </View>
              </View>
              <SerifText
                className="text-lg font-semibold text-foreground"
                numberOfLines={2}
              >
                {c.title}
              </SerifText>
              <Text className="text-sm leading-5 text-muted" numberOfLines={2}>
                {c.excerpt}
              </Text>
              <View className="flex-row items-center justify-between gap-3">
                <MonoText className="text-xs text-foreground">
                  {c.total === null
                    ? "Vote to see the count"
                    : `${c.total} ${c.total === 1 ? "vote" : "votes"}`}
                </MonoText>
                {c.stamp ? (
                  <Stamp scale={c.stamp} size="xs" />
                ) : (
                  <MonoText className="text-xs text-guilty">
                    {closesIn(c.closesAt, now)}
                  </MonoText>
                )}
              </View>
            </View>
          </Pressable>
          {(i + 1) % AD_EVERY === 0 && i + 1 < cases.length ? <FeedAd /> : null}
        </Fragment>
      ))}
    </Card>
  );
}
