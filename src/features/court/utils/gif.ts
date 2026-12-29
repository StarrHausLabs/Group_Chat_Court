import { AlphaType, ColorType, Skia } from '@shopify/react-native-skia';
import { File, Paths } from 'expo-file-system';
import { GIFEncoder, applyPalette, quantize } from 'gifenc';

export interface GifFrame {
  /** A file:// PNG already the GIF's size. */
  uri: string;
  seconds: number;
}

async function pixels(uri: string, width: number, height: number): Promise<Uint8Array> {
  const data = await Skia.Data.fromURI(uri);
  const image = Skia.Image.MakeImageFromEncoded(data);
  if (!image) throw new Error('frame did not decode');
  const out = image.readPixels(0, 0, { width, height, colorType: ColorType.RGBA_8888, alphaType: AlphaType.Unpremul });
  if (!(out instanceof Uint8Array)) throw new Error('frame did not read');
  return out;
}

/** Encodes still frames into a looping GIF in the cache and returns its file:// address. */
export async function makeGif(frames: GifFrame[], width: number, height: number, name: string): Promise<string> {
  const rgba = await Promise.all(frames.map((f) => pixels(f.uri, width, height)));
  // The last frame holds every colour the clip uses, so one palette serves them all.
  const palette = quantize(rgba[rgba.length - 1], 256);
  const gif = GIFEncoder();
  rgba.forEach((px, i) => {
    gif.writeFrame(applyPalette(px, palette), width, height, { palette, delay: Math.round(frames[i].seconds * 1000) });
  });
  gif.finish();
  const file = new File(Paths.cache, `${name}.gif`);
  if (file.exists) file.delete();
  file.write(gif.bytes());
  return file.uri;
}
