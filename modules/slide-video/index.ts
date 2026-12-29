import { requireOptionalNativeModule } from 'expo';

export interface Slide {
  /** A file:// PNG or JPEG, already the video's shape. */
  uri: string;
  seconds: number;
  /** Frames (at 30 a second) spent cross-fading in from the slide before. 9 by default; 0 is a hard cut. */
  fade?: number;
}

interface SlideVideoNative {
  make(slides: Slide[], width: number, height: number): Promise<string>;
}

/** Null on web and in builds made before this module existed. */
export const SlideVideo = requireOptionalNativeModule<SlideVideoNative>('SlideVideo');
