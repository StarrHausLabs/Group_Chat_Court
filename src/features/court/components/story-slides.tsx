import type { ReactNode, Ref } from 'react';
import { View } from 'react-native';

import { Text } from '@/components/text';
import { InitialDisc } from '@/features/court/components/initial-disc';
import { MonoText } from '@/features/court/components/mono-text';
import { SerifText } from '@/features/court/components/serif-text';
import type { CourtCase } from '@/features/court/types/court';
import { RULING_STAMP, blameLine, share, stampSplit, teaser } from '@/features/court/utils/verdicts';
import { Stamp } from '@/features/court/components/stamp';
import { CARD_WIDTH, LookFrame } from '@/features/style/components/look-frame';
import { useCourtColors } from '@/features/style/hooks/use-court-colors';
import type { CardLook } from '@/features/style/types/style';


export interface SlideRefs {
  accusation: Ref<View>;
  twist: Ref<View>;
  ask: Ref<View>;
}

interface StorySlidesProps {
  courtCase: CourtCase;
  refs: SlideRefs;
  look: CardLook;
}

/**
 * The three 9:16 frames of the case video, drawn off screen: the accusation, the twist, then
 * "Who's guilty?". Nicknames only, never evidence, and no vote counts while the case is open.
 */
export function StorySlides({ courtCase: c, refs, look }: StorySlidesProps) {
  const colors = useCourtColors();
  const glow = colors.light ? undefined : { textShadowColor: colors.gold, textShadowRadius: 18, textShadowOffset: { width: 0, height: 0 } };
  const ruling = c.ruling;
  const pct = ruling && ruling !== 'hung' && c.counts && c.total ? share(c.counts, c.total, ruling) : null;

  return (
    <View className="absolute" style={{ left: -CARD_WIDTH * 8, top: 0 }} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Slide look={look} slideRef={refs.accusation} label="THE ACCUSATION" testID="slide-accusation">
        <SerifText className="text-center text-4xl leading-10 text-foreground" numberOfLines={4} adjustsFontSizeToFit>
          {c.title}
        </SerifText>
        <View className="items-center gap-3">
          <InitialDisc name={c.sideA} tone="gold" size="lg" />
          <Text className="text-base font-bold text-gold">{c.sideA} says</Text>
          <Text className="text-center text-lg leading-7 text-foreground" numberOfLines={6}>
            {teaser(c.story)}
          </Text>
        </View>
      </Slide>

      <Slide look={look} slideRef={refs.twist} label="THE TWIST" testID="slide-twist">
        {c.defense ? (
          <View className="items-center gap-3">
            <InitialDisc name={c.sideB} tone="violet" size="lg" />
            <SerifText className="text-center text-3xl text-violet">But {c.sideB} says…</SerifText>
            <Text className="text-center text-lg leading-7 text-foreground" numberOfLines={7}>
              {teaser(c.defense)}
            </Text>
          </View>
        ) : (
          <View className="items-center gap-3">
            <InitialDisc name={c.sideB} tone="violet" size="lg" />
            <SerifText className="text-center text-3xl text-violet">{c.sideB} hasn’t said a word</SerifText>
            <Text className="text-center text-lg leading-7 text-foreground">Suspicious? Or just busy? The jury decides.</Text>
          </View>
        )}
      </Slide>

      <Slide look={look} slideRef={refs.ask} label={ruling ? 'THE JURY’S VERDICT' : 'YOU’RE ON THE JURY'} testID="slide-ask">
        {ruling ? (
          <View className="items-center gap-4">
            <Text
              className="text-center font-display text-6xl text-gold"
              style={glow}
              numberOfLines={1}
              adjustsFontSizeToFit>
              {RULING_STAMP[ruling]}
            </Text>
            <Text className="text-center text-lg font-semibold text-foreground">{blameLine(c, ruling, pct)}</Text>
            {c.stamp && c.closed ? (
              <View className="items-center gap-1">
                <Stamp scale={c.stamp.scale} size="md" />
                <Text className="text-center text-base font-semibold text-muted">{stampSplit(c.stamp)}</Text>
              </View>
            ) : null}
          </View>
        ) : (
          <View className="items-center gap-4">
            <Text
              className="text-center font-display text-7xl text-gold"
              style={glow}
              numberOfLines={2}
              adjustsFontSizeToFit>
              WHO’S GUILTY?
            </Text>
            <Text className="text-center text-xl font-bold text-foreground" numberOfLines={2}>
              {c.sideA} or {c.sideB}?
            </Text>
          </View>
        )}
      </Slide>
    </View>
  );
}

interface SlideProps {
  look: CardLook;
  slideRef: Ref<View>;
  label: string;
  testID: string;
  children: ReactNode;
}

function Slide({ look, slideRef, label, testID, children }: SlideProps) {
  return (
    <LookFrame look={look} frameRef={slideRef} testID={testID} label={label}>
      {children}
    </LookFrame>
  );
}
