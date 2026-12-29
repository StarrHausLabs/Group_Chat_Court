import { requireOptionalNativeModule } from 'expo';

export interface Slide {
  /** A file:// PNG or JPEG, already the video's shape. */
  uri: string;
  seconds: number;
}

interface SlideVideoNative {
  make(slides: Slide[], width: number, height: number): Promise<string>;
}

/** Null on web and in builds made before this module existed. */
export const SlideVideo = requireOptionalNativeModule<SlideVideoNative>('SlideVideo');
