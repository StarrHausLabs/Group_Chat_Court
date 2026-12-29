package expo.modules.slidevideo

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Canvas
import android.graphics.Paint
import android.graphics.Rect
import android.media.Image
import android.media.MediaCodec
import android.media.MediaCodecInfo
import android.media.MediaFormat
import android.media.MediaMuxer
import android.net.Uri
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import expo.modules.kotlin.records.Field
import expo.modules.kotlin.records.Record
import java.io.File

class Slide : Record {
  @Field var uri: String = ""
  @Field var seconds: Double = 3.0
  // Frames spent cross-fading in from the slide before; 0 is a hard cut.
  @Field var fade: Int = 9
}

private const val FPS = 30

class SlideVideoModule : Module() {
  override fun definition() = ModuleDefinition {
    Name("SlideVideo")

    AsyncFunction("make") { slides: List<Slide>, width: Int, height: Int ->
      val context = appContext.reactContext ?: throw IllegalStateException("The app isn't ready.")
      val out = File(context.cacheDir, "case-${System.currentTimeMillis()}.mp4")
      encode(slides, width, height, out)
      Uri.fromFile(out).toString()
    }
  }
}

private class Yuv(val y: ByteArray, val u: ByteArray, val v: ByteArray)

private fun load(uri: String, w: Int, h: Int): Bitmap {
  val path = Uri.parse(uri).path ?: uri
  val src = BitmapFactory.decodeFile(path) ?: throw IllegalArgumentException("A card couldn't be read.")
  val out = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888)
  Canvas(out).drawBitmap(src, null, Rect(0, 0, w, h), Paint(Paint.FILTER_BITMAP_FLAG))
  src.recycle()
  return out
}

private fun blend(prev: Bitmap, cur: Bitmap, alpha: Float): Bitmap {
  val out = prev.copy(Bitmap.Config.ARGB_8888, true)
  Canvas(out).drawBitmap(cur, 0f, 0f, Paint().apply { this.alpha = (alpha * 255).toInt() })
  return out
}

private fun clamp(n: Int) = (if (n < 0) 0 else if (n > 255) 255 else n).toByte()

private fun toYuv(b: Bitmap): Yuv {
  val w = b.width
  val h = b.height
  val px = IntArray(w * h)
  b.getPixels(px, 0, w, 0, 0, w, h)
  val cw = w / 2
  val y = ByteArray(w * h)
  val u = ByteArray(cw * (h / 2))
  val v = ByteArray(cw * (h / 2))
  for (j in 0 until h) {
    for (i in 0 until w) {
      val c = px[j * w + i]
      val r = (c shr 16) and 0xff
      val g = (c shr 8) and 0xff
      val bl = c and 0xff
      y[j * w + i] = clamp(((66 * r + 129 * g + 25 * bl + 128) shr 8) + 16)
      if (j % 2 == 0 && i % 2 == 0) {
        val k = (j / 2) * cw + i / 2
        u[k] = clamp(((-38 * r - 74 * g + 112 * bl + 128) shr 8) + 128)
        v[k] = clamp(((112 * r - 94 * g - 18 * bl + 128) shr 8) + 128)
      }
    }
  }
  return Yuv(y, u, v)
}

private fun copyPlane(plane: Image.Plane, data: ByteArray, w: Int, h: Int) {
  val buf = plane.buffer
  val rowStride = plane.rowStride
  val pixelStride = plane.pixelStride
  for (row in 0 until h) {
    if (pixelStride == 1) {
      buf.position(row * rowStride)
      buf.put(data, row * w, w)
      continue
    }
    for (col in 0 until w) buf.put(row * rowStride + col * pixelStride, data[row * w + col])
  }
}

private fun encode(slides: List<Slide>, w: Int, h: Int, out: File) {
  if (slides.isEmpty()) throw IllegalArgumentException("No cards to put in the video.")
  val bitmaps = slides.map { load(it.uri, w, h) }
  val stills = bitmaps.map { toYuv(it) }

  val format = MediaFormat.createVideoFormat(MediaFormat.MIMETYPE_VIDEO_AVC, w, h).apply {
    setInteger(MediaFormat.KEY_COLOR_FORMAT, MediaCodecInfo.CodecCapabilities.COLOR_FormatYUV420Flexible)
    setInteger(MediaFormat.KEY_BIT_RATE, 4_000_000)
    setInteger(MediaFormat.KEY_FRAME_RATE, FPS)
    setInteger(MediaFormat.KEY_I_FRAME_INTERVAL, 1)
  }
  val codec = MediaCodec.createEncoderByType(MediaFormat.MIMETYPE_VIDEO_AVC)
  codec.configure(format, null, null, MediaCodec.CONFIGURE_FLAG_ENCODE)
  codec.start()
  val muxer = MediaMuxer(out.path, MediaMuxer.OutputFormat.MUXER_OUTPUT_MPEG_4)
  val info = MediaCodec.BufferInfo()
  var track = -1
  var started = false
  var frame = 0L

  fun drain(end: Boolean) {
    while (true) {
      val idx = codec.dequeueOutputBuffer(info, 10_000)
      if (idx == MediaCodec.INFO_TRY_AGAIN_LATER) {
        if (!end) return
        continue
      }
      if (idx == MediaCodec.INFO_OUTPUT_FORMAT_CHANGED) {
        track = muxer.addTrack(codec.outputFormat)
        muxer.start()
        started = true
        continue
      }
      if (idx < 0) continue
      val data = codec.getOutputBuffer(idx)
      if (info.flags and MediaCodec.BUFFER_FLAG_CODEC_CONFIG != 0) info.size = 0
      if (data != null && info.size > 0 && started) {
        data.position(info.offset)
        data.limit(info.offset + info.size)
        muxer.writeSampleData(track, data, info)
      }
      codec.releaseOutputBuffer(idx, false)
      if (info.flags and MediaCodec.BUFFER_FLAG_END_OF_STREAM != 0) return
    }
  }

  fun feed(f: Yuv) {
    while (true) {
      val idx = codec.dequeueInputBuffer(10_000)
      if (idx >= 0) {
        val image = codec.getInputImage(idx) ?: throw IllegalStateException("The encoder gave no frame.")
        copyPlane(image.planes[0], f.y, w, h)
        copyPlane(image.planes[1], f.u, w / 2, h / 2)
        copyPlane(image.planes[2], f.v, w / 2, h / 2)
        codec.queueInputBuffer(idx, 0, w * h * 3 / 2, frame * 1_000_000L / FPS, 0)
        frame++
        break
      }
      drain(false)
    }
    drain(false)
  }

  try {
    slides.forEachIndexed { i, slide ->
      val count = maxOf(1, Math.round(slide.seconds * FPS).toInt())
      val fade = maxOf(0, slide.fade)
      for (k in 0 until count) {
        if (i > 0 && k < fade) {
          val mix = blend(bitmaps[i - 1], bitmaps[i], (k + 1).toFloat() / (fade + 1))
          feed(toYuv(mix))
          mix.recycle()
          continue
        }
        feed(stills[i])
      }
    }
    while (true) {
      val idx = codec.dequeueInputBuffer(10_000)
      if (idx >= 0) {
        codec.queueInputBuffer(idx, 0, 0, frame * 1_000_000L / FPS, MediaCodec.BUFFER_FLAG_END_OF_STREAM)
        break
      }
      drain(false)
    }
    drain(true)
  } finally {
    codec.stop()
    codec.release()
    if (started) muxer.stop()
    muxer.release()
    bitmaps.forEach { it.recycle() }
  }
}
