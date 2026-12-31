import { Button, TextArea } from 'heroui-native';
import { View } from 'react-native';

import { Card } from '@/components/card';
import { pressHaptic } from '@/components/pressable';
import { Text } from '@/components/text';
import { PostSheet } from '@/features/court/components/post-sheet';
import { SerifText } from '@/features/court/components/serif-text';
import type { useShareCase } from '@/features/court/hooks/use-share-case';
import { SOCIAL_APPS } from '@/features/court/utils/social-apps';
import type { CourtCase } from '@/features/court/types/court';
import { LookPicker } from '@/features/style/components/look-picker';

const MESSAGE_MAX = 200;

interface SharePanelProps {
  sharing: ReturnType<typeof useShareCase>;
  /** Shows the card-style picker when given. */
  courtCase?: CourtCase;
  now?: number;
  /** Replays the verdict clip full screen. */
  onPlayClip?: () => void;
}

/** Every share starts here, and nothing posts until the person picks an app and confirms it there. */
export function SharePanel({ sharing: s, courtCase, now, onPlayClip }: SharePanelProps) {
  const send = s.send;
  const social = s.social;

  return (
    <View className="gap-4">
      {s.approval && s.approve ? <Approval sharing={s} /> : null}

      {send && courtCase && now !== undefined ? <LookPicker courtCase={courtCase} now={now} /> : null}

      {send ? (
        <Card>
          <SerifText className="text-lg font-semibold text-foreground">{s.cardOnly ? 'Share the verdict card' : 'Send to friends'}</SerifText>
          <TextArea testID="share-message" value={s.message} onChangeText={s.setMessage} maxLength={MESSAGE_MAX} accessibilityLabel="Message to send" />
          <Text className="text-xs text-muted">
            {s.cardOnly ? 'Just the card and your message. Private cases never get a link.' : 'Your message, the card and the case link. Edit it however you like.'}
          </Text>
          <Button testID="send-to-friends" onPress={() => (pressHaptic(), send())} isDisabled={s.busy !== null}>
            {s.busy === 'send' ? 'Opening…' : 'Send to friends'}
          </Button>
          {s.copyLink ? (
            <Button testID="copy-link" variant="secondary" onPress={() => (pressHaptic(), s.copyLink?.())} isDisabled={s.busy !== null}>
              {s.copied ? 'Link copied' : 'Copy link'}
            </Button>
          ) : null}
        </Card>
      ) : null}

      {send && social ? (
        <Card>
          <SerifText className="text-lg font-semibold text-foreground">Post it</SerifText>
          <Text className="text-xs text-muted">Pick an app. You’ll see it first, and nothing posts until you post it there.</Text>
          {[SOCIAL_APPS.slice(0, 2), SOCIAL_APPS.slice(2)].map((pair) => (
            <View key={pair[0].app} className="flex-row gap-3">
              {pair.map(({ app, label }) => (
                <View key={app} className="flex-1">
                  <Button testID={`share-${app}`} variant="secondary" onPress={() => (pressHaptic(), social(app))} isDisabled={s.busy !== null}>
                    {s.busy === app ? 'Making…' : label}
                  </Button>
                </View>
              ))}
            </View>
          ))}
          {s.makeVideo ? (
            <Button testID="make-video" variant="secondary" onPress={() => (pressHaptic(), s.makeVideo?.())} isDisabled={s.busy !== null}>
              {s.busy === 'video' ? 'Making the video…' : s.video ? 'Share the video' : 'Make a video'}
            </Button>
          ) : null}
          {s.savePhotos ? (
            <Button testID="save-photos" variant="ghost" onPress={() => (pressHaptic(), s.savePhotos?.())} isDisabled={s.busy !== null}>
              {s.busy === 'save' ? 'Saving…' : 'Save to Photos'}
            </Button>
          ) : null}
        </Card>
      ) : null}

      {s.shareGif ? (
        <Card>
          <SerifText className="text-lg font-semibold text-foreground">The verdict clip</SerifText>
          <Text className="text-xs text-muted">
            {s.shareClip ? 'A tall video for TikTok, Instagram, Snapchat and Facebook, or a GIF for texts and DMs. Nicknames only. The clip is silent.' : 'A GIF for texts and DMs. Nicknames only.'}
          </Text>
          {onPlayClip ? (
            <Button testID="play-clip" variant="secondary" onPress={() => (pressHaptic(), onPlayClip())} isDisabled={s.busy !== null}>
              Play the clip
            </Button>
          ) : null}
          {s.shareClip ? (
            <Button testID="share-clip" onPress={() => (pressHaptic(), s.shareClip?.())} isDisabled={s.busy !== null}>
              {s.busy === 'clip' ? 'Making the clip…' : 'Share the video'}
            </Button>
          ) : null}
          <Button testID="share-gif" variant="secondary" onPress={() => (pressHaptic(), s.shareGif?.())} isDisabled={s.busy !== null}>
            {s.busy === 'gif' ? 'Making the GIF…' : 'Send as a GIF'}
          </Button>
          {s.saveClip ? (
            <Button testID="save-clip" variant="ghost" onPress={() => (pressHaptic(), s.saveClip?.())} isDisabled={s.busy !== null}>
              {s.busy === 'saveClip' ? 'Saving…' : 'Save the clip to Photos'}
            </Button>
          ) : null}
        </Card>
      ) : null}

      <PostSheet sharing={s} />

      {s.note ? <Text className="text-sm text-muted">{s.note}</Text> : null}
      {s.error ? <Text className="text-sm text-danger">{s.error}</Text> : null}
    </View>
  );
}

function Approval({ sharing: s }: SharePanelProps) {
  const a = s.approval;
  const approve = s.approve;
  if (!a || !approve || a.mine === null) return null;
  const status = a.both ? 'You both said yes. The card can be shared.' : a.mine ? 'Waiting for the other side to say yes.' : a.other ? 'The other side said yes. Your turn.' : 'Neither of you has said yes yet.';

  return (
    <Card>
      <SerifText className="text-lg font-semibold text-foreground">Share the verdict card?</SerifText>
      <Text className="text-sm leading-5 text-muted">This case is private, so a picture of the verdict can only be made once both sides say yes. Nicknames only, never evidence.</Text>
      <Text className="text-sm font-semibold text-foreground">{status}</Text>
      <Button
        testID={a.mine ? 'withdraw-card' : 'approve-card'}
        variant={a.mine ? 'secondary' : 'primary'}
        onPress={() => (pressHaptic(), approve(!a.mine))}
        isDisabled={s.busy === 'approve'}>
        {a.mine ? 'Take back my yes' : 'Yes, it can be shared'}
      </Button>
    </Card>
  );
}
