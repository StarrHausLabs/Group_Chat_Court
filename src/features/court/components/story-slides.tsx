import type { ReactNode, Ref } from 'react';
import { View } from 'react-native';

import { Text } from '@/components/text';
import { Court } from '@/constants/theme';
import { InitialDisc } from '@/features/court/components/initial-disc';
import { MonoText } from '@/features/court/components/mono-text';
import { SerifText } from '@/features/court/components/serif-text';
import type { CourtCase } from '@/features/court/types/court';
import { CARD_FOOTER } from '@/features/court/utils/links';
import { RULING_STAMP, blameLine, share, teaser } from '@/features/court/utils/verdicts';

const WIDTH = 360;
const HEIGHT = 640;

export interface SlideRefs {
  accusation: Ref<View>;
  twist: Ref<View>;
  ask: Ref<View>;
}

interface StorySlidesProps {
  courtCase: CourtCase;
  refs: SlideRefs;
}

/**
 * The three 9:16 frames of the case video, drawn off screen: the accusation, the twist, then
 * "Who's guilty?". Nicknames only, never evidence, and no vote counts while the case is open.
 */
export function StorySlides({ courtCase: c, refs }: StorySlidesProps) {
  const ruling = c.ruling;
  const pct = ruling && ruling !== 'hung' && c.counts && c.total ? share(c.counts, c.total, ruling) : null;

  return (
    <View className="absolute" style={{ left: -WIDTH * 8, top: 0 }} pointerEvents="none" accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
      <Slide slideRef={refs.accusation} label="THE ACCUSATION" testID="slide-accusation">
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

      <Slide slideRef={refs.twist} label="THE TWIST" testID="slide-twist">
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

      <Slide slideRef={refs.ask} label={ruling ? 'THE JURY’S VERDICT' : 'YOU’RE ON THE JURY'} testID="slide-ask">
        {ruling ? (
          <View className="items-center gap-4">
            <Text
              className="text-center font-display text-6xl text-gold"
              style={{ textShadowColor: Court.gold, textShadowRadius: 18, textShadowOffset: { width: 0, height: 0 } }}
              numberOfLines={1}
              adjustsFontSizeToFit>
              {RULING_STAMP[ruling]}
            </Text>
            <Text className="text-center text-lg font-semibold text-foreground">{blameLine(c, ruling, pct)}</Text>
          </View>
        ) : (
          <View className="items-center gap-4">
            <Text
              className="text-center font-display text-7xl text-gold"
              style={{ textShadowColor: Court.gold, textShadowRadius: 18, textShadowOffset: { width: 0, height: 0 } }}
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
  slideRef: Ref<View>;
  label: string;
  testID: string;
  children: ReactNode;
}

function Slide({ slideRef, label, testID, children }: SlideProps) {
  return (
    <View ref={slideRef} collapsable={false} testID={testID} className="justify-between bg-background p-8" style={{ width: WIDTH, height: HEIGHT }}>
      <View className="items-center gap-2">
        <SerifText className="text-2xl text-gold">MOUNTAIN V. MOLEHILL</SerifText>
        <MonoText className="text-sm tracking-widest text-muted">{label}</MonoText>
      </View>
      <View className="gap-6">{children}</View>
      <CardFooter />
    </View>
  );
}

/** On every card: the app's name and where to find it, since links in a story can't be tapped. */
export function CardFooter() {
  return (
    <View className="items-center gap-1 border-t border-border pt-3">
      <SerifText className="text-lg text-gold">MOUNTAIN V. MOLEHILL</SerifText>
      <Text className="text-xs font-semibold text-muted">{CARD_FOOTER} · Just for fun</Text>
    </View>
  );
}
