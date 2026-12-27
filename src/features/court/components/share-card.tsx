import type { Ref } from 'react';
import { Text, View } from 'react-native';

import { MonoText } from '@/features/court/components/mono-text';
import { SerifText } from '@/features/court/components/serif-text';
import { SidesBadge } from '@/features/court/components/sides-badge';
import { VerdictStamp } from '@/features/court/components/verdict-stamp';
import type { CourtCase } from '@/features/court/types/court';
import { duration } from '@/features/court/utils/deadline';
import { DISCLAIMER, findingLine, teaser } from '@/features/court/utils/verdicts';

const WIDTH = 360;
const HEIGHT = 640;

interface ShareCardProps {
  courtCase: CourtCase;
  now: number;
  ref: Ref<View>;
}

/** The picture people share, drawn off screen. Nicknames only: no votes so far, and no evidence. */
export function ShareCard({ courtCase: c, now, ref }: ShareCardProps) {
  return (
    <View className="absolute" style={{ left: -WIDTH * 4, top: 0 }} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View ref={ref} collapsable={false} testID="share-card" className="justify-between bg-background p-8" style={{ width: WIDTH, height: HEIGHT }}>
        <View className="gap-4">
          <MonoText className="text-xs tracking-widest text-guilty">THE GROUP CHAT COURT</MonoText>
          <SidesBadge sides={c.sides} still />
          <SerifText className="text-3xl font-semibold leading-10 text-foreground" numberOfLines={5} adjustsFontSizeToFit>
            {c.title}
          </SerifText>
          {c.ruling ? null : (
            <Text className="text-lg leading-7 text-foreground" numberOfLines={4}>
              {teaser(c.story)}
            </Text>
          )}
          <Text className="text-base text-muted" numberOfLines={2}>
            {c.sideA} vs. {c.sideB}
          </Text>
        </View>
        {c.ruling ? (
          <View className="gap-4">
            <VerdictStamp ruling={c.ruling} animate={false} />
            <Text className="text-center text-base font-semibold text-foreground">{findingLine(c.ruling, c)}</Text>
            {c.verdict ? (
              <SerifText className="text-center text-lg italic leading-7 text-foreground" numberOfLines={7} adjustsFontSizeToFit>
                {c.verdict.sentence}
              </SerifText>
            ) : null}
            <Text className="text-center text-xs text-muted">{DISCLAIMER}</Text>
          </View>
        ) : (
          <View className="gap-2">
            <SerifText className="text-3xl font-bold text-foreground">You’re on the jury.</SerifText>
            {c.closesAt ? <MonoText className="text-base font-bold text-guilty">{duration(c.closesAt, now)} left to vote</MonoText> : null}
          </View>
        )}
      </View>
    </View>
  );
}
