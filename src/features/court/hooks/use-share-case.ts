import * as Clipboard from 'expo-clipboard';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import { useRef, useState } from 'react';
import { Linking, Platform, Share, type View } from 'react-native';
import { captureRef } from 'react-native-view-shot';
import { SlideVideo } from '../../../../modules/slide-video';

import type { ClipBeat } from '@/features/court/types/clip';
import { clipShots, sentenceLines } from '@/features/court/utils/clip';
import { makeGif } from '@/features/court/utils/gif';

import { useCourtStore } from '@/features/court/store/court-store';
import type { CourtCase } from '@/features/court/types/court';
import { readingSeconds } from '@/features/court/utils/reading-time';
import { openLinks, socialApp, type SocialApp } from '@/features/court/utils/social-apps';
import { useStyleStore } from '@/features/style/store/style-store';
import { teaser } from '@/features/court/utils/verdicts';
import { caseLink } from '@/features/court/utils/links';

type Busy = 'send' | 'copy' | 'video' | 'save' | 'clip' | 'gif' | 'saveClip' | SocialApp | 'open' | 'approve' | null;

/** Something made for one app, waiting to be posted. */
interface Post {
  app: SocialApp;
  uri: string;
  isVideo: boolean;
  /** Its ID in Photos, once saved. */
  saved: string | null;
}


/** Opens the share sheet. False when there isn't one, as in some browsers. */
export async function shareText(message: string, url?: string): Promise<boolean> {
  try {
    await Share.share(url ? { message, url } : { message });
    return true;
  } catch (e) {
    // Closing a browser's share sheet also lands here, and isn't a failure.
    return e instanceof Error && e.name === 'AbortError';
  }
}

// Two frames for React to draw the next beat, and a moment for the stamp picture to paint.
const settle = () =>
  new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 40))));

/** Opens the first address some app on this phone answers to. */
async function openFirst(links: string[]): Promise<boolean> {
  for (const link of links) {
    try {
      await Linking.openURL(link);
      return true;
    } catch {
      // No app takes this one.
    }
  }
  return false;
}

// Each card stays up long enough to read: the title and the story, the answer, then the question.
const slideSeconds = (c: CourtCase) => [
  readingSeconds(`${c.title} ${c.sideA} says ${teaser(c.story)}`, 5),
  readingSeconds(c.defense ? `But ${c.sideB} says ${teaser(c.defense)}` : `${c.sideB} hasn’t said a word. Suspicious? Or just busy? The jury decides.`, 5),
  4.5,
];

const fileURI = (uri: string) => (uri.startsWith('file://') ? uri : `file://${uri}`);

function defaultMessage(c: CourtCase): string {
  if (c.ruling) return `The jury has spoken on “${c.title}”. Agree?`;
  return 'You’re on the jury. Who’s guilty?';
}

export function useShareCase(courtCase: CourtCase | undefined) {
  const card = useRef<View>(null);
  const accusation = useRef<View>(null);
  const twist = useRef<View>(null);
  const ask = useRef<View>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState<Busy>(null);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const cardLook = useStyleStore((st) => st.cardLook);
  const [madeVideo, setMadeVideo] = useState<{ of: string; uri: string } | null>(null);
  const clipRef = useRef<View>(null);
  const [post, setPost] = useState<Post | null>(null);
  const [postNote, setPostNote] = useState<string | null>(null);
  const [clipBeat, setClipBeat] = useState<ClipBeat | null>(null);
  const [clipVideo, setClipVideo] = useState<string | null>(null);
  const [clipGif, setClipGif] = useState<string | null>(null);
  const native = Platform.OS !== 'web';
  const slides = { accusation, twist, ask };

  const c = courtCase;
  // A new card style, answer or verdict needs a new video.
  const videoOf = `${cardLook}|${c?.defense ?? ''}|${c?.ruling ?? ''}`;
  const video = madeVideo?.of === videoOf ? madeVideo.uri : null;
  // A public case shares its link. A private one shares only its verdict card, once both sides say yes.
  const withLink = Boolean(c?.canShare);
  const cardOnly = Boolean(c && !c.canShare && c.canShareCard);
  const canVideo = withLink && native && SlideVideo !== null;
  // The verdict clip goes wherever a picture of the case may: public cases, or private ones both sides approved.
  const canClip = (withLink || cardOnly) && native && Boolean(c?.ruling && c?.verdict);
  const canClipVideo = canClip && SlideVideo !== null;
  const clipLines = sentenceLines(c?.verdict?.sentence ?? '');
  const text = message ?? (c ? defaultMessage(c) : '');
  const link = c ? caseLink(c.id) : '';
  const fullText = withLink ? `${text}\n${link}` : text;

  const approval = c?.cardApproval ?? null;
  const approve = approval && approval.mine !== null && c
    ? (ok: boolean) =>
        run('approve', async () => {
          await useCourtStore.getState().approveCard(c.id, ok);
        }, 'That didn’t save. Try again.')
    : null;

  const base = { post, postNote, closePost: () => setPost(null), openPost: () => {}, sharePost: () => {}, card, slides, clipRef, clipBeat, clipLines, canClip, message: text, setMessage, copied, busy, error, note, video, withLink, cardOnly, canVideo, native, approval, approve };

  if (!c || (!withLink && !cardOnly)) {
    return { ...base, send: null, copyLink: null, social: null, makeVideo: null, savePhotos: null, shareClip: null, shareGif: null, saveClip: null };
  }

  const picture = async () => fileURI(await captureRef(card, { format: 'png', quality: 1, width: 1080, height: 1920 }));

  // Shares move a public case up in Juicy Cases. Losing one doesn't matter to the person sharing.
  const count = () => {
    if (withLink) useCourtStore.getState().countShare(c.id).catch(() => {});
  };

  async function run(kind: Exclude<Busy, null>, fn: () => Promise<void>, failed: string) {
    setBusy(kind);
    setError(null);
    setNote(null);
    try {
      await fn();
    } catch {
      setError(failed);
      setPostNote(failed);
    } finally {
      setBusy(null);
    }
  }

  const buildVideo = async () => {
    if (video) return video;
    if (!SlideVideo) throw new Error('no video');
    const frames = await Promise.all(
      [accusation, twist, ask].map(async (r) => fileURI(await captureRef(r, { format: 'png', quality: 1, width: 720, height: 1280 }))),
    );
    const uri = await SlideVideo.make(frames.map((f, i) => ({ uri: f, seconds: slideSeconds(c)[i] })), 720, 1280);
    setMadeVideo({ of: videoOf, uri });
    return uri;
  };

  // Draws each beat of the clip off screen and captures it.
  const clipFrames = async (width: number, height: number) => {
    const shots = clipShots(clipLines, c.closed && c.stamp !== null);
    const frames: { uri: string; seconds: number; fade: number }[] = [];
    try {
      for (const shot of shots) {
        setClipBeat(shot.beat);
        await settle();
        const uri = fileURI(await captureRef(clipRef, { format: 'png', quality: 1, width, height }));
        frames.push({ uri, seconds: shot.seconds, fade: shot.fade });
      }
    } finally {
      setClipBeat(null);
    }
    return frames;
  };

  const buildClip = async () => {
    if (clipVideo) return clipVideo;
    if (!SlideVideo) throw new Error('no video');
    const frames = await clipFrames(720, 1280);
    const uri = await SlideVideo.make(frames, 720, 1280);
    setClipVideo(uri);
    return uri;
  };

  const buildGif = async () => {
    if (clipGif) return clipGif;
    const frames = await clipFrames(270, 480);
    const uri = await makeGif(frames, 270, 480, `verdict-${c.id}`);
    setClipGif(uri);
    return uri;
  };

  type Kind = 'video' | 'picture' | 'gif';
  const SHEET: Record<Kind, { mimeType: string; UTI: string }> = {
    video: { mimeType: 'video/mp4', UTI: 'public.mpeg-4' },
    picture: { mimeType: 'image/png', UTI: 'public.png' },
    gif: { mimeType: 'image/gif', UTI: 'com.compuserve.gif' },
  };
  const sheet = async (file: string, isVideo: boolean | Kind, title: string) => {
    const kind: Kind = isVideo === true ? 'video' : isVideo === false ? 'picture' : isVideo;
    await Sharing.shareAsync(file, { ...SHEET[kind], dialogTitle: title });
  };

  const send = () =>
    run('send', async () => {
      // iPhone's sheet takes the card, the message and the link together. Android's takes text,
      // so a private card (which has no link) goes as the picture alone.
      if (Platform.OS === 'ios') {
        const image = await picture().catch(() => undefined);
        if (await shareText(fullText, image)) return count();
      }
      if (cardOnly && native) {
        await sheet(await picture(), false, 'Send to friends');
        return count();
      }
      if (await shareText(fullText)) return count();
      await Clipboard.setStringAsync(fullText);
      setCopied(true);
    }, 'The share sheet didn’t open. Copy the link instead.');

  const copyLink = withLink
    ? () =>
        run('copy', async () => {
          await Clipboard.setStringAsync(link);
          setCopied(true);
          count();
        }, 'The link didn’t copy. Try again.')
    : null;

  // Apps only take a post straight from us with that company's developer approval. So this shows what
  // will be posted, then saves it, copies the caption and opens the app.
  const social = native
    ? (app: SocialApp) =>
        run(app, async () => {
          const isVideo = canClipVideo || canVideo;
          const uri = canClipVideo ? await buildClip() : canVideo ? await buildVideo() : await picture();
          setPostNote(null);
          setPost({ app, uri, isVideo, saved: null });
        }, 'That couldn’t be made. Try Send to friends instead.')
    : null;

  const savePost = async (p: Post): Promise<string | null> => {
    if (p.saved) return p.saved;
    const permission = await MediaLibrary.requestPermissionsAsync(true, ['photo', 'video']);
    if (!permission.granted) return null;
    const asset = await MediaLibrary.Asset.create(p.uri);
    setPost({ ...p, saved: asset.id });
    return asset.id;
  };

  const openPost = () =>
    run('open', async () => {
      if (!post) return;
      setPostNote(null);
      const { label } = socialApp(post.app);
      const saved = await savePost(post).catch(() => null);
      if (!saved) {
        setPostNote(`It couldn’t be saved to Photos, so ${label} won’t find it. Allow Photos in your phone’s Settings, or share it another way.`);
        return;
      }
      await Clipboard.setStringAsync(fullText).catch(() => {});
      if (await openFirst(openLinks(post.app, saved))) {
        count();
        return;
      }
      setPostNote(`${label} didn’t open. It may not be on this phone. Your post is saved in Photos and the caption is copied.`);
    }, 'That didn’t work. Try sharing it another way.');

  const sharePost = () =>
    run('open', async () => {
      if (!post) return;
      await Clipboard.setStringAsync(fullText).catch(() => {});
      await sheet(post.uri, post.isVideo, `Post to ${socialApp(post.app).label}`);
      count();
    }, 'The share sheet didn’t open. Try again.');

  const makeVideo = canVideo
    ? () =>
        run('video', async () => {
          await sheet(await buildVideo(), true, 'Share the video');
          count();
        }, 'The video couldn’t be made. Share the card instead.')
    : null;

  const savePhotos = native
    ? () =>
        run('save', async () => {
          // Add-only access: the app can put a picture in Photos but never look at the library.
          const permission = await MediaLibrary.requestPermissionsAsync(true, ['photo', 'video']);
          if (!permission.granted) {
            setNote('Saving needs permission to add to Photos. You can turn it on in Settings.');
            return;
          }
          await MediaLibrary.Asset.create(await picture());
          if (video) await MediaLibrary.Asset.create(video);
          setNote(video ? 'The card and the video are in Photos.' : 'The card is in Photos.');
        }, 'That didn’t save. Try again.')
    : null;

  const shareClip = canClipVideo
    ? () =>
        run('clip', async () => {
          await sheet(await buildClip(), 'video', 'Share the verdict clip');
          count();
        }, 'The clip couldn’t be made. Share the card instead.')
    : null;

  const shareGif = canClip
    ? () =>
        run('gif', async () => {
          await sheet(await buildGif(), 'gif', 'Send the verdict GIF');
          count();
        }, 'The GIF couldn’t be made. Share the card instead.')
    : null;

  const saveClip = canClip
    ? () =>
        run('saveClip', async () => {
          const permission = await MediaLibrary.requestPermissionsAsync(true, ['photo', 'video']);
          if (!permission.granted) {
            setNote('Saving needs permission to add to Photos. You can turn it on in Settings.');
            return;
          }
          if (canClipVideo) await MediaLibrary.Asset.create(await buildClip());
          await MediaLibrary.Asset.create(await buildGif());
          setNote(canClipVideo ? 'The clip and the GIF are in Photos.' : 'The GIF is in Photos.');
        }, 'That didn’t save. Try again.')
    : null;

  return { ...base, openPost, sharePost, send, copyLink, social, makeVideo, savePhotos, shareClip, shareGif, saveClip };
}
