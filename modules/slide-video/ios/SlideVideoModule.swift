import AVFoundation
import ExpoModulesCore
import UIKit

struct Slide: Record {
  @Field var uri: String = ""
  @Field var seconds: Double = 3
  // Frames spent cross-fading in from the slide before; 0 is a hard cut.
  @Field var fade: Int = 9
}

struct SlideVideoError: Error, LocalizedError {
  let message: String
  var errorDescription: String? { message }
}

private let fps: Int32 = 30

public class SlideVideoModule: Module {
  public func definition() -> ModuleDefinition {
    Name("SlideVideo")

    AsyncFunction("make") { (slides: [Slide], width: Int, height: Int) throws -> String in
      try encode(slides, width, height)
    }
  }
}

private func encode(_ slides: [Slide], _ w: Int, _ h: Int) throws -> String {
  guard !slides.isEmpty else { throw SlideVideoError(message: "No cards to put in the video.") }
  let images: [CGImage] = try slides.map { s in
    let path = URL(string: s.uri)?.path ?? s.uri
    guard let image = UIImage(contentsOfFile: path)?.cgImage else { throw SlideVideoError(message: "A card couldn't be read.") }
    return image
  }

  let url = FileManager.default.temporaryDirectory.appendingPathComponent("case-\(Int(Date().timeIntervalSince1970 * 1000)).mp4")
  let writer = try AVAssetWriter(outputURL: url, fileType: .mp4)
  let input = AVAssetWriterInput(mediaType: .video, outputSettings: [
    AVVideoCodecKey: AVVideoCodecType.h264,
    AVVideoWidthKey: w,
    AVVideoHeightKey: h,
    AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: 4_000_000],
  ])
  input.expectsMediaDataInRealTime = false
  let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input, sourcePixelBufferAttributes: [
    kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32ARGB,
    kCVPixelBufferWidthKey as String: w,
    kCVPixelBufferHeightKey as String: h,
  ])
  writer.add(input)
  guard writer.startWriting() else { throw writer.error ?? SlideVideoError(message: "The video couldn't start.") }
  writer.startSession(atSourceTime: .zero)

  var frame: Int64 = 0
  for (i, slide) in slides.enumerated() {
    let count = max(1, Int((slide.seconds * Double(fps)).rounded()))
    let fade = max(0, slide.fade)
    for k in 0..<count {
      let alpha: CGFloat = i > 0 && k < fade ? CGFloat(k + 1) / CGFloat(fade + 1) : 1
      guard let buffer = render(prev: i > 0 ? images[i - 1] : nil, cur: images[i], alpha: alpha, w: w, h: h, pool: adaptor.pixelBufferPool) else {
        throw SlideVideoError(message: "A frame couldn't be drawn.")
      }
      while !input.isReadyForMoreMediaData { Thread.sleep(forTimeInterval: 0.005) }
      if !adaptor.append(buffer, withPresentationTime: CMTime(value: frame, timescale: fps)) {
        throw writer.error ?? SlideVideoError(message: "The video couldn't be written.")
      }
      frame += 1
    }
  }

  input.markAsFinished()
  let done = DispatchSemaphore(value: 0)
  writer.finishWriting { done.signal() }
  done.wait()
  guard writer.status == .completed else { throw writer.error ?? SlideVideoError(message: "The video couldn't be finished.") }
  return url.absoluteString
}

private func render(prev: CGImage?, cur: CGImage, alpha: CGFloat, w: Int, h: Int, pool: CVPixelBufferPool?) -> CVPixelBuffer? {
  var made: CVPixelBuffer?
  if let pool { CVPixelBufferPoolCreatePixelBuffer(nil, pool, &made) }
  if made == nil { CVPixelBufferCreate(nil, w, h, kCVPixelFormatType_32ARGB, nil, &made) }
  guard let buffer = made else { return nil }
  CVPixelBufferLockBaseAddress(buffer, [])
  defer { CVPixelBufferUnlockBaseAddress(buffer, []) }
  guard let ctx = CGContext(
    data: CVPixelBufferGetBaseAddress(buffer), width: w, height: h, bitsPerComponent: 8,
    bytesPerRow: CVPixelBufferGetBytesPerRow(buffer), space: CGColorSpaceCreateDeviceRGB(),
    bitmapInfo: CGImageAlphaInfo.noneSkipFirst.rawValue
  ) else { return nil }
  let rect = CGRect(x: 0, y: 0, width: w, height: h)
  if let prev, alpha < 1 { ctx.draw(prev, in: rect) }
  ctx.setAlpha(alpha)
  ctx.draw(cur, in: rect)
  return buffer
}
