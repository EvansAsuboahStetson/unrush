import ExpoModulesCore
import UIKit

// All coordinates are local to the artwork. Nothing is captured to disk.
final class PassageView: ExpoView {
  let onTrace = EventDispatcher()
  @objc private func track(_ gesture: UILongPressGestureRecognizer) {
    guard bounds.width > 0, bounds.height > 0 else { return }
    let point = gesture.location(in: self)
    let x = min(1, max(0, point.x / bounds.width))
    let y = min(1, max(0, point.y / bounds.height))
    let phase: String
    switch gesture.state {
    case .began: phase = "begin"
    case .changed: phase = "move"
    case .ended: phase = "end"
    default: phase = "cancel"
    }
    touchX = phase == "end" || phase == "cancel" ? -1 : x
    touchY = y
    onTrace(["phase": phase, "x": x, "y": y])
  }

  private var clock: Timer?
  private var start: TimeInterval = 0
  private var time: CGFloat = 0
  private var strokes: [[[Int]]] = []
  var scene = "" { didSet { setNeedsDisplay() } }
  var words = "" { didSet { setNeedsDisplay() } }
  var touchX = -1.0 { didSet { setNeedsDisplay() } }
  var touchY = -1.0 { didSet { setNeedsDisplay() } }
  var ink = "" {
    didSet {
      strokes = (try? JSONDecoder().decode([[[Int]]].self, from: Data(ink.utf8))) ?? []
      setNeedsDisplay()
    }
  }
  var motion = false { didSet { refresh() } }
  var released = false {
    didSet {
      if released != oldValue { start = CACurrentMediaTime() }
      refresh()
    }
  }

  required init(appContext: AppContext? = nil) {
    super.init(appContext: appContext)
    isOpaque = false
    backgroundColor = .clear
    contentMode = .redraw
    isUserInteractionEnabled = false
    let gesture = UILongPressGestureRecognizer(target: self, action: #selector(track(_:)))
    gesture.minimumPressDuration = 0
    gesture.allowableMovement = .greatestFiniteMagnitude
    addGestureRecognizer(gesture)
  }

  override func didMoveToWindow() {
    super.didMoveToWindow()
    refresh()
  }

  private func refresh() {
    clock?.invalidate()
    clock = nil
    time = released ? 1 : 0
    defer { setNeedsDisplay() }
    guard motion, window != nil, released, !UIAccessibility.isReduceMotionEnabled else { return }
    let tick = Timer(timeInterval: 1.0 / 40, repeats: true) { [weak self] timer in
      guard let self else {
        timer.invalidate()
        return
      }
      self.time = min(1, (CACurrentMediaTime() - self.start) / 3.3)
      self.setNeedsDisplay()
      if self.time >= 1 { timer.invalidate() }
    }
    time = min(1, (CACurrentMediaTime() - start) / 3.3)
    clock = tick
    RunLoop.main.add(tick, forMode: .common)
  }

  private let gold = UIColor(red: 1, green: 0.81, blue: 0.49, alpha: 1)
  private let ice = UIColor(red: 0.64, green: 0.95, blue: 1, alpha: 1)
  private let pearl = UIColor(red: 1, green: 0.97, blue: 0.87, alpha: 1)
  private func glow(_ c: CGContext, _ x: CGFloat, _ y: CGFloat, _ radius: CGFloat, _ color: UIColor)
  {
    let colors = [color.cgColor, color.withAlphaComponent(0).cgColor] as CFArray
    guard
      let gradient = CGGradient(
        colorsSpace: CGColorSpaceCreateDeviceRGB(), colors: colors, locations: nil)
    else { return }
    let center = CGPoint(x: x, y: y)
    c.drawRadialGradient(
      gradient, startCenter: center, startRadius: 0, endCenter: center, endRadius: radius,
      options: [])
  }
  private func polygon(_ points: [CGPoint], _ color: UIColor) {
    let path = UIBezierPath()
    for (i, p) in points.enumerated() {
      if i == 0 { path.move(to: p) } else { path.addLine(to: p) }
    }
    path.close()
    color.setFill()
    path.fill()
  }
  private func dot(_ x: CGFloat, _ y: CGFloat, _ r: CGFloat, _ color: UIColor) {
    color.setFill()
    UIBezierPath(ovalIn: CGRect(x: x - r, y: y - r, width: 2 * r, height: 2 * r)).fill()
  }

  private func trace(_ rect: CGRect, color: UIColor, width: CGFloat) {
    color.setStroke()
    for stroke in strokes {
      let line = UIBezierPath()
      line.lineWidth = width
      line.lineJoinStyle = .round
      line.lineCapStyle = .round
      for (index, p) in stroke.enumerated() where p.count == 2 {
        let x = rect.minX + rect.width * CGFloat(p[0]) / 1000
        let y = rect.minY + rect.height * CGFloat(p[1]) / 1000
        if index == 0 {
          line.move(to: CGPoint(x: x, y: y))
          line.addLine(to: CGPoint(x: x + 0.1, y: y))
        } else {
          line.addLine(to: CGPoint(x: x, y: y))
        }
      }
      line.stroke()
    }
  }

  override func draw(_ rect: CGRect) {
    guard let c = UIGraphicsGetCurrentContext(), bounds.width > 0, bounds.height > 0 else { return }
    c.clear(bounds)
    if scene == "ink" {
      c.setShadow(offset: .zero, blur: 6, color: gold.cgColor)
      trace(bounds, color: pearl, width: 2.5)
      return
    }
    let unit = min(bounds.width / 310, bounds.height / 250)
    c.translateBy(x: bounds.midX, y: bounds.midY)
    c.scaleBy(x: unit, y: unit)
    let t = time
    let p = t * t * (3 - 2 * t)
    let held = motion && touchX >= 0 && !released
    let dx: CGFloat = held ? (touchX - 0.5) * 100 : 0
    let dy: CGFloat = held ? (touchY - 0.5) * 85 : 0
    let warm = scene == "lantern" || scene == "boat"
    let light = warm ? gold : ice
    glow(c, 0, 0, 122, light.withAlphaComponent(0.16))
    for i in 0..<46 {
      let a = CGFloat(i) * 2.4
      let r = 21 + CGFloat((i * 47) % 116)
      let x = cos(a) * r
      let y = sin(a) * r * 0.78
      let drift = sin(t * .pi) * CGFloat((i % 5) + 1) * 8
      dot(
        x + drift * cos(a), y - drift, i % 6 == 0 ? 1.6 : 0.8,
        light.withAlphaComponent(0.45 + 0.4 * p))
    }
    c.saveGState()
    var labelColor = pearl
    var labelWidth: CGFloat = 103
    switch scene {
    case "stone":
      c.translateBy(x: 0, y: held ? 11 : -10 + 180 * p * p)
      c.setAlpha(1 - p * p)
      let stone = UIBezierPath()
      stone.move(to: CGPoint(x: -71, y: 9))
      stone.addCurve(
        to: CGPoint(x: 36, y: -51), controlPoint1: CGPoint(x: -66, y: -50),
        controlPoint2: CGPoint(x: -13, y: -69))
      stone.addCurve(
        to: CGPoint(x: 49, y: 41), controlPoint1: CGPoint(x: 65, y: -38),
        controlPoint2: CGPoint(x: 101, y: 21))
      stone.addCurve(
        to: CGPoint(x: -71, y: 9), controlPoint1: CGPoint(x: 0, y: 65),
        controlPoint2: CGPoint(x: -78, y: 48))
      UIColor(red: 0.05, green: 0.1, blue: 0.18, alpha: 1).setFill()
      stone.fill()
      ice.setStroke()
      stone.stroke()
      stone.addClip()
      glow(c, -25, -55, 100, ice.withAlphaComponent(0.68))
      for i in 0..<7 {
        let x = CGFloat(i * 23 - 70)
        c.move(to: CGPoint(x: x, y: -60))
        c.addLine(to: CGPoint(x: x - 8, y: -35))
        c.addLine(to: CGPoint(x: x + 6, y: -29))
        c.addLine(to: CGPoint(x: x - 1, y: -19))
        c.setStrokeColor(gold.withAlphaComponent(held ? 1 : 0.55).cgColor)
        c.strokePath()
      }
    case "knot":
      for j in 0..<5 {
        let path = UIBezierPath()
        for i in 0...220 {
          let u = CGFloat(i) / 220
          let a = u * 2 * CGFloat.pi
          let b = CGFloat(j) * 0.21
          let x = (68 * sin(3 * a + b) + dx * sin(a)) * (1 - p) + (u - 0.5) * 275 * p
          let y =
            (67 * cos(2 * a + b) + dy * cos(a)) * (1 - p) + p
            * (22 * sin(a + b * 2) + CGFloat(j * 8 - 24))
          let point = CGPoint(x: x, y: y)
          if i == 0 { path.move(to: point) } else { path.addLine(to: point) }
          if i % 22 == 0 { dot(x, y, 1.6, pearl) }
        }
        let color = j % 2 == 0 ? gold : ice
        c.setShadow(offset: .zero, blur: 5, color: color.cgColor)
        color.withAlphaComponent(0.8 - 0.56 * p).setStroke()
        path.stroke()
      }
      c.setShadow(offset: .zero, blur: 0, color: nil)
      if !words.isEmpty || !strokes.isEmpty {
        glow(c, 0, 0, 62, UIColor.black.withAlphaComponent(0.8 * (1 - p)))
      }
    case "rain":
      labelWidth = 188
      glow(c, 0, 0, 150, ice.withAlphaComponent(0.24 * (1 - p)))
      for i in 0..<84 {
        let x = CGFloat((i * 73) % 290 - 145)
        let y = CGFloat((i * 43) % 210 - 105) + p * CGFloat(230 + (i % 6) * 32)
        if held && abs(x - dx * 3) < 38 { continue }
        let r = CGFloat(i % 4 + 1)
        dot(x, y, r, ice.withAlphaComponent(0.32))
        dot(x - r * 0.25, y - r * 0.4, r * 0.36, pearl)
        c.setStrokeColor(ice.withAlphaComponent(0.34).cgColor)
        c.move(to: CGPoint(x: x, y: y))
        c.addLine(to: CGPoint(x: x, y: y - 28 * p))
        c.strokePath()
      }
      c.translateBy(x: 0, y: p * 86)
    case "boat":
      c.translateBy(x: dx + 98 * p, y: 32 - 89 * p + sin(p * 13) * 5)
      c.scaleBy(x: 1 - 0.78 * p, y: 1 - 0.78 * p)
      let fold = min(1, p * 4)
      let peak = CGPoint(x: 0, y: -46 - 22 * fold)
      let left = CGPoint(x: -94, y: -13 - 10 * fold)
      let right = CGPoint(x: 94, y: -13 - 10 * fold)
      let l = CGPoint(x: -55, y: 32)
      let r = CGPoint(x: 55, y: 32)
      polygon([l, peak, r], pearl)
      polygon([peak, CGPoint(x: 10, y: 20), r], gold)
      polygon(
        [left, l, r, right, CGPoint(x: 0, y: 10)],
        UIColor(red: 0.86, green: 0.57, blue: 0.32, alpha: 1))
      polygon([left, l, CGPoint(x: 0, y: 10)], gold)
      polygon([right, r, l], pearl)
      c.translateBy(x: 0, y: 16)
      labelColor = .black
      labelWidth = 80
    default:
      c.translateBy(x: dx * 0.4, y: dy * 0.6 - 104 * p)
      c.scaleBy(x: 1 - p * 0.94, y: 1 - p * 0.94)
      glow(c, 0, 0, 129, gold.withAlphaComponent(0.64))
      let shell = UIBezierPath(
        roundedRect: CGRect(x: -48, y: -65, width: 96, height: 120), cornerRadius: 30)
      UIColor(red: 0.99, green: 0.47, blue: 0.18, alpha: 0.88).setFill()
      shell.fill()
      gold.setStroke()
      shell.stroke()
      for y in stride(from: CGFloat(-48), through: 43, by: 12) {
        let band = UIBezierPath(ovalIn: CGRect(x: -47, y: y, width: 94, height: 10))
        gold.withAlphaComponent(0.46).setStroke()
        band.stroke()
      }
      glow(c, 0, 10, 60, pearl)
      glow(c, 0, 56, 27, gold)
      labelColor = .black
      labelWidth = 78
    }
    c.setAlpha(max(0, 1 - 2 * p))
    c.setShadow(offset: .zero, blur: 2, color: UIColor.clear.cgColor)
    trace(
      CGRect(
        x: -labelWidth / 2, y: words.isEmpty ? -17 : -23, width: labelWidth,
        height: words.isEmpty ? 34 : 22), color: labelColor, width: 1.6)
    let style = NSMutableParagraphStyle()
    style.alignment = .center
    style.lineBreakMode = .byTruncatingTail
    (words as NSString).draw(
      in: CGRect(x: -labelWidth / 2, y: strokes.isEmpty ? -9 : 1, width: labelWidth, height: 20),
      withAttributes: [
        .font: UIFont(name: "Georgia-Italic", size: 14) ?? UIFont.systemFont(ofSize: 14),
        .foregroundColor: labelColor, .paragraphStyle: style,
      ])
    c.restoreGState()
    if scene == "stone" || scene == "boat" {
      for i in 0..<5 {
        let radius = 32 + CGFloat(i * 16) + 45 * p
        let y = 70 + CGFloat(i * 6) - (scene == "boat" ? 92 * p : 0)
        let x = scene == "boat" ? 98 * p : 0
        let wave = UIBezierPath(
          ovalIn: CGRect(x: x - radius, y: y, width: radius * 2, height: 8 + 15 * p))
        light.withAlphaComponent(0.62 - CGFloat(i) * 0.1).setStroke()
        wave.stroke()
      }
    }
  }
}
