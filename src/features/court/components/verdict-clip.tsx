import { Ionicons } from '@expo/vector-icons';
import { Button, useThemeColor } from 'heroui-native';
import { useEffect, useRef, useState } from 'react';
import { Modal, useWindowDimensions, View } from 'react-native';
import Animated, { useAnimatedStyle, useReducedMotion, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import { Presets } from 'react-native-pulsar';

import { Pressable, pressHaptic } from '@/components/pressable';
import { Text } from '@/components/text';
import { ClipFrame } from '@/features/court/components/clip-frame';
import { useCourtSound } from '@/features/court/hooks/use-court-sound';
import { useCourtStore } from '@/features/court/store/court-store';
import type { ClipBeat } from '@/features/court/types/clip';
import type { CourtCase, Ruling } from '@/features/court/types/court';
import { CLIP_FINAL, clipShots, sentenceLines } from '@/features/court/utils/clip';
import { CARD_HEIGHT, CARD_WIDTH } from '@/features/style/components/look-frame';
import { timing } from '@/lib/motion';

interface VerdictClipProps {
  courtCase: CourtCase;
  ruling: Ruling;
  visible: boolean;
  onClose: () => void;
}

/** The verdict clip, played full screen when a verdict opens. Skip any time; Reduce Motion shows the last frame. */
export function VerdictClip({ courtCase: c, ruling, visible, onClose }: VerdictClipProps) {
  const reduced = useReducedMotion();
  const lines = sentenceLines(c.verdict?.sentence ?? '');
  const stamped = c.closed && c.stamp !== null;
  const final = CLIP_FINAL(lines.length, stamped);
  const [beat, setBeat] = useState<ClipBeat>(() => (reduced ? final : clipShots(lines.length, stamped)[0].beat));
  const [run, setRun] = useState(0);
  const [done, setDone] = useState(false);
  const jolt = useSharedValue(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const sound = useCourtSound();
  const setSoundOn = useCourtStore((s) => s.setSoundOn);
  const foreground = useThemeColor('foreground');
  const { width, height } = useWindowDimensions();
  const fit = Math.min((width - 32) / CARD_WIDTH, (height * 0.72) / CARD_HEIGHT);

  useEffect(() => {
    if (!visible) return;
    if (reduced) {
      setBeat(final);
      setDone(true);
      Presets.System.notificationSuccess();
      return;
    }
    setDone(false);
    // The live player tweens the slams itself, so the exported shake stills are skipped here.
    const shots = clipShots(lines.length, stamped).filter((s) => s.beat.shake === 0 || s.beat.stamp === 'big');
    timers.current = [];
    let at = 0;
    let slammed = false;
    let stampedYet = false;
    shots.forEach((shot) => {
      timers.current.push(
        setTimeout(() => {
          setBeat({ ...shot.beat, shake: 0 });
          if (shot.beat.gavel === 'down' && !slammed) {
            slammed = true;
            Presets.System.impactHeavy();
            sound.gavel();
            jolt.set(withSequence(withTiming(1, timing.exit), withTiming(-0.6, timing.exit), withTiming(0, timing.enter)));
          }
          if (shot.beat.stamp !== 'none' && !stampedYet) {
            stampedYet = true;
            Presets.System.impactHeavy();
            sound.stamp();
            jolt.set(withSequence(withTiming(0.6, timing.exit), withTiming(0, timing.enter)));
          }
        }, at * 1000),
      );
      at += shot.beat.stamp === 'big' ? shot.seconds + 0.14 : shot.seconds;
    });
    timers.current.push(setTimeout(() => setDone(true), at * 1000));
    const mine = timers.current;
    return () => mine.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, run, reduced]);

  const shake = useAnimatedStyle(() => ({ transform: [{ translateX: jolt.get() * 10 }, { translateY: jolt.get() * 4 }] }));

  const skip = () => {
    timers.current.forEach(clearTimeout);
    setBeat(final);
    setDone(true);
  };

  return (
    <Modal visible={visible} animationType="fade" presentationStyle="fullScreen" onRequestClose={onClose} statusBarTranslucent>
      <View className="flex-1 bg-background px-4 pt-safe-offset-2 pb-safe-offset-4 gap-4" testID="verdict-clip">
        <View className="flex-row items-center justify-between">
          <Pressable
            testID="clip-sound"
            accessibilityRole="switch"
            accessibilityState={{ checked: sound.soundOn }}
            accessibilityLabel={sound.soundOn ? 'Sound on' : 'Sound off'}
            onPress={() => setSoundOn(!sound.soundOn)}
            className="h-11 w-11 items-center justify-center">
            <Ionicons name={sound.soundOn ? 'volume-high' : 'volume-mute'} size={22} color={foreground} />
          </Pressable>
          <Button
            testID={done ? 'clip-done' : 'clip-skip'}
            variant={done ? 'primary' : 'secondary'}
            size="sm"
            onPress={() => {
              pressHaptic();
              if (done) onClose();
              else skip();
            }}>
            <Button.Label>{done ? 'See the verdict' : 'Skip'}</Button.Label>
          </Button>
        </View>

        <View className="flex-1 items-center justify-center">
          <View style={{ width: CARD_WIDTH * fit, height: CARD_HEIGHT * fit }}>
            <Animated.View
              style={[{ width: CARD_WIDTH, height: CARD_HEIGHT, transform: [{ scale: fit }], transformOrigin: 'top left' }, shake]}
              accessible
              accessibilityLabel={`Verdict clip. ${c.title}`}>
              <ClipFrame key={run} courtCase={c} ruling={ruling} lines={lines} beat={beat} live={!reduced} />
            </Animated.View>
          </View>
        </View>

        {done && !reduced ? (
          <Pressable testID="clip-replay" accessibilityRole="button" accessibilityLabel="Play the clip again" onPress={() => {
              setBeat(clipShots(lines.length, stamped)[0].beat);
              setRun((n) => n + 1);
            }} className="items-center py-2">
            <Text className="text-sm font-semibold text-muted">Play it again</Text>
          </Pressable>
        ) : null}
      </View>
    </Modal>
  );
}
