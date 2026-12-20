import Foundation
#if canImport(UIKit)
import AVFoundation
import UIKit

struct CardInput: Decodable {
  struct Scene: Decodable {
    let caption, stamp, phase, season, symbol: String
    let moon: Int
    let thunder: Bool
  }
  let scene: Scene
  let copy: [String: String]
  let reduced: Bool
}

// No screenshot or reference to a lake view. All handwriting here starts on the blank card.
struct PostcardArt {
  let scene: CardInput.Scene
  let photo: UIImage
  var caption: String
  var back = false, story = false, brand = false, stamp = false, lunar = false
  var address = ""
  var ink: [[CGPoint]] = []
  var height: CGFloat { story ? 1920 : 1350 }

  init(_ scene: CardInput.Scene) throws {
    self.scene = scene
    caption = scene.caption
    let day = scene.phase == "day" || scene.phase == "dawn"
    guard
      let url = Bundle.main.url(
        forResource: day ? "still-lake" : "dream-lake", withExtension: "jpg",
        subdirectory: "assets/assets"),
      let picture = UIImage(contentsOfFile: url.path)
    else { throw CocoaError(.fileReadUnknown) }
    photo = picture
  }

  func image(_ progress: CGFloat = 1, width: CGFloat = 1080) -> UIImage {
    let format = UIGraphicsImageRendererFormat()
    format.scale = 1
    format.opaque = true
    let h = height
    return UIGraphicsImageRenderer(
      size: CGSize(width: width, height: h * width / 1080), format: format
    ).image { output in
      let c = output.cgContext
      c.scaleBy(x: width / 1080, y: width / 1080)
      let canvas = CGRect(x: 0, y: 0, width: 1080, height: h)
      let deep = UIColor(red: 0.025, green: 0.115, blue: 0.15, alpha: 1)
      let cream = UIColor(red: 1, green: 0.96, blue: 0.85, alpha: 1)
      let color = back ? deep : cream
      let scale = max(1080 / photo.size.width, h / photo.size.height)
      let size = CGSize(width: photo.size.width * scale, height: photo.size.height * scale)
      // Preserve the moon even on a shorter print.
      let top = (h - size.height) * 0.10
      photo.draw(
        in: CGRect(x: (1080 - size.width) / 2, y: top, width: size.width, height: size.height))
      if lunar && ["night", "dusk"].contains(scene.phase) {
        let radius = size.width * 0.231
        let center = CGPoint(x: 540, y: top + size.height * 0.178)
        let angle = CGFloat(scene.moon) * .pi / 4
        let side: CGFloat = scene.moon < 4 ? -1 : 1
        let shadow = UIBezierPath()
        for i in 0...180 {
          let a = CGFloat(i) * .pi / 180
          let p = CGPoint(x: center.x + side * radius * sin(a), y: center.y - radius * cos(a))
          if i == 0 { shadow.move(to: p) } else { shadow.addLine(to: p) }
        }
        for i in 0...180 {
          let a = CGFloat(i) * .pi / 180
          shadow.addLine(
            to: CGPoint(
              x: center.x - side * radius * cos(angle) * sin(a), y: center.y + radius * cos(a)))
        }
        deep.withAlphaComponent(0.78).setFill()
        shadow.fill()
      }
      if scene.phase == "night" {
        for i in 1...82 {
          let x = CGFloat(i * 673 % 1080)
          let y = CGFloat(i * i * 53 % 340)
          if abs(x - 540) > 260 {
            cream.withAlphaComponent(0.65).setFill()
            c.fillEllipse(in: CGRect(x: x, y: y, width: 3, height: 3))
          }
        }
      }
      if scene.phase == "dawn" {
        let mist = cream.withAlphaComponent(0.36)
        gradient(
          c, [mist.withAlphaComponent(0), mist, mist.withAlphaComponent(0)], 0.27 * h, 0.58 * h)
      }
      if scene.thunder { gradient(c, [deep.withAlphaComponent(0.55), .clear], 0, h * 0.58) }
      let rain = 1 - progress
      for i in 1...185 {
        let x = CGFloat(i * 347 % 1080)
        let y = (CGFloat(i * i * 67) + progress * 2450).truncatingRemainder(dividingBy: h)
        c.setStrokeColor(cream.withAlphaComponent(0.45 * rain).cgColor)
        c.setLineWidth(1.5)
        c.move(to: CGPoint(x: x, y: y))
        c.addLine(to: CGPoint(x: x - 5, y: y + 26))
        c.strokePath()
        if i < 55 && scene.season != "light" {
          let snow = scene.season == "snow"
          (snow ? cream : UIColor.systemPink).withAlphaComponent(0.6).setFill()
          c.fillEllipse(in: CGRect(x: x, y: y, width: snow ? 5 : 13, height: 6))
        }
      }
      let water = h * 0.61
      if scene.symbol == "boat" {
        c.saveGState()
        c.translateBy(x: 692 + progress * 45, y: water - 42 + 5 * sin(progress * 4 * .pi))
        for (i, points) in [
          [-66, 0, -13, -34, 15, 0], [-66, 0, 62, -9, 37, 17], [-12, -34, 45, -8, 14, -1],
        ].enumerated() {
          cream.withAlphaComponent([0.84, 1, 0.64][i]).setFill()
          c.move(to: CGPoint(x: points[0], y: points[1]))
          for k in [2, 4] { c.addLine(to: CGPoint(x: points[k], y: points[k + 1])) }
          c.closePath()
          c.fillPath()
        }
        c.restoreGState()
      }
      if scene.symbol == "stone" || rain > 0 {
        for i in 0...3 {
          let r = 32 + CGFloat(i) * 47 + progress * 94
          c.setStrokeColor(
            cream.withAlphaComponent(
              (0.79 - CGFloat(i) * 0.14) * (scene.symbol == "stone" ? 1 : rain)
            ).cgColor)
          c.setLineWidth(3)
          c.strokeEllipse(
            in: CGRect(x: 540 - r, y: water - r * 0.18, width: r * 2, height: r * 0.36))
        }
      }
      if back {
        cream.withAlphaComponent(0.94).setFill()
        c.fill(canvas)
        c.setStrokeColor(deep.withAlphaComponent(0.25).cgColor)
        c.stroke(canvas.insetBy(dx: 37, dy: 37), width: 2)
      } else {
        gradient(c, [.clear, deep.withAlphaComponent(0.90)], h * 0.57, h)
      }
      func label(
        _ text: String, _ y: CGFloat, _ font: CGFloat, _ alignment: NSTextAlignment = .center,
        serif: Bool = true
      ) {
        let style = NSMutableParagraphStyle()
        style.alignment = alignment
        style.lineBreakMode = .byTruncatingTail
        let face =
          serif
          ? UIFont(name: "Georgia-Italic", size: font)
          : UIFont.systemFont(ofSize: font, weight: .medium)
        (text as NSString).draw(
          in: CGRect(x: 78, y: y, width: 924, height: font * 1.45),
          withAttributes: [
            .font: face ?? UIFont.systemFont(ofSize: font), .foregroundColor: color,
            .paragraphStyle: style,
          ])
      }
      let textY = back ? h * 0.47 : h - 327
      if !address.isEmpty { label(address, textY - 76, 39) }
      label(caption, textY, 48)
      if stamp {
        c.saveGState()
        c.translateBy(x: 811, y: 142)
        c.rotate(by: -0.12)
        color.withAlphaComponent(0.88).setStroke()
        if !back {
          deep.withAlphaComponent(0.56).setFill()
          c.fillEllipse(in: CGRect(x: -185, y: -69, width: 370, height: 138))
        }
        for n in [0, 8] {
          c.strokeEllipse(
            in: CGRect(x: -185 + n, y: -69 + n, width: 370 - 2 * n, height: 138 - 2 * n))
        }
        c.translateBy(x: -540, y: -18)
        label(scene.stamp, 0, 26, serif: false)
        c.restoreGState()
      }
      if brand { label("unrush.", h - 120, 34, .left) }
      c.setStrokeColor(color.cgColor)
      Self.drawInk(ink, in: CGRect(x: 605, y: h - 219, width: 385, height: 160), context: c)
    }
  }

  static func drawInk(_ paths: [[CGPoint]], in rect: CGRect, context c: CGContext) {
    // Fit the complete signature to its corner, keeping the pen's aspect ratio.
    let scale = min(rect.width / 385, rect.height / 160)
    let width = 385 * scale
    let height = 160 * scale
    c.setLineWidth(3.5 * scale)
    c.setLineCap(.round)
    c.setLineJoin(.round)
    for path in paths {
      guard let first = path.first else { continue }
      func point(_ p: CGPoint) -> CGPoint {
        CGPoint(x: rect.midX + (p.x - 0.5) * width, y: rect.midY + (p.y - 0.5) * height)
      }
      var previous = point(first)
      c.move(to: previous)
      for p in path.dropFirst() {
        let next = point(p)
        c.addQuadCurve(
          to: CGPoint(x: (previous.x + next.x) / 2, y: (previous.y + next.y) / 2), control: previous
        )
        previous = next
      }
      c.addLine(to: previous)
      c.strokePath()
    }
  }
  private func gradient(_ c: CGContext, _ colors: [UIColor], _ start: CGFloat, _ end: CGFloat) {
    if let g = CGGradient(
      colorsSpace: CGColorSpaceCreateDeviceRGB(), colors: colors.map { $0.cgColor } as CFArray,
      locations: nil)
    {
      c.drawLinearGradient(
        g, start: CGPoint(x: 0, y: start), end: CGPoint(x: 0, y: end), options: [])
    }
  }
}

extension PostcardArt {
  // One loop, with the same sides and ink as the still previews.
  func encode(to url: URL, gentle: Bool) async throws {
    var front = self
    front.back = false
    var reverse = self
    reverse.back = true
    guard let signed = reverse.image(width: 720).cgImage else { throw CocoaError(.fileWriteUnknown) }
    let replay = SignatureReplay(ink)
    let animateInk = !gentle && !ink.isEmpty
    reverse.ink = []
    let blank = animateInk ? reverse.image(width: 720).cgImage : nil
    let width = 720
    let height = story ? 1280 : 900
    let writer = try AVAssetWriter(outputURL: url, fileType: .mp4)
    writer.metadata = []
    let input = AVAssetWriterInput(
      mediaType: .video,
      outputSettings: [
        AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: width, AVVideoHeightKey: height,
      ])
    let adaptor = AVAssetWriterInputPixelBufferAdaptor(
      assetWriterInput: input,
      sourcePixelBufferAttributes: [
        kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA,
        kCVPixelBufferWidthKey as String: width, kCVPixelBufferHeightKey as String: height,
      ])
    guard writer.canAdd(input) else { throw CocoaError(.fileWriteUnknown) }
    writer.add(input)
    guard writer.startWriting() else { throw CocoaError(.fileWriteUnknown) }
    defer { if writer.status == .writing { writer.cancelWriting() } }
    writer.startSession(atSourceTime: .zero)
    guard let pool = adaptor.pixelBufferPool else { throw CocoaError(.fileWriteUnknown) }
    for frame in 0..<100 {
      try Task.checkCancellation()
      var waits = 0
      while !input.isReadyForMoreMediaData {
        guard writer.status == .writing, waits < 1000 else { throw CocoaError(.fileWriteUnknown) }
        waits += 1
        try await Task.sleep(nanoseconds: 10_000_000)
      }
      try autoreleasepool {
        var buffer: CVPixelBuffer?
        guard CVPixelBufferPoolCreatePixelBuffer(nil, pool, &buffer) == kCVReturnSuccess, let buffer
        else { throw CocoaError(.fileWriteUnknown) }
        CVPixelBufferLockBaseAddress(buffer, [])
        do {
          defer { CVPixelBufferUnlockBaseAddress(buffer, []) }
          let bits =
            CGBitmapInfo.byteOrder32Little.rawValue | CGImageAlphaInfo.premultipliedFirst.rawValue
          guard
            let ctx = CGContext(
              data: CVPixelBufferGetBaseAddress(buffer), width: width, height: height,
              bitsPerComponent: 8, bytesPerRow: CVPixelBufferGetBytesPerRow(buffer),
              space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: bits),
            let picture = front.image(min(1, CGFloat(frame) / 42), width: 720).cgImage
          else { throw CocoaError(.fileWriteUnknown) }
          let rect = CGRect(x: 0, y: 0, width: width, height: height)
          let f = CGFloat(frame)
          let turn = max(0, min(1, min((f - 40) / 16, (100 - f) / 12)))
          if gentle {
            ctx.draw(picture, in: rect)
            ctx.setAlpha(turn)
            ctx.draw(signed, in: rect)
          } else {
            let extent = max(0.004, abs(cos(.pi * turn)))
            ctx.setFillColor(CGColor(red: 0.025, green: 0.1, blue: 0.14, alpha: 1))
            ctx.fill(rect)
            let face = rect.insetBy(dx: rect.width * (1 - extent) / 2, dy: 0)
            if turn < 0.5 {
              ctx.draw(picture, in: face)
            } else if animateInk && frame < SignatureReplay.finish {
              if frame <= SignatureReplay.start, let blank {
                ctx.draw(blank, in: face)
              } else {
                reverse.ink = replay.visible(frame: frame)
                guard let writing = reverse.image(width: 720).cgImage else {
                  throw CocoaError(.fileWriteUnknown)
                }
                ctx.draw(writing, in: face)
              }
            } else {
              ctx.draw(signed, in: face)
            }
            ctx.setFillColor(CGColor(gray: 0, alpha: 0.36 * (1 - extent)))
            ctx.fill(face)
          }
          if frame > 94, let start = front.image(0, width: 720).cgImage {
            ctx.setAlpha(CGFloat(frame - 94) / 6)
            ctx.draw(start, in: rect)
          }
        }
        guard
          adaptor.append(buffer, withPresentationTime: CMTime(value: Int64(frame), timescale: 20))
        else { throw CocoaError(.fileWriteUnknown) }
      }
    }
    input.markAsFinished()
    writer.endSession(atSourceTime: CMTime(value: 5, timescale: 1))
    await writer.finishWriting()
    guard writer.status == .completed else { throw CocoaError(.fileWriteUnknown) }
  }
}
#endif

// The back settles at frame 56. Leave eight frames to read the completed card.
struct SignatureReplay {
  static let start = 56
  static let finish = 80
  private let strokes: [[CGPoint]]
  private let lengths: [[CGFloat]]
  private let total: CGFloat

  init(_ ink: [[CGPoint]]) {
    strokes = ink.filter { !$0.isEmpty }
    lengths = strokes.map { stroke in
      zip(stroke, stroke.dropFirst()).map { a, b in
        let dx: CGFloat = (b.x - a.x) * 385
        let dy: CGFloat = (b.y - a.y) * 160
        return (dx * dx + dy * dy).squareRoot()
      }
    }
    total = lengths.joined().reduce(0, +)
  }

  func visible(frame: Int) -> [[CGPoint]] {
    guard frame > Self.start else { return [] }
    guard frame < Self.finish, total > 0 else { return strokes }
    var remaining = total * CGFloat(frame - Self.start) / CGFloat(Self.finish - Self.start)
    var result: [[CGPoint]] = []
    for (stroke, distances) in zip(strokes, lengths) {
      var path = [stroke[0]]
      for (index, distance) in distances.enumerated() {
        let a = stroke[index]
        let b = stroke[index + 1]
        if remaining < distance {
          let t = remaining / distance
          path.append(CGPoint(x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y)))
          result.append(path)
          return result
        }
        remaining -= distance
        path.append(b)
      }
      result.append(path)
    }
    return result
  }
}
