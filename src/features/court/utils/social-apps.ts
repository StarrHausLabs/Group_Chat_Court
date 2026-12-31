export type SocialApp = 'instagram' | 'tiktok' | 'snapchat' | 'facebook';

interface SocialAppInfo {
  app: SocialApp;
  label: string;
  /** What to tap once the app is open. */
  step: string;
  /** Addresses that open the app, tried in order. */
  open: string[];
}

export const SOCIAL_APPS: SocialAppInfo[] = [
  { app: 'instagram', label: 'Instagram', step: 'Pick story, reel or post, then choose the newest one in your photos.', open: ['instagram://camera', 'instagram://app'] },
  { app: 'tiktok', label: 'TikTok', step: 'Tap the plus button, then choose the newest one in your photos.', open: ['snssdk1233://', 'tiktok://'] },
  { app: 'snapchat', label: 'Snapchat', step: 'Swipe up for Memories, open Camera Roll, then choose the newest one.', open: ['snapchat://'] },
  { app: 'facebook', label: 'Facebook', step: 'Start a story, reel or post, then choose the newest one in your photos.', open: ['fb://feed', 'fb://'] },
];

export const socialApp = (app: SocialApp) => SOCIAL_APPS.find((s) => s.app === app) ?? SOCIAL_APPS[0];

/**
 * Where to send someone, best first. Instagram can open straight to one photo in the library. That
 * address isn't documented, so its ordinary ones follow in case it stops working.
 */
export function openLinks(app: SocialApp, assetID: string | null): string[] {
  const links = socialApp(app).open;
  if (app !== 'instagram' || !assetID) return links;
  return [`instagram://library?LocalIdentifier=${encodeURIComponent(assetID.replace(/^ph:\/\//, ''))}`, ...links];
}
