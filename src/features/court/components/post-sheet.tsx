import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { Button } from 'heroui-native';
import { Modal, ScrollView, View } from 'react-native';

import { Pressable, pressHaptic } from '@/components/pressable';
import { Text } from '@/components/text';
import { SerifText } from '@/features/court/components/serif-text';
import type { useShareCase } from '@/features/court/hooks/use-share-case';
import { socialApp } from '@/features/court/utils/social-apps';
import { useCourtColors } from '@/features/style/hooks/use-court-colors';

const PREVIEW = { width: 171, height: 304 };

/** What's about to be posted, and the few taps left to post it. Nothing is saved or sent until the button is pressed. */
export function PostSheet({ sharing: s }: { sharing: ReturnType<typeof useShareCase> }) {
  const Court = useCourtColors();
  const post = s.post;
  if (!post) return null;
  const app = socialApp(post.app);
  const thing = post.isVideo ? 'video' : 'card';
  const steps = [`We save the ${thing} to your Photos.`, 'We copy your caption, ready to paste.', `${app.label} opens. ${app.step}`];

  return (
    <Modal visible transparent animationType="slide" statusBarTranslucent navigationBarTranslucent onRequestClose={s.closePost}>
      <View className="flex-1 justify-end">
        <Pressable testID="post-backdrop" accessibilityLabel="Close" onPress={s.closePost} className="absolute inset-0 bg-black/60" />
        <View testID="post-sheet" className="max-h-11/12 rounded-t-3xl bg-surface pt-6 pb-safe-offset-4">
          <ScrollView className="shrink" contentContainerClassName="gap-5 px-5">
            <SerifText className="text-center text-3xl text-foreground" accessibilityRole="header">
              Post to {app.label}
            </SerifText>
            <View className="self-center overflow-hidden rounded-2xl border border-border" style={PREVIEW}>
              {post.isVideo ? <Preview uri={post.uri} /> : <Image source={{ uri: post.uri }} style={PREVIEW} contentFit="cover" accessibilityLabel="Your card" />}
            </View>
            <View className="gap-3">
              {steps.map((step, i) => (
                <View key={step} className="flex-row gap-3">
                  <Ionicons name={(['download-outline', 'copy-outline', 'open-outline'] as const)[i]} size={20} color={Court.gold} />
                  <Text className="flex-1 text-sm leading-5 text-foreground">{step}</Text>
                </View>
              ))}
            </View>
            {s.postNote ? <Text testID="post-note" className="text-center text-sm leading-5 text-muted">{s.postNote}</Text> : null}
            <View className="gap-3">
              <Button testID="post-open" size="lg" onPress={() => (pressHaptic(), s.openPost())} isDisabled={s.busy !== null}>
                {s.busy === 'open' ? 'Opening…' : post.saved ? `Open ${app.label}` : `Save and open ${app.label}`}
              </Button>
              <Button testID="post-more" variant="secondary" onPress={() => (pressHaptic(), s.sharePost())} isDisabled={s.busy !== null}>
                Share another way
              </Button>
              <Button testID="post-close" variant="ghost" onPress={() => (pressHaptic(), s.closePost())}>
                Done
              </Button>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function Preview({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.muted = true;
    p.play();
  });
  return <VideoView player={player} style={PREVIEW} contentFit="cover" nativeControls={false} accessibilityLabel="Your video, playing" />;
}
