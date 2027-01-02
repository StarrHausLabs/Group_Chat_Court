import type { Ref } from 'react';
import { View } from 'react-native';

import { Card } from '@/components/card';
import { Text } from '@/components/text';
import { InitialDisc } from '@/features/court/components/initial-disc';
import { SerifText } from '@/features/court/components/serif-text';
import type { CourtCase } from '@/features/court/types/court';
import { duration } from '@/features/court/utils/deadline';
import { RULING_STAMP, blameLine, share, stampSplit, teaser } from '@/features/court/utils/verdicts';
import { Stamp } from '@/features/court/components/stamp';
import { CARD_HEIGHT, CARD_WIDTH, LookFrame } from '@/features/style/components/look-frame';
import { useCourtColors } from '@/features/style/hooks/use-court-colors';
import type { CardLook } from '@/features/style/types/style';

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
  look: CardLook;
  ref: Ref<View>;
}

/** The picture people share, drawn off screen. Nicknames only: no votes so far, and no evidence. */
export function ShareCard({ courtCase, now, look, ref }: ShareCardProps) {
  return (
    <View className="absolute" style={{ left: -CARD_WIDTH * 4, top: 0 }} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <ShareCardFace courtCase={courtCase} now={now} look={look} frameRef={ref} testID="share-card" />
    </View>
  );
}

/** Loud looks get louder headlines. */
const TITLE = {
  classic: 'text-center text-3xl leading-8 text-foreground',
  tabloid: 'text-center font-black text-2xl uppercase leading-8 text-foreground',
  news: 'text-center font-black text-3xl leading-9 text-foreground',
  movie: 'text-center text-3xl leading-8 text-foreground',
  comic: 'text-center font-black text-3xl leading-9 text-foreground',
  receipt: 'text-center font-black text-2xl uppercase leading-8 text-foreground',
  arcade: 'text-center font-black text-2xl uppercase leading-8 text-foreground',
  casefile: 'text-center text-3xl leading-8 text-foreground',
} as const;

interface ShareCardFaceProps {
  courtCase: CourtCase;
  now: number;
  look: CardLook;
  frameRef?: Ref<View>;
  testID?: string;
}

/** The card itself, also shown shrunk as a live preview in the shop and the share panel. */
export function ShareCardFace({ courtCase: c, now, look, frameRef, testID }: ShareCardFaceProps) {
  const colors = useCourtColors();
  const ruling = c.ruling;
  const guilty = ruling === 'side_a' || ruling === 'side_b' || ruling === 'both';
  const blamed = ruling === 'side_a' ? c.sideA : ruling === 'side_b' ? c.sideB : null;
  const pct = ruling && ruling !== 'hung' && c.counts && c.total ? share(c.counts, c.total, ruling) : null;
  const flipped = flipLine(c);
  const glow = guilty && !colors.light ? { textShadowColor: colors.gold, textShadowRadius: 18, textShadowOffset: { width: 0, height: 0 } } : undefined;
  const Title = look === 'classic' || look === 'movie' || look === 'casefile' ? SerifText : Text;

  return (
    <LookFrame look={look} frameRef={frameRef} testID={testID}>
      <View className="items-center gap-3">
        <Title className={TITLE[look]} numberOfLines={3} adjustsFontSizeToFit>
          {c.title}
        </Title>
        <Text className="text-sm font-semibold text-muted" numberOfLines={1}>
          {c.sideA} vs. {c.sideB}
        </Text>
      </View>

      {ruling ? (
        <View className="items-center gap-4">
          {blamed ? <InitialDisc name={blamed} tone={ruling === 'side_a' ? 'gold' : 'violet'} size="lg" /> : null}
          <Text
            className={guilty ? (look === 'classic' ? 'text-center font-display text-6xl text-gold' : 'text-center font-display text-5xl text-gold') : 'text-center font-display text-5xl text-foreground'}
            style={glow}
            numberOfLines={1}
            adjustsFontSizeToFit>
            {RULING_STAMP[ruling]}
          </Text>
          <Text className="text-center text-base font-semibold text-foreground">{blameLine(c, ruling, pct)}</Text>
          {flipped ? <SerifText className="text-center text-2xl text-violet">{flipped}</SerifText> : null}
          {c.stamp && c.closed ? (
            <View className="items-center gap-1">
              <Stamp scale={c.stamp.scale} size="sm" />
              <Text className="text-center text-sm font-semibold text-muted">{stampSplit(c.stamp)}</Text>
            </View>
          ) : null}
          {c.verdict ? (
            <View className="self-stretch">
              <Card tone="gold">
                <Text className="text-xs font-bold uppercase tracking-widest text-gold">{ruling === 'no_one' ? 'The judge’s peace order' : 'The judge’s sentence'}</Text>
                <Text className="text-base font-semibold leading-6 text-foreground" numberOfLines={look === 'classic' ? 5 : 3} adjustsFontSizeToFit>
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
          <SerifText className="text-center text-5xl text-gold">YOU’RE ON THE JURY</SerifText>
          {c.closesAt ? <Text className="text-base font-bold text-foreground">{duration(c.closesAt, now)} left to vote</Text> : null}
        </View>
      )}
    </LookFrame>
  );
}

export const SHARE_CARD_SIZE = { width: CARD_WIDTH, height: CARD_HEIGHT };
