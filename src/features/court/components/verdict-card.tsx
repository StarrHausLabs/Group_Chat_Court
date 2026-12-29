import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withTiming } from 'react-native-reanimated';
import { Presets } from 'react-native-pulsar';

import { Card } from '@/components/card';
import { Text } from '@/components/text';
import { useCourtColors } from '@/features/style/hooks/use-court-colors';
import { Gavel, SoundBlock } from '@/features/court/components/gavel';
import { InitialDisc } from '@/features/court/components/initial-disc';
import { SerifText } from '@/features/court/components/serif-text';
import type { CourtCase, Ruling } from '@/features/court/types/court';
import { AI_NOTE, DISCLAIMER, RULING_STAMP, blameLine, judgeName, sentenceLabel, share } from '@/features/court/utils/verdicts';
import { cn } from '@/lib/cn';
import { durations, timing } from '@/lib/motion';

interface VerdictCardProps {
  courtCase: CourtCase;
  ruling: Ruling;
  animate: boolean;
}

const RAISED = 38;

/** The jury's verdict (gavel strike, then the word and the vote split), then the judge's sentence. Still and instant with Reduce Motion. */
export function VerdictCard({ courtCase: c, ruling, animate }: VerdictCardProps) {
  const Court = useCourtColors();
  const reduced = useReducedMotion();
  const play = animate && !reduced;
  const swing = useSharedValue(play ? RAISED : 0);
  const word = useSharedValue(play ? 0 : 1);
  const sentence = useSharedValue(play ? 0 : 1);

  useEffect(() => {
    if (!animate) return;
    if (!play) {
      Presets.System.notificationSuccess();
      return;
    }
    swing.set(withDelay(durations.base, withTiming(0, timing.exit)));
    word.set(withDelay(durations.base + durations.fast, withTiming(1, timing.enter)));
    sentence.set(withDelay(durations.base + durations.fast + durations.gentle, withTiming(1, timing.enter)));
    const strike = setTimeout(() => Presets.System.impactHeavy(), durations.base + durations.fast);
    const land = setTimeout(() => Presets.System.notificationSuccess(), durations.base + durations.fast * 2 + durations.base);
    return () => {
      clearTimeout(strike);
      clearTimeout(land);
    };
  }, [animate, play, swing, word, sentence]);

  const gavelStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${swing.get()}deg` }] }));
  const wordStyle = useAnimatedStyle(() => ({ opacity: word.get(), transform: [{ scale: 1.25 - word.get() * 0.25 }] }));
  const sentenceStyle = useAnimatedStyle(() => ({ opacity: sentence.get(), transform: [{ translateY: (1 - sentence.get()) * 12 }] }));

  const verdict = c.verdict;
  const pct = ruling !== 'hung' && c.counts && c.total ? share(c.counts, c.total, ruling) : null;
  const guilty = ruling === 'side_a' || ruling === 'side_b' || ruling === 'both';
  const blamed = ruling === 'side_a' ? c.sideA : ruling === 'side_b' ? c.sideB : null;

  return (
    <View className="gap-5" testID="verdict-card">
      <View className="items-center">
        <Animated.View style={[{ transformOrigin: '92% 40%' }, gavelStyle]}>
          <Gavel />
        </Animated.View>
        <View className="flex-row">
          <SoundBlock />
        </View>
      </View>

      <Animated.View style={wordStyle} className="items-center gap-3">
        <Text className="text-xs font-semibold uppercase tracking-widest text-muted">{ruling === 'hung' ? 'The jury couldn’t agree' : 'The jury has spoken'}</Text>
        {blamed ? <InitialDisc name={blamed} tone={ruling === 'side_a' ? 'gold' : 'violet'} size="lg" /> : null}
        <Text
          className={cn('text-center font-display', guilty ? 'text-7xl text-gold' : 'text-5xl text-foreground')}
          style={guilty ? { textShadowColor: Court.gold, textShadowRadius: 18, textShadowOffset: { width: 0, height: 0 } } : undefined}
          adjustsFontSizeToFit
          numberOfLines={1}>
          {RULING_STAMP[ruling]}
        </Text>
        <Text className="text-center text-base font-semibold text-foreground">{blameLine(c, ruling, pct)}</Text>
        {c.total ? (
          <Text className="text-center text-sm text-muted">
            {c.total === 1 ? '1 juror voted' : `${c.total} jurors voted`}
          </Text>
        ) : null}
      </Animated.View>

      {verdict ? (
        <Animated.View style={sentenceStyle}>
          <Card tone="gold">
            {verdict.firstSentence ? (
              <View className="gap-1">
                <Text className="text-xs font-semibold uppercase tracking-widest text-muted">
                  First sentence · {verdict.review === 'too_soft' ? 'too soft' : 'too harsh'}
                </Text>
                <Text className="text-base leading-6 text-muted line-through">{verdict.firstSentence}</Text>
              </View>
            ) : null}
            <Text className="text-xs font-bold uppercase tracking-widest text-gold">
              {sentenceLabel(ruling, verdict.final)} · {judgeName(c.judge)}
            </Text>
            <Text className="text-lg font-semibold leading-7 text-foreground" testID="sentence">
              {verdict.sentence}
            </Text>
          </Card>
        </Animated.View>
      ) : ruling === 'hung' ? null : (
        <Card>
          <Text className="text-xs font-bold uppercase tracking-widest text-gold">{sentenceLabel(ruling, false)}</Text>
          <Text testID="sentence-pending" className="text-base text-foreground">
            The judge is still writing the sentence.
          </Text>
        </Card>
      )}
      {ruling === 'hung' ? null : <Text className="text-center text-xs text-muted">{AI_NOTE}</Text>}
      <Text className="text-center text-xs text-muted">{DISCLAIMER}</Text>
    </View>
  );
}
