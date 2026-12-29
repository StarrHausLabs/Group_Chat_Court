import type { Ref } from 'react';
import { View } from 'react-native';

import { Card } from '@/components/card';
import { Text } from '@/components/text';
import { Court } from '@/constants/theme';
import { InitialDisc } from '@/features/court/components/initial-disc';
import { SerifText } from '@/features/court/components/serif-text';
import { CardFooter } from '@/features/court/components/story-slides';
import type { CourtCase } from '@/features/court/types/court';
import { duration } from '@/features/court/utils/deadline';
import { RULING_STAMP, blameLine, share, teaser } from '@/features/court/utils/verdicts';

const WIDTH = 360;
const HEIGHT = 640;
export const MIN_FLIP_VOTES = 10;

/** "61% flipped": real numbers, only once the case has closed and at least 10 jurors took The Flip. */
export function flipLine(c: CourtCase): string | null {
  const f = c.flipStats;
  if (!c.ruling || !f || f.flips < MIN_FLIP_VOTES || f.flipped === 0) return null;
  return `${f.percent}% flipped after hearing both sides`;
}

interface ShareCardProps {
  courtCase: CourtCase;
  now: number;
  ref: Ref<View>;
}

/** The picture people share, drawn off screen. Nicknames only: no votes so far, and no evidence. */
export function ShareCard({ courtCase: c, now, ref }: ShareCardProps) {
  const ruling = c.ruling;
  const guilty = ruling === 'side_a' || ruling === 'side_b' || ruling === 'both';
  const blamed = ruling === 'side_a' ? c.sideA : ruling === 'side_b' ? c.sideB : null;
  const pct = ruling && ruling !== 'hung' && c.counts && c.total ? share(c.counts, c.total, ruling) : null;
  const flipped = flipLine(c);

  return (
    <View className="absolute" style={{ left: -WIDTH * 4, top: 0 }} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <View ref={ref} collapsable={false} testID="share-card" className="justify-between bg-background p-8" style={{ width: WIDTH, height: HEIGHT }}>
        <View className="items-center gap-3">
          <SerifText className="text-2xl text-gold">MOUNTAIN V. MOLEHILL</SerifText>
          <SerifText className="text-center text-3xl leading-8 text-foreground" numberOfLines={3} adjustsFontSizeToFit>
            {c.title}
          </SerifText>
          <Text className="text-sm text-muted" numberOfLines={1}>
            {c.sideA} vs. {c.sideB}
          </Text>
        </View>

        {ruling ? (
          <View className="items-center gap-4">
            {blamed ? <InitialDisc name={blamed} tone={ruling === 'side_a' ? 'gold' : 'violet'} size="lg" /> : null}
            <Text
              className={guilty ? 'text-center font-display text-7xl text-gold' : 'text-center font-display text-5xl text-foreground'}
              style={guilty ? { textShadowColor: Court.gold, textShadowRadius: 18, textShadowOffset: { width: 0, height: 0 } } : undefined}
              numberOfLines={1}
              adjustsFontSizeToFit>
              {RULING_STAMP[ruling]}
            </Text>
            <Text className="text-center text-base font-semibold text-foreground">{blameLine(c, ruling, pct)}</Text>
            {flipped ? <SerifText className="text-center text-2xl text-violet">{flipped}</SerifText> : null}
            {c.verdict ? (
              <View className="self-stretch">
                <Card tone="gold">
                  <Text className="text-xs font-bold uppercase tracking-widest text-gold">{ruling === 'no_one' ? 'The judge’s peace order' : 'The judge’s sentence'}</Text>
                  <Text className="text-base font-semibold leading-6 text-foreground" numberOfLines={6} adjustsFontSizeToFit>
                    {c.verdict.sentence}
                  </Text>
                </Card>
              </View>
            ) : null}
          </View>
        ) : (
          <View className="items-center gap-3">
            <Text className="text-center text-lg leading-7 text-foreground" numberOfLines={4}>
              {teaser(c.story)}
            </Text>
            <SerifText className="text-5xl text-gold">YOU’RE ON THE JURY</SerifText>
            {c.closesAt ? <Text className="text-base font-bold text-foreground">{duration(c.closesAt, now)} left to vote</Text> : null}
          </View>
        )}

        <CardFooter />
      </View>
    </View>
  );
}
