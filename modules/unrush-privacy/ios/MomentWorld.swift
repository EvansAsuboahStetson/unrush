import UIKit

// A world lives only as long as its canvas. The exercise timer supplies progress;
// local time here is decorative and stops when the canvas is paused or hidden.
final class MomentWorld {
  var progress: CGFloat = 0
  var still = false
  var timed = false
  var elapsed: CGFloat = 0
  var point = CGPoint.zero
  var touching = false
  var ripples: [(CGPoint, CGFloat)] = []
  var turn: CGFloat = 0
  var focus: CGFloat = 0
  var picked = -1
  var chord = false
  var taps = 0
  var orbs = [
    CGPoint(x: -92, y: -40), CGPoint(x: 18, y: -78), CGPoint(x: 98, y: 4), CGPoint(x: 5, y: 60),
    CGPoint(x: -94, y: 65),
  ]
  let gold = UIColor(red: 1, green: 0.77, blue: 0.39, alpha: 1)
  let mint = UIColor(red: 0.43, green: 1, blue: 0.88, alpha: 1)
  let sky = UIColor(red: 0.52, green: 0.81, blue: 1, alpha: 1)
  let rose = UIColor(red: 1, green: 0.55, blue: 0.69, alpha: 1)
  let lilac = UIColor(red: 0.78, green: 0.65, blue: 1, alpha: 1)
  let ivory = UIColor(red: 1, green: 0.96, blue: 0.82, alpha: 1)
  let dark = UIColor(red: 0.025, green: 0.066, blue: 0.15, alpha: 1)
  var palette: [UIColor] { [sky, mint, gold, lilac, rose, ivory] }
  func scale(_ rect: CGRect) -> CGFloat { max(0.01, min(rect.width / 320, rect.height / 268)) }
  func distance(_ a: CGPoint, _ b: CGPoint) -> CGFloat { hypot(a.x - b.x, a.y - b.y) }
  func local(_ p: CGPoint, _ bounds: CGRect) -> CGPoint {
    let unit = scale(bounds)
    return CGPoint(
      x: min(145, max(-145, (p.x - bounds.midX) / unit)),
      y: min(115, max(-115, (p.y - bounds.midY) / unit)))
  }
  func touch(_ id: String, _ p: CGPoint, _ phase: String) {
    let begin = phase == "begin"
    if begin {
      picked = -1
      chord = false
      if id == "sounds" {
        picked = orbs.indices.min { distance(p, orbs[$0]) < distance(p, orbs[$1]) } ?? 0
        if distance(p, orbs[picked]) > 48 { picked = -1 }
      }
    }
    if id == "warm-drink" && !begin && touching {
      let a = atan2(p.y + 22, p.x) - atan2(point.y + 22, point.x)
      turn += atan2(sin(a), cos(a))
    }
    touching = phase == "begin" || phase == "move"
    if phase == "cancel" { return }
    if id == "sounds" && picked >= 0 && phase == "move" && !still {
      orbs[picked] = CGPoint(x: min(126, max(-126, p.x)), y: min(100, max(-100, p.y)))
      chord = orbs.indices.contains {
        $0 != picked && $0 != 4 && distance(orbs[picked], orbs[$0]) < 78
      }
    }
    point = p
    if begin || (phase == "move" && distance(p, ripples.last?.0 ?? .zero) > 12) {
      ripples.append((p, elapsed))
      if ripples.count > 12 { ripples.removeFirst() }
    }
    if phase == "end" { taps += 1 }
  }
  func pulse(_ id: String, _ index: Int) {
    taps = index
    point = CGPoint(x: sin(CGFloat(index) * 2.1) * 78, y: cos(CGFloat(index)) * 35)
    if id == "sounds" {
      picked = (index - 1) % 5
      point = orbs[picked]
      chord = false
    }
    if id == "light" { focus = focus > 0.5 ? 0 : 1 }
    turn += 0.87
    ripples = [(point, elapsed)]
  }
  private func path(
    _ points: [CGPoint], _ color: UIColor, _ width: CGFloat = 1, _ fill: Bool = false
  ) {
    let line = UIBezierPath()
    line.lineCapStyle = .round
    line.lineJoinStyle = .round
    for (i, p) in points.enumerated() {
      if i == 0 { line.move(to: p) } else { line.addLine(to: p) }
    }
    if fill {
      color.setFill()
      line.close()
      line.fill()
    } else {
      color.setStroke()
      line.lineWidth = width
      line.stroke()
    }
  }
  private func oval(
    _ x: CGFloat, _ y: CGFloat, _ w: CGFloat, _ h: CGFloat, _ color: UIColor, _ stroke: CGFloat = 0
  ) {
    let shape = UIBezierPath(ovalIn: CGRect(x: x - w, y: y - h, width: w * 2, height: h * 2))
    if stroke > 0 {
      shape.lineWidth = stroke
      color.setStroke()
      shape.stroke()
    } else {
      color.setFill()
      shape.fill()
    }
  }
  private func glow(_ c: CGContext, _ x: CGFloat, _ y: CGFloat, _ r: CGFloat, _ color: UIColor) {
    guard
      let g = CGGradient(
        colorsSpace: CGColorSpaceCreateDeviceRGB(),
        colors: [color.cgColor, color.withAlphaComponent(0).cgColor] as CFArray, locations: nil)
    else { return }
    let p = CGPoint(x: x, y: y)
    c.drawRadialGradient(g, startCenter: p, startRadius: 0, endCenter: p, endRadius: r, options: [])
  }
  private func star(_ x: CGFloat, _ y: CGFloat, _ r: CGFloat, _ color: UIColor) {
    let points = (0..<8).map { i -> CGPoint in
      let a = CGFloat(i) * CGFloat.pi / 4
      let radius = i % 2 == 0 ? r : r * 0.21
      return CGPoint(x: x + radius * cos(a), y: y + radius * sin(a) * 1.36)
    }
    path(points, color, 1, true)
  }
  func draw(_ c: CGContext, _ bounds: CGRect, _ scene: String) {
    let mini = scene.hasPrefix("object:")
    let id = String(scene.split(separator: ":").last ?? "")
    let s = scale(bounds) * (mini ? 1.16 : 1)
    c.translateBy(x: bounds.midX, y: bounds.midY)
    c.scaleBy(x: s, y: s)
    let t = still ? 0 : elapsed
    let p = still ? (progress >= 1 ? 1 : 0.55) : progress
    let tint: UIColor
    switch id {
    case "warm-drink": tint = gold
    case "sky": tint = sky
    case "texture": tint = mint
    case "sounds": tint = lilac
    case "light": tint = rose
    default: tint = gold
    }
    if !mini {
      glow(c, 0, 0, 193, dark.withAlphaComponent(0.88))
      glow(c, 0, 0, 135, tint.withAlphaComponent(0.19))
      for i in 0..<58 {
        let a = CGFloat(i) * 2.4
        let r = CGFloat(32 + (i * 47) % 130)
        let x = r * cos(a)
        let y = r * sin(a) * 0.76 + sin(a + t * 0.42) * 3
        star(x, y, i % 9 == 0 ? 3 : 1.1, ivory.withAlphaComponent(0.45 + 0.28 * sin(a + t)))
      }
    }
    c.saveGState()
    if !mini { c.translateBy(x: 0, y: 3 * sin(t * 0.9)) }
    if id.hasPrefix("quiet.") {
      together(c, id, t)
    } else {
      switch id {
      case "warm-drink": cup(c, p, t)
      case "sky": clouds(c, p, t)
      case "texture": garden(c, p, t, mini)
      case "sounds": orchestra(c, p, t)
      case "light": prism(c, p, t)
      default: forest(c, p, t, mini)
      }
    }
    c.restoreGState()
    if id.hasPrefix("quiet.eclipse.") && !trails.isEmpty { cometPaths(c, bounds, s, t) }
    if !mini {
      if timed && id != "sky" {
        let phase = still ? 0.5 : progress
        let x = 280 * phase - 140
        let y = -100 - 19 * sin(phase * .pi)
        glow(c, x, y, 23, ivory.withAlphaComponent(0.55))
        oval(x, y, 8, 8, ivory)
        oval(x + 3, y - 2, 7, 7, dark)
      }
      for (center, born) in ripples.suffix(4) {
        let u = min(1, (elapsed - born) / 1.5)
        if !still && u < 1 {
          oval(
            center.x, center.y, 8 + u * 52, 5 + u * 33, ivory.withAlphaComponent((1 - u) * 0.7), 1.2
          )
        }
      }
      if still && taps > 0 { star(point.x, point.y, 7, ivory) }
    }
  }
  private func cup(_ c: CGContext, _ p: CGFloat, _ t: CGFloat) {
    oval(0, 82, 104, 13, sky.withAlphaComponent(0.4), 1)
    oval(0, 82, 82, 9, gold.withAlphaComponent(0.65), 1)
    oval(88, 9, 34, 29, ivory, 10)
    let bowl = UIBezierPath()
    bowl.move(to: CGPoint(x: -89, y: -24))
    bowl.addCurve(
      to: CGPoint(x: 89, y: -24), controlPoint1: CGPoint(x: -83, y: 110),
      controlPoint2: CGPoint(x: 83, y: 110))
    bowl.close()
    c.saveGState()
    bowl.addClip()
    let shades = [
      sky.withAlphaComponent(0.7), ivory, UIColor.white,
      UIColor(red: 0.49, green: 0.6, blue: 0.7, alpha: 1), ivory,
    ]
    if let g = CGGradient(
      colorsSpace: CGColorSpaceCreateDeviceRGB(), colors: shades.map { $0.cgColor } as CFArray,
      locations: nil)
    {
      c.drawLinearGradient(g, start: CGPoint(x: -90, y: 0), end: CGPoint(x: 90, y: 0), options: [])
    }
    oval(0, -15, 86, 31, gold, 2)
    for i in -5...5 { star(CGFloat(i) * 13, 36 - CGFloat(i * i) * 0.5, 3, gold) }
    c.restoreGState()
    oval(0, -24, 90, 35, ivory)
    oval(0, -24, 85, 31, dark)
    c.saveGState()
    c.translateBy(x: 0, y: -24)
    c.scaleBy(x: 1, y: 0.36)
    glow(c, 0, 0, 80, lilac.withAlphaComponent(0.72))
    let phase = 2 * CGFloat.pi * p + turn
    for i in 0..<270 {
      let r = CGFloat(i % 90) * 0.87
      let a = phase + r * 0.079 + CGFloat(i / 90) * 2.094 + 0.2 * sin(CGFloat(i) * 43)
      let size = 0.7 + CGFloat(i % 5) * 0.29
      oval(cos(a) * r, sin(a) * r, size, size * 1.65, i % 2 == 0 ? sky : ivory)
    }
    glow(c, 0, 0, 22, ivory)
    c.restoreGState()
    star(76 * cos(phase), -24 + 26 * sin(phase), 7, gold)
    for j in 0..<3 {
      var steam: [CGPoint] = []
      for i in 0...38 {
        let u = CGFloat(i) / 38
        let x = CGFloat(j - 1) * 23 + sin(7 * u + t + CGFloat(j)) * 11
        let y = -47 - 66 * u
        steam.append(CGPoint(x: x, y: y))
        if i % 12 == 0 { star(x, y, 2.6, ivory) }
      }
      path(steam, ivory.withAlphaComponent(0.4), 1)
    }
  }
  private func clouds(_ c: CGContext, _ p: CGFloat, _ t: CGFloat) {
    let x = -107 + 214 * p
    let y = 10 - 80 * sin(p * .pi)
    glow(c, x, y, 68, ivory.withAlphaComponent(0.72))
    oval(x, y, 26, 26, ivory)
    for i in 0..<14 {
      let u = CGFloat(i)
      oval(
        x + sin(u * 8) * 13, y + cos(u * 11) * 14, 2 + u / 4, 1 + u / 5,
        gold.withAlphaComponent(0.22))
    }
    let open = touching ? abs(point.x) * 0.5 : CGFloat(taps % 3) * 15
    for i in 0..<3 {
      let dir: CGFloat = i % 2 == 0 ? 1 : -1
      let cx = (CGFloat(i) - 1) * 85 + dir * open + 7 * sin(t * 0.35 + CGFloat(i))
      let cy = [CGFloat(22), 62, -24][i]
      c.saveGState()
      c.translateBy(x: cx, y: cy)
      // Inverted floating crags, with an illuminated cloud shelf.
      path(
        [
          CGPoint(x: -55, y: 0), CGPoint(x: -21, y: 46), CGPoint(x: -8, y: 24),
          CGPoint(x: 6, y: 61), CGPoint(x: 54, y: 0),
        ], dark, 1, true)
      path(
        [CGPoint(x: -11, y: 3), CGPoint(x: 6, y: 61), CGPoint(x: 27, y: 6)],
        sky.withAlphaComponent(0.4), 1, true)
      for k in 0..<15 {
        let f = CGFloat(k)
        let px = cos(f * 2.4) * 44
        let py = sin(f * 2.4) * 10 - 8
        glow(c, px, py, 31, sky.withAlphaComponent(0.56))
        oval(px, py, 18, 11, ivory.withAlphaComponent(0.29))
      }
      if touching && i == 1 {
        glow(c, 0, -21, 38, gold)
        star(0, -21, 11, ivory)
      }
      c.restoreGState()
    }
    for i in 0..<16 {
      let h = CGFloat(i)
      oval(0, -122 + 1.75 * h, 138 - 6 * h, 4, sky.withAlphaComponent(0.32 - h * 0.018), 0.8)
    }
  }
  private func garden(_ c: CGContext, _ p: CGFloat, _ t: CGFloat, _ mini: Bool) {
    for i in 0..<(mini ? 70 : 340) {
      let x = CGFloat((i * 89) % 291 - 145)
      let y = CGFloat(33 + (i * 61) % 76)
      let length = CGFloat(31 + (i * 47) % 104)
      var wind = sin(x * 0.038 + t * 1.25) * 12
      for (touch, birth) in ripples.suffix(8) where elapsed - birth < 2 {
        let d = x - touch.x
        wind += max(0, 1 - abs(d) / 46) * (d < 0 ? -13 : 13) * (1 - (elapsed - birth) / 2)
      }
      let top = CGPoint(x: x + wind, y: y - length)
      let blade = UIBezierPath()
      blade.move(to: CGPoint(x: x, y: y))
      blade.addQuadCurve(to: top, controlPoint: CGPoint(x: x - 6, y: y - length * 0.5))
      blade.lineWidth = 0.9
      mint.withAlphaComponent(0.18 + CGFloat(i % 7) * 0.05).setStroke()
      blade.stroke()
      oval(top.x, top.y, 1.2, 1.7, i % 3 == 0 ? gold : mint)
    }
    for i in 0..<9 {
      let x = CGFloat(i - 4) * 30
      let y = CGFloat((i * 41) % 83 - 78)
      let bloom = mini ? 1 : min(1, max(0, (p * 10 - CGFloat((i + 5) % 9)) * 1.7))
      path([CGPoint(x: x - 8, y: 82), CGPoint(x: x, y: y)], mint.withAlphaComponent(0.6), 1.2)
      if bloom > 0 {
        c.saveGState()
        c.translateBy(x: x, y: y)
        c.scaleBy(x: bloom, y: bloom)
        glow(c, 0, 0, 34, rose.withAlphaComponent(0.45))
        for _ in 0..<8 {
          oval(0, -9, 3.7, 10, ivory.withAlphaComponent(0.75))
          c.rotate(by: .pi / 4)
        }
        oval(0, 0, 5, 5, gold)
        c.restoreGState()
      } else {
        oval(x, y, 3, 6, gold)
      }
    }
  }
  private func orchestra(_ c: CGContext, _ p: CGFloat, _ t: CGFloat) {
    let colors = [sky, ivory, gold, lilac, dark]
    let stars = (0..<20).map { i -> CGPoint in
      let a = CGFloat(i) * 0.31416
      return CGPoint(x: 137 * cos(a), y: 113 * sin(a))
    }
    let lit = min(20, Int(20 * p))
    if lit > 0 { path(Array(stars.prefix(lit)) + [stars[lit % 20]], gold, 1.2) }
    for (i, s) in stars.enumerated() { star(s.x, s.y, i < lit ? 4 : 1.4, i < lit ? gold : sky) }
    for i in orbs.indices {
      let pos = orbs[i]
      let color = colors[i]
      let r: CGFloat = i == picked ? 32 : 25
      let x = pos.x
      let y = pos.y + sin(t + CGFloat(i)) * 4
      if i == picked && chord {
        for j in 0..<4 where j != i && distance(pos, orbs[j]) < 78 {
          path([pos, orbs[j]], ivory, 2)
        }
      }
      glow(c, x, y, r * 1.75, color.withAlphaComponent(0.55))
      oval(x, y, r, r, i == 4 ? dark : color.withAlphaComponent(0.22))
      oval(x, y, r, r, ivory.withAlphaComponent(0.9), 1)
      glow(c, x - 9, y - 11, 14, ivory.withAlphaComponent(0.55))
      oval(x - 9, y - 12, 4, 2.5, ivory)
      oval(x, y + 6, r - 3, r * 0.28, color.withAlphaComponent(0.75), 1)
      if i == 4 { path([CGPoint(x: x - 6, y: y), CGPoint(x: x + 6, y: y)], ivory, 2) }
    }
  }
  private func prism(_ c: CGContext, _ p: CGFloat, _ t: CGFloat) {
    let sun = CGPoint(x: -131 + 262 * p, y: -65 - 35 * sin(p * .pi))
    glow(c, sun.x, sun.y, 45, gold)
    oval(sun.x, sun.y, 14, 14, ivory)
    let x = point.x * 0.48
    let y = point.y * 0.4
    let center = CGPoint(x: x, y: y)
    path([sun, center], ivory.withAlphaComponent(0.35), 10)
    path([sun, center], ivory, 2)
    for (j, color) in [rose, gold, ivory, mint, sky, lilac].enumerated() {
      let beam = UIBezierPath()
      beam.move(to: center)
      let end = CGPoint(x: (CGFloat(j) - 2.5) * 60 * (1 - focus), y: 109)
      let offset = sin(t + CGFloat(j) * 0.4) * 29
      beam.addCurve(
        to: end, controlPoint1: CGPoint(x: x + offset, y: y + 51),
        controlPoint2: CGPoint(x: end.x - offset, y: 65))
      beam.lineWidth = 9
      color.withAlphaComponent(0.23).setStroke()
      beam.stroke()
      beam.lineWidth = 2.5
      color.setStroke()
      beam.stroke()
      glow(c, end.x, end.y, 21, color.withAlphaComponent(0.6))
    }
    let a = CGPoint(x: x, y: y - 64)
    let b = CGPoint(x: x - 59, y: y + 37)
    let d = CGPoint(x: x + 59, y: y + 37)
    path([a, b, center], sky.withAlphaComponent(0.76), 1, true)
    path([a, d, center], lilac.withAlphaComponent(0.7), 1, true)
    path([b, d, center], mint.withAlphaComponent(0.6), 1, true)
    path([a, b, d, a, center, b], ivory, 1.6)
    glow(c, x, y, 26, ivory)
    star(x, y, 11, ivory)
  }
  private func forest(_ c: CGContext, _ p: CGFloat, _ t: CGFloat, _ mini: Bool) {
    let growth = mini ? 0.76 : p
    let moonY = -75 + 12 * sin(t * 0.24)
    glow(c, 31, moonY, 61, gold.withAlphaComponent(0.5))
    oval(31, moonY, 20, 20, ivory)
    func branch(
      _ start: CGPoint, _ length: CGFloat, _ angle: CGFloat, _ depth: Int, _ amount: CGFloat
    ) {
      guard amount > 0 else { return }
      let l = length * min(1, amount)
      let end = CGPoint(x: start.x + sin(angle) * l, y: start.y - cos(angle) * l)
      path([start, end], gold.withAlphaComponent(0.78), CGFloat(depth) * 0.85 + 0.6)
      if depth > 0 {
        branch(end, length * 0.74, angle - 0.46, depth - 1, amount - 0.76)
        branch(end, length * 0.76, angle + 0.52, depth - 1, amount - 0.81)
      } else {
        let r = 2.4 + sin(t + angle * 6)
        oval(end.x, end.y, r, r * 1.6, angle > 0 ? rose : mint)
        if abs(angle) < 0.5 { star(end.x, end.y, 4, ivory) }
      }
    }
    for i in -2...2 {
      let v = CGFloat(i)
      let h: CGFloat = i == 0 ? 59 : 40
      branch(CGPoint(x: v * 59, y: 85 - abs(v) * 6), h, v * 0.08, 6, growth * 8 - abs(v) * 0.95)
    }
    oval(0, 86, 128, 14, mint.withAlphaComponent(0.6), 1)
    glow(c, 0, 76, 41, gold.withAlphaComponent(0.84))
    oval(0, 76, 7, 12, ivory)
    if p < 0.15 && !mini { star(0, 54, 8, gold) }
  }
  // Only palette indices and chosen objects reach the canvas. No member identifiers or names.
  private func together(_ c: CGContext, _ id: String, _ t: CGFloat) {
    let fields = id.split(separator: ".").map(String.init)
    guard fields.count >= 3 else { return }
    let kind = fields[1]
    let members = fields.dropFirst(2).map { Array($0.utf8) }
    func tint(_ data: [UInt8]) -> UIColor { palette[Int(data.first ?? 0) % 6] }
    func sphere(_ x: CGFloat, _ y: CGFloat, _ r: CGFloat, _ color: UIColor) {
      glow(c, x, y, r * 3.5, color.withAlphaComponent(0.55))
      oval(x, y, r, r, dark)
      oval(x, y, r, r, color.withAlphaComponent(0.32))
      oval(x, y, r, r, color, 1.3)
      glow(c, x - r * 0.28, y - r * 0.25, r * 0.95, color)
      star(x - r * 0.24, y - r * 0.29, r * 0.4, ivory)
      oval(x, y, r * 1.6, r * 0.33, color.withAlphaComponent(0.63), 0.7)
    }
    if kind == "eclipse" {
      let u = still ? 1 : min(1, t / 2.5)
      let separation = 12 + 64 * (1 + cos(u * .pi)) * 0.5
      let first = tint(members[0])
      let second = tint(members.last ?? [])
      glow(c, 0, 0, 149, gold.withAlphaComponent(0.75))
      for i in 0..<124 {
        let a = CGFloat(i) * 2.4 + t * 0.07
        let r = 52 + CGFloat((i * 67) % 64) + 6 * sin(t + a)
        let p = CGPoint(x: cos(a) * r, y: sin(a) * r)
        path([p, CGPoint(x: p.x * 1.17, y: p.y * 1.17)], ivory.withAlphaComponent(0.24), 0.8)
      }
      oval(-separation, 0, 52, 52, first)
      glow(c, -separation, 0, 75, ivory)
      oval(separation, 0, 53, 53, dark)
      oval(separation, 0, 53, 53, second, 1.5)
      star(0, -51, 11 + 2 * sin(t), ivory)
      for i in 0..<4 {
        let r = 80 + CGFloat(i) * 15
        oval(0, 0, r, r, gold.withAlphaComponent(0.26), 0.6)
      }
      return
    }
    if kind == "thread" || kind == "waiting" {
      let linked = kind == "thread"
      for side in [-1.0, 1.0] {
        let x = CGFloat(side) * 91
        let y = CGFloat(side) * (-18 + 6 * sin(t))
        sphere(x, y, 23, tint(side < 0 ? members[0] : members.last ?? []))
      }
      for strand in 0..<3 {
        var line: [CGPoint] = []
        let end = still ? 80 : Int(min(1, t / 1.45) * 80)
        for n in 0...end {
          let u = CGFloat(n) / 80
          let y =
            (2 * u - 1) * (-18 + 6 * sin(t)) + sin(u * .pi)
            * (20 * sin(t * 0.8 + CGFloat(strand) * 0.35 + u * 4))
          let x = -91 + 182 * u
          line.append(CGPoint(x: x, y: y))
          if linked && (n + strand * 7) % 18 == 0 { star(x, y, 3, gold) }
        }
        if linked {
          path(line, gold.withAlphaComponent(0.16), 6)
          path(line, ivory.withAlphaComponent(0.84), 0.9)
        }
      }
      return
    }
    let lift = 4 * sin(t * 0.65)
    c.translateBy(x: 0, y: lift)
    glow(c, 0, 29, 140, mint.withAlphaComponent(0.26))
    for i in 0..<24 {
      let x = CGFloat(i) * 10 - 115
      let depth = 23 + (1 - abs(x) / 120) * (36 + 32 * sin(CGFloat(i) * 5))
      path(
        [CGPoint(x: x - 9, y: 21), CGPoint(x: x + 7, y: 22), CGPoint(x: x * 0.68, y: depth + 24)],
        (i % 2 == 0 ? dark : sky.withAlphaComponent(0.23)), 1, true)
    }
    oval(0, 20, 122, 25, dark)
    oval(0, 20, 122, 25, mint.withAlphaComponent(0.34))
    oval(0, 20, 122, 25, mint, 1.2)
    for i in 0..<8 {
      oval(0, 20, CGFloat(110 - i * 10), CGFloat(22 - i * 2), sky.withAlphaComponent(0.25), 0.7)
    }
    for k in 0..<46 {
      let f = CGFloat(k)
      let x = sin(f * 6.5) * 98
      let y = 22 + cos(f * 1.3) * 10
      let h = 6 + CGFloat(k % 9)
      path(
        [CGPoint(x: x, y: y), CGPoint(x: x + 3 * sin(t + f), y: y - h)],
        mint.withAlphaComponent(0.7), 1)
      oval(x + 3 * sin(t + f), y - h, 1, 1, ivory)
    }
    for (i, data) in members.enumerated() {
      let count = CGFloat(members.count)
      let a = (CGFloat(i) + 0.5) / count
      let x = (a - 0.5) * 238
      let y = -42 - 38 * sin(a * .pi) + 5 * sin(t + CGFloat(i))
      sphere(x, y, count > 4 ? 11 : 15, tint(data))
      if data.count < 2 || data[1] == 48 { continue }
      let h = 5 + 7 * sin(t * 0.6 + CGFloat(i))
      switch data[1] {
      case 49:
        glow(c, x, h - 18, 28, gold)
        oval(x, h - 18, 8, 11, gold)
        oval(x, h - 18, 3, 7, ivory)
        oval(x, h - 29, 5, 2, dark)
        oval(x, h - 7, 5, 2, dark)
      case 50:
        path([CGPoint(x: x, y: 22), CGPoint(x: x, y: -10)], mint, 1.5)
        for j in 0..<7 {
          let angle = CGFloat(j) * 0.8976
          oval(x + cos(angle) * 6, -10 + sin(angle) * 6, 4, 4, rose)
        }
        oval(x, -10, 4, 4, ivory)
      default:
        glow(c, x, 10, 26, lilac)
        path(
          [
            CGPoint(x: x, y: -5), CGPoint(x: x + 10, y: 12), CGPoint(x: x, y: 23),
            CGPoint(x: x - 10, y: 12),
          ], ivory, 1, true)
      }
    }
    for i in 0..<6 {
      oval(0, 111 + CGFloat(i) * 3, 40 + CGFloat(i) * 13, 3, sky.withAlphaComponent(0.3), 0.6)
    }
  }
  // Transient points use the full view, so a fingertip and its comet coincide.
  var trails: [[Double]] = []
  private func cometPaths(_ c: CGContext, _ bounds: CGRect, _ scale: CGFloat, _ time: CGFloat) {
    let now = Date().timeIntervalSince1970 * 1000
    var tips = [CGPoint?](repeating: nil, count: 2)
    var lastTime = [Double](repeating: 0, count: 2)
    let colors = [gold, mint]
    c.saveGState()
    c.setBlendMode(.screen)
    c.setLineCap(.round)
    for (index, mark) in trails.suffix(400).enumerated() where mark.count == 5 {
      let side = mark[0] == 0 ? 0 : 1
      let age = CGFloat(max(0, now - mark[4])) / 8000
      guard age < 1 else { continue }
      let color = colors[side]
      let strength: CGFloat = still ? 1 : min(1, (1 - age) * 2.2)
      let point = CGPoint(
        x: (mark[1] / 1000 - 0.5) * bounds.width / scale,
        y: (mark[2] / 1000 - 0.5) * bounds.height / scale)
      if let last = tips[side], mark[3] == 0 && mark[4] - lastTime[side] < 550 {
        let line = [last, point]
        path(line, color.withAlphaComponent(0.13 * strength), 13)
        path(line, color.withAlphaComponent(0.45 * strength), 5)
        path(line, ivory.withAlphaComponent(0.94 * strength), 1.6)
        if index % 3 == 0 {
          let phase = CGFloat(index) * 2.399 + time * 0.63
          let spread = still ? 6 : 6 + 13 * age
          star(
            point.x + cos(phase) * spread, point.y + sin(phase) * spread, 1.9,
            color.withAlphaComponent(0.9 * strength))
        }
      } else {
        glow(c, point.x, point.y, 22, color.withAlphaComponent(0.8 * strength))
        star(point.x, point.y, 6, ivory.withAlphaComponent(strength))
      }
      tips[side] = point
      lastTime[side] = mark[4]
    }
    for side in 0...1 {
      guard let p = tips[side] else { continue }
      let brightness = still ? 1 : min(1, max(0, (8000 - (now - lastTime[side])) / 2500))
      glow(c, p.x, p.y, 31, colors[side].withAlphaComponent(0.9 * brightness))
      star(p.x, p.y, 6 + sin(time * 2), ivory.withAlphaComponent(brightness))
    }
    if let a = tips[0], let b = tips[1], distance(a, b) < 65 && now - lastTime.min()! < 1800 {
      let x = (a.x + b.x) / 2
      let y = (a.y + b.y) / 2
      glow(c, x, y, 45, lilac.withAlphaComponent(0.5))
      for i in 0..<9 {
        let angle = CGFloat(i) * 0.698 + time * 0.55
        star(x + cos(angle) * 23, y + sin(angle) * 23, 2.6, ivory)
      }
    }
    c.restoreGState()
  }
}
