import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';

import { Card } from '@/components/card';
import { Text } from '@/components/text';
import { useCourtColors } from '@/features/style/hooks/use-court-colors';
import { Gavel, SoundBlock } from '@/features/court/components/gavel';
import { InitialDisc } from '@/features/court/components/initial-disc';
import { Stamp } from '@/features/court/components/stamp';
import { useCourtSound } from '@/features/court/hooks/use-court-sound';
import { SerifText } from '@/features/court/components/serif-text';
import type { CourtCase, Ruling } from '@/features/court/types/court';
import { AI_NOTE, DISCLAIMER, RULING_STAMP, blameLine, judgeName, sentenceLabel, share, stampSplit } from '@/features/court/utils/verdicts';
import { juryMood } from '@/features/court/utils/jury-mood';
import { cn } from '@/lib/cn';
import { durations, timing } from '@/lib/motion';
import { buzz } from '@/lib/haptics';

interface VerdictCardProps {
  courtCase: CourtCase;
  ruling: Ruling;
  animate: boolean;
}

const RAISED = 38;
const STAMP_AT = durations.base + durations.fast + durations.gentle + durations.draw;

/**
 * The jury's verdict (gavel strike, then the word and the vote split), then the judge's sentence,
 * then the mountain-or-molehill stamp slams down. Still and instant with Reduce Motion.
 */
export function VerdictCard({ courtCase: c, ruling, animate }: VerdictCardProps) {
  const Court = useCourtColors();
  const reduced = useReducedMotion();
  const play = animate && !reduced;
  const swing = useSharedValue(play ? RAISED : 0);
  const word = useSharedValue(play ? 0 : 1);
  const sentence = useSharedValue(play ? 0 : 1);
  const stamp = useSharedValue(play ? 0 : 1);
  const jolt = useSharedValue(0);
  const sound = useCourtSound();
  const stamped = c.stamp !== null && c.closed;

  useEffect(() => {
    if (!animate) return;
    if (!play) {
      buzz.success();
      return;
    }
    swing.set(withDelay(durations.base, withTiming(0, timing.exit)));
    word.set(withDelay(durations.base + durations.fast, withTiming(1, timing.enter)));
    sentence.set(withDelay(durations.base + durations.fast + durations.gentle, withTiming(1, timing.enter)));
    const strike = setTimeout(() => buzz.gavel(), durations.base + durations.fast);
    const land = setTimeout(() => buzz.success(), durations.base + durations.fast * 2 + durations.base);
    const knock = setTimeout(() => sound.gavel(), durations.base + durations.fast);
    stamp.set(withDelay(STAMP_AT, withTiming(1, timing.exit)));
    jolt.set(withDelay(STAMP_AT + durations.fast, withSequence(withTiming(1, timing.exit), withTiming(0, timing.enter))));
    const thud = setTimeout(() => {
      if (!stamped) return;
      buzz.heavy();
      sound.stamp();
    }, STAMP_AT + durations.fast);
    return () => {
      clearTimeout(strike);
      clearTimeout(land);
      clearTimeout(knock);
      clearTimeout(thud);
    };
    // The sound players are stable for the life of the card.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [animate, play, swing, word, sentence, stamp, jolt, stamped]);

  const gavelStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${swing.get()}deg` }] }));
  const wordStyle = useAnimatedStyle(() => ({ opacity: word.get(), transform: [{ scale: 1.25 - word.get() * 0.25 }] }));
  const sentenceStyle = useAnimatedStyle(() => ({ opacity: sentence.get(), transform: [{ translateY: (1 - sentence.get()) * 12 }] }));
  const stampStyle = useAnimatedStyle(() => ({ opacity: stamp.get(), transform: [{ scale: 1.9 - stamp.get() * 0.9 }, { rotate: `${(1 - stamp.get()) * -8}deg` }] }));
  const joltStyle = useAnimatedStyle(() => ({ transform: [{ translateY: jolt.get() * 6 }, { translateX: jolt.get() * -3 }] }));

  const verdict = c.verdict;
  const mood = juryMood(c.counts, ruling);
  const pct = ruling !== 'hung' && c.counts && c.total ? share(c.counts, c.total, ruling) : null;
  const guilty = ruling === 'side_a' || ruling === 'side_b' || ruling === 'both';
  const blamed = ruling === 'side_a' ? c.sideA : ruling === 'side_b' ? c.sideB : null;

  return (
    <Animated.View className="gap-5" testID="verdict-card" style={joltStyle}>
      <View className="items-center">
        <Animated.View style={[{ transformOrigin: '92% 40%' }, gavelStyle]}>
          <Gavel />
        </Animated.View>
        <View className="flex-row">
          <SoundBlock />
        </View>
      </View>

      <Animated.View style={wordStyle} className="items-center gap-3">
        <View className="rounded-full border border-accent px-4 py-1">
          <Text testID="jury-mood" className="text-sm font-bold uppercase tracking-widest text-gold">
            {mood.title}
          </Text>
        </View>
        {blamed ? <InitialDisc name={blamed} tone={ruling === 'side_a' ? 'gold' : 'violet'} size="lg" /> : null}
        <Text
          className={cn('text-center font-display', guilty ? 'text-7xl text-gold' : 'text-5xl text-foreground')}
          style={guilty && !Court.light ? { textShadowColor: Court.gold, textShadowRadius: 18, textShadowOffset: { width: 0, height: 0 } } : undefined}
          adjustsFontSizeToFit
          numberOfLines={1}>
          {RULING_STAMP[ruling]}
        </Text>
        <Text className="text-center text-base font-semibold text-foreground">{blameLine(c, ruling, pct)}</Text>
        <Text className="text-center text-base text-foreground">{mood.line}</Text>
        {c.total ? (
          <Text className="text-center text-sm text-muted">
            {c.total === 1 ? '1 juror voted' : `${c.total} jurors voted`}
          </Text>
        ) : null}
      </Animated.View>

      {verdict ? (
        <Animated.View style={sentenceStyle}>
          <Card tone="gold">
            <Text className="text-xs font-bold uppercase tracking-widest text-gold">
              {sentenceLabel(ruling)} · {judgeName(c.judge)}
            </Text>
            <Text className="text-lg font-semibold leading-7 text-foreground" testID="sentence">
              {verdict.sentence}
            </Text>
          </Card>
        </Animated.View>
      ) : ruling === 'hung' ? null : (
        <Card>
          <Text className="text-xs font-bold uppercase tracking-widest text-gold">{sentenceLabel(ruling)}</Text>
          <Text testID="sentence-pending" className="text-base text-foreground">
            The judge is still writing the sentence.
          </Text>
        </Card>
      )}
      {stamped && c.stamp ? (
        <Animated.View style={stampStyle} className="items-center gap-2" testID={`stamp-${c.stamp.scale}`}>
          <Stamp scale={c.stamp.scale} size="lg" />
          <Text testID="stamp-split" className="text-center text-base font-semibold text-foreground">
            {stampSplit(c.stamp)}
          </Text>
        </Animated.View>
      ) : null}
      {ruling === 'hung' ? null : <Text className="text-center text-xs text-muted">{AI_NOTE}</Text>}
      <Text className="text-center text-xs text-muted">{DISCLAIMER}</Text>
    </Animated.View>
  );
}
