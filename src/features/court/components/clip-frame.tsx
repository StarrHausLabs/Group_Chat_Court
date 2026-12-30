import { useEffect, type Ref } from 'react';
import { View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { ScopedTheme } from 'uniwind';

import { Text } from '@/components/text';
import { Court } from '@/constants/theme';
import { ClipGavel } from '@/features/court/components/clip-gavel';
import { MonoText } from '@/features/court/components/mono-text';
import { SerifText } from '@/features/court/components/serif-text';
import { Stamp } from '@/features/court/components/stamp';
import type { ClipBeat, StampPose } from '@/features/court/types/clip';
import type { CourtCase, Ruling, Scale } from '@/features/court/types/court';
import { CARD_FOOTER } from '@/features/court/utils/links';
import { juryMood } from '@/features/court/utils/jury-mood';
import { clipHeadline, judgeName, sentenceLabel } from '@/features/court/utils/verdicts';
import { CARD_HEIGHT, CARD_WIDTH } from '@/features/style/components/look-frame';
import { fadeIn, timing } from '@/lib/motion';

interface ClipFrameProps {
  courtCase: CourtCase;
  ruling: Ruling;
  lines: string[];
  beat: ClipBeat;
  /** Live playback animates each change. Export frames are drawn still. */
  live?: boolean;
  frameRef?: Ref<View>;
  testID?: string;
}

/** One 9:16 frame of the verdict clip, gold and violet on the courtroom dark. Nicknames only. */
export function ClipFrame({ courtCase: c, ruling, lines, beat, live, frameRef, testID }: ClipFrameProps) {
  const head = clipHeadline(ruling, c);
  const enter = live ? fadeIn : undefined;
  const stamp = c.closed ? c.stamp?.scale ?? null : null;

  return (
    <ScopedTheme theme="dark">
      <View
        ref={frameRef}
        collapsable={false}
        testID={testID}
        className="overflow-hidden"
        style={{ width: CARD_WIDTH, height: CARD_HEIGHT, backgroundColor: Court.bg }}>
        <View className="flex-1 justify-between px-7 pb-7 pt-9" style={{ transform: [{ translateX: beat.shake }] }}>
          <View className="items-center gap-1">
            <SerifText className="text-xl text-gold">MOUNTAIN V. MOLEHILL</SerifText>
            <MonoText className="text-xs tracking-widest text-violet">{juryMood(c.counts, ruling).title.toUpperCase()}</MonoText>
          </View>

          <View className="items-center">
            <ClipGavel pose={beat.gavel} live={live} />
          </View>

          <View className="min-h-24 items-center justify-center gap-1">
            {beat.headline ? (
              <Animated.View entering={enter} className="items-center gap-1">
                <Text className="text-center text-xl font-bold leading-7 text-foreground" numberOfLines={2}>
                  {head.lead}
                </Text>
                <Text
                  className="text-center font-display text-6xl text-gold"
                  style={{ textShadowColor: Court.violet, textShadowRadius: 16, textShadowOffset: { width: 0, height: 0 } }}
                  numberOfLines={1}
                  adjustsFontSizeToFit>
                  {head.word}
                </Text>
              </Animated.View>
            ) : null}
          </View>

          <View className="min-h-32 gap-2">
            {beat.lines > 0 ? (
              <Animated.View entering={enter}>
                <MonoText className="text-center text-xs tracking-widest text-violet" numberOfLines={1}>
                  {sentenceLabel(ruling).toUpperCase()} · {judgeName(c.judge).toUpperCase()}
                </MonoText>
              </Animated.View>
            ) : null}
            {lines.slice(0, beat.lines).map((line, i) => (
              <Animated.View key={i} entering={enter}>
                <Text className="text-center text-lg font-semibold leading-6 text-foreground" numberOfLines={3}>
                  {line}
                </Text>
              </Animated.View>
            ))}
          </View>

          <View className="h-28 items-center justify-center">
            {stamp && beat.stamp !== 'none' ? <ClipStamp scale={stamp} pose={beat.stamp} live={live} /> : null}
          </View>

          <View className="min-h-12 items-center justify-end gap-1">
            {beat.outro ? (
              <Animated.View entering={enter} className="items-center gap-1">
                <SerifText className="text-2xl text-gold">MOUNTAIN V. MOLEHILL</SerifText>
                <Text className="text-xs font-semibold text-muted">{CARD_FOOTER} · Just for fun</Text>
              </Animated.View>
            ) : null}
          </View>
        </View>
      </View>
    </ScopedTheme>
  );
}

function ClipStamp({ scale, pose, live }: { scale: Scale; pose: StampPose; live?: boolean }) {
  const big = pose === 'big';
  const size = useSharedValue(live ? 1.9 : big ? 1.6 : 1);
  const shown = useSharedValue(live ? 0 : big ? 0.6 : 1);

  useEffect(() => {
    if (!live) return;
    size.set(withTiming(1, timing.exit));
    shown.set(withTiming(1, timing.exit));
  }, [live, size, shown]);

  const style = useAnimatedStyle(() => ({ opacity: shown.get(), transform: [{ scale: size.get() }, { rotate: '-6deg' }] }));

  return (
    <Animated.View style={style}>
      <Stamp scale={scale} size="md" />
    </Animated.View>
  );
}
