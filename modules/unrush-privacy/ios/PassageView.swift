import ExpoModulesCore
import UIKit
import MetalKit
import CoreMotion

// All coordinates are local to the artwork. Nothing is captured to disk.
private final class PrismGestures: NSObject, UIGestureRecognizerDelegate {
  func gestureRecognizer(_ gestureRecognizer: UIGestureRecognizer,
    shouldRecognizeSimultaneouslyWith otherGestureRecognizer: UIGestureRecognizer) -> Bool {
    gestureRecognizer.view === otherGestureRecognizer.view
  }
}
final class PassageView: ExpoView {
  private let prismGestures = PrismGestures()
  var timedWorld = false { didSet { world.timed = timedWorld; setNeedsDisplay() } }
  let onPosture = EventDispatcher()
  private var sensor: CMMotionManager?
  var watchPosture = false { didSet { updatePosture() } }

  private func updatePosture() {
    guard watchPosture, window != nil else {
      sensor?.stopAccelerometerUpdates()
      sensor = nil
      return
    }
    guard sensor == nil else { return }
    let manager = CMMotionManager()
    guard manager.isAccelerometerAvailable else { return }
    sensor = manager
    manager.accelerometerUpdateInterval = 0.1
    var down = false
    var stable = 0
    manager.startAccelerometerUpdates(to: .main) { [weak self, weak manager] sample, _ in
      guard let self, let manager, self.sensor === manager, let sample,
        UIApplication.shared.applicationState == .active else { return }
      let z = sample.acceleration.z
      stable = (down ? z < 0.35 : z > 0.8) ? stable + 1 : 0
      if stable >= 3 {
        down.toggle()
        stable = 0
        self.onPosture(["down": down])
      }
    }
  }
  let onTrace = EventDispatcher()
  let world = MomentWorld()
  private var worldID: String? { scene.hasPrefix("world:") ? String(scene.dropFirst(6)) : nil }
  var worldProgress = 0.0 {
    didSet {
      world.progress = worldProgress
      setNeedsDisplay()
    }
  }
  var worldStill = false {
    didSet {
      world.still = worldStill
      setNeedsDisplay()
    }
  }
  var pulse = 0 {
    didSet {
      if let id = worldID, pulse > 0, pulse != oldValue {
        world.pulse(id, pulse)
        setNeedsDisplay()
      }
    }
  }
  private lazy var pinch = UIPinchGestureRecognizer(target: self, action: #selector(focusLight(_:)))
  @objc private func focusLight(_ gesture: UIPinchGestureRecognizer) {
    if gesture.state == .began { gesture.scale = 1 - world.focus * 0.7 }
    world.focus = min(1, max(0, (1 - gesture.scale) / 0.7))
    setNeedsDisplay()
  }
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
    if let id = worldID {
      world.touch(id, world.local(point, bounds), phase)
      setNeedsDisplay()
      onTrace(["phase": phase, "x": x, "y": y, "orb": world.picked, "near": world.chord])
      return
    }
    if phase == "begin" || phase == "move" {
      water?.disturb(CGPoint(x: x, y: y), time: tide, began: phase == "begin")
    }
    touchX = phase == "end" || phase == "cancel" ? -1 : x
    touchY = y
    onTrace(["phase": phase, "x": x, "y": y])
  }

  var liveWater = false { didSet { if oldValue != liveWater { refresh() } } }
  private var water: LakeSurface?
  private var overlay: PaperOverlay?

  private func updateWater() {
    guard isBoat, liveWater, motion, window != nil, !UIAccessibility.isReduceMotionEnabled else {
      overlay?.removeFromSuperview()
      overlay = nil
      water?.layer.removeFromSuperlayer()
      water = nil
      return
    }
    if let water {
      water.layer.isOpaque = scene != "boat:home"
      return
    }
    guard let surface = LakeSurface() else { return }
    surface.layer.isOpaque = scene != "boat:home"
    water = surface
    layer.addSublayer(surface.layer)
    let paper = PaperOverlay(frame: bounds)
    paper.backgroundColor = .clear
    paper.isOpaque = false
    paper.isUserInteractionEnabled = false
    paper.contentMode = .redraw
    paper.paint = { [weak self] context in self?.drawBoat(context) }
    overlay = paper
    addSubview(paper)
    setNeedsLayout()
  }

  override func layoutSubviews() {
    super.layoutSubviews()
    guard let water else { return }
    CATransaction.begin()
    CATransaction.setDisableActions(true)
    water.layer.frame = bounds
    let resolution = min(contentScaleFactor, 2)
    water.layer.drawableSize = CGSize(width: bounds.width * resolution, height: bounds.height * resolution)
    overlay?.frame = bounds
    CATransaction.commit()
  }

  private var clock: Timer?
  private var start: TimeInterval = 0
  private var isBoat: Bool { scene == "boat" || scene.hasPrefix("boat:") }
  private var paper: UIImage?
  var paperURI = "" {
    didSet {
      guard oldValue != paperURI else { return }
      paper = nil
      // Resolve only the bundled paper material. No remote image loading.
      if let url = URL(string: paperURI), url.isFileURL,
         url.lastPathComponent == "washi.jpg",
         url.standardizedFileURL.path.hasPrefix(Bundle.main.bundlePath + "/") {
        paper = UIImage(contentsOfFile: url.path)
      }
      setNeedsDisplay()
    }
  }
  private var tide: CGFloat = 0
  private var homeElapsed: TimeInterval = 0
  private static let homeRestAfter: TimeInterval = 12
  private var time: CGFloat = 0
  private var strokes: [[[Int]]] = []
  var practice = 0 { didSet { setNeedsDisplay() } }
  var scene = "" {
    didSet {
      if oldValue != scene && scene == "boat:home" {
        homeElapsed = 0
        tide = 0
      }
      pinch.isEnabled = scene == "world:light"
      refresh()
    }
  }
  var words = "" { didSet { droplets.removeAll(); setNeedsDisplay() } }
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
    pinch.isEnabled = false
    pinch.delegate = prismGestures
    addGestureRecognizer(pinch)
  }

  override func didMoveToWindow() {
    super.didMoveToWindow()
    updatePosture()
    refresh()
  }

  private func refresh() {
    clock?.invalidate()
    clock = nil
    updateWater()
    time = released ? 1 : 0
    defer { setNeedsDisplay() }
    guard motion, window != nil, !UIAccessibility.isReduceMotionEnabled else { return }
    if isBoat {
      let home = scene == "boat:home"
      if home && homeElapsed >= Self.homeRestAfter {
        // A reattached layer needs a still frame, never a new animation loop.
        overlay?.setNeedsDisplay()
        return
      }
      let duration = scene == "boat" ? 3.3 : 2.1
      var previous = CACurrentMediaTime()
      let tick = Timer(timeInterval: 1.0 / 30, repeats: true) { [weak self] timer in
        guard let self, !UIAccessibility.isReduceMotionEnabled else {
          timer.invalidate()
          return
        }
        let now = CACurrentMediaTime()
        let delta = now - previous
        if home {
          // Integrate a linear slowdown over the last four seconds. Both the
          // shader and paper use this clock and retain the final frame.
          self.homeElapsed = min(Self.homeRestAfter, self.homeElapsed + delta)
          let easing = max(0, self.homeElapsed - (Self.homeRestAfter - 4))
          self.tide = self.homeElapsed - easing * easing / 8
          if self.homeElapsed >= Self.homeRestAfter { timer.invalidate() }
        } else {
          self.tide += min(delta, 0.1)
        }
        previous = now
        self.time = self.released ? min(1, (CACurrentMediaTime() - self.start) / duration) : 0
        if let overlay = self.overlay { overlay.setNeedsDisplay() }
        else { self.setNeedsDisplay() }
        if self.time >= 1 && self.water == nil { timer.invalidate() }
      }
      time = released ? min(1, (CACurrentMediaTime() - start) / duration) : 0
      clock = tick
      RunLoop.main.add(tick, forMode: .common)
      return
    }
    if worldID != nil || scene == "underwater" {
      let tick = Timer(timeInterval: 1.0 / 24, repeats: true) { [weak self] timer in
        guard let self else {
          timer.invalidate()
          return
        }
        if self.scene == "underwater" {
          self.tide += 1.0 / 24
        } else {
          self.world.elapsed += 1.0 / 24
        }
        self.setNeedsDisplay()
      }
      clock = tick
      RunLoop.main.add(tick, forMode: .common)
      return
    }
    let seconds = scene == "notice-word" ? 4.8 : 3.3
    guard released else { return }
    let tick = Timer(timeInterval: 1.0 / 40, repeats: true) { [weak self] timer in
      guard let self else {
        timer.invalidate()
        return
      }
      self.time = min(1, (CACurrentMediaTime() - self.start) / seconds)
      self.setNeedsDisplay()
      if self.time >= 1 { timer.invalidate() }
    }
    time = min(1, (CACurrentMediaTime() - start) / seconds)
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

  private func underwater(_ c: CGContext) {
    let w = bounds.width, h = bounds.height, t = tide
    let clear = UIColor.clear.cgColor
    let sun = UIColor(red: 1, green: 0.95, blue: 0.67, alpha: 0.12)
    let sky = CGColorSpaceCreateDeviceRGB()
    if let beam = CGGradient(colorsSpace: sky, colors: [clear, sun.cgColor, clear] as CFArray, locations: [0,0.5,1]) {
      c.saveGState()
      c.setBlendMode(.screen)
      c.translateBy(x: w * 0.87, y: 0)
      for i in 0..<7 {
        let f = CGFloat(i)
        c.saveGState()
        c.rotate(by: 0.15 + f * 0.115 + 0.055 * sin(t * 0.44 + f))
        let span = w * (0.08 + 0.05 * cos(f * 4))
        c.setAlpha(0.62 + 0.35 * sin(f + t * 0.74))
        c.drawLinearGradient(beam,start:CGPoint(x:-span,y:0),end:CGPoint(x:span,y:0),options:[])
        c.restoreGState()
      }
      c.restoreGState()
    }
    for i in 0..<42 {
      let f = CGFloat(i)
      let x = (f * 0.618).truncatingRemainder(dividingBy: 1)
      let y = (f * 0.371 + t * (0.012 + x * 0.014)).truncatingRemainder(dividingBy: 1)
      dot(w*x + 9*sin(t*0.5+f),h*(1-y),0.4+x,pearl.withAlphaComponent(0.36 * sin(.pi*y)))
    }
    for i in 0..<8 {
      let f = CGFloat(i), near = i < 3
      let course = (t * (near ? 0.043 : 0.028) + 0.41 + f * 0.086).truncatingRemainder(dividingBy: 1)
      let x = (near ? course : 1-course) * (w+120) - 60
      let y = h * (near ? 0.54 : 0.445) + 19*cos(f*4.1+t*0.65)
      let size = (near ? 1.0 : 0.56) + 0.12*cos(f*2)
      c.saveGState()
      c.translateBy(x:x,y:y)
      c.scaleBy(x:near ? size : -size,y:size)
      c.rotate(by:0.13*sin(f+t*0.67))
      c.setAlpha(near ? 0.94 : 0.58)
      let flick = 4 * sin(t*5.8+f)
      let fin = UIColor(red:0.95,green:0.67,blue:0.28,alpha:0.78)
      polygon([CGPoint(x:-14,y:0),CGPoint(x:-29,y:flick-8),CGPoint(x:-25,y:flick),CGPoint(x:-29,y:flick+8)],fin)
      polygon([CGPoint(x:-10,y:-4),CGPoint(x:-8,y:-11),CGPoint(x:4,y:-5)],fin)
      let side = UIBezierPath()
      side.move(to:CGPoint(x:-19,y:0))
      side.addCurve(to:CGPoint(x:20,y:0),controlPoint1:CGPoint(x:-5,y:-8),controlPoint2:CGPoint(x:10,y:-12))
      side.addCurve(to:CGPoint(x:-19,y:0),controlPoint1:CGPoint(x:9,y:12),controlPoint2:CGPoint(x:-4,y:6))
      side.addClip()
      let colors = [UIColor(red:0.04,green:0.18,blue:0.19,alpha:1).cgColor, gold.cgColor, pearl.cgColor]
      if let scales = CGGradient(colorsSpace:sky,colors:colors as CFArray,locations:[0,0.66,1]) {
        c.drawLinearGradient(scales,start:CGPoint(x:0,y:-7),end:CGPoint(x:0,y:7),options:[.drawsBeforeStartLocation,.drawsAfterEndLocation])
      }
      polygon([CGPoint(x:5,y:0),CGPoint(x:-5,y:5),CGPoint(x:-4,y:1)],fin)
      dot(13,-1,1.8,.black)
      dot(13.6,-1.5,0.6,pearl)
      c.restoreGState()
    }
    for point in strokes.flatMap({$0}) where point.count == 2 {
      let x = CGFloat(point[0])/1000, y = CGFloat(point[1])/1000
      let r = (10 + 27*(y-0.6)) * (1+0.13*sin(x*99))
      c.saveGState()
      c.translateBy(x:w*x,y:h*y)
      glow(c,0,0,r*2.4,gold.withAlphaComponent(0.34+0.12*sin(t+x*20)))
      c.rotate(by:0.25*cos(39*x))
      c.scaleBy(x:1,y:0.62)
      let rect = CGRect(x:-r,y:-r,width:2*r,height:2*r)
      c.setShadow(offset:CGSize(width:-2,height:4),blur:4,color:UIColor.black.cgColor)
      c.fillEllipse(in:rect)
      c.setShadow(offset:.zero,blur:0,color:nil)
      c.addEllipse(in:rect)
      c.clip()
      let shades = [pearl.cgColor,gold.cgColor,UIColor.brown.cgColor,UIColor.black.cgColor]
      if let stone = CGGradient(colorsSpace:sky,colors:shades as CFArray,locations:[0,0.32,0.7,1]) {
        c.drawRadialGradient(stone,startCenter:CGPoint(x:r*0.3,y:-r*0.6),startRadius:0,endCenter:.zero,endRadius:r*1.1,options:[])
      }
      c.restoreGState()
    }
    let shade = UIColor(red:0,green:0.07,blue:0.11,alpha:0.82)
    if let veil = CGGradient(colorsSpace:sky,colors:[shade.cgColor,clear] as CFArray,locations:[0,1]) {
      c.drawLinearGradient(veil,start:.zero,end:CGPoint(x:0,y:h*0.36),options:[])
    }
  }

  // A transient alpha mask keeps the falling points inside the actual glyphs.
  private var droplets: [CGPoint] = []
  private func dissolve(_ c: CGContext) {
    guard !words.isEmpty else { return }
    let w = 360, h = 80
    if droplets.isEmpty {
      guard let bitmap = CGContext(data: nil, width: w, height: h, bitsPerComponent: 8,
        bytesPerRow: w, space: CGColorSpaceCreateDeviceGray(), bitmapInfo: CGImageAlphaInfo.none.rawValue),
        let data = bitmap.data?.assumingMemoryBound(to: UInt8.self) else { return }
      bitmap.translateBy(x: 0, y: CGFloat(h))
      bitmap.scaleBy(x: 1, y: -1)
      UIGraphicsPushContext(bitmap)
      let font = UIFont(name: "Georgia-Italic", size: 48) ?? .italicSystemFont(ofSize: 48)
      let line = words as NSString
      let width = line.size(withAttributes: [.font: font]).width
      let scaled = font.withSize(48 * min(1, 338 / max(1, width)))
      let size = line.size(withAttributes: [.font: scaled])
      line.draw(at: CGPoint(x: (360-size.width)/2, y: (80-size.height)/2),
        withAttributes: [.font: scaled, .foregroundColor: UIColor.white])
      UIGraphicsPopContext()
      for i in 0..<(w*h) where data[i] > 60 {
        droplets.append(CGPoint(x: i % w, y: i / w))
      }
    }
    c.scaleBy(x: bounds.width/360, y: bounds.height/760)
    let tint = [world.gold, world.sky, world.rose, world.mint, world.gold][min(4,max(0,practice))]
    let t = time * 4.8
    UIColor(red: 1,green: 0.96,blue: 0.83,alpha: 1).setFill()
    var falling = [CGRect]()
    for (i,p) in droplets.enumerated() {
      let seed = CGFloat(i * 73 % 179)/179
      let u = min(1,max(0,(t-0.85-p.x*0.002-seed*0.75)/1.5))
      if u >= 1 { continue }
      let y = 227 + p.y
      let box = CGRect(x: p.x + sin(u*6+seed*19)*u*39,
        y: y+(399+seed*30-y)*u*u, width: 1.25, height: 1.25)
      if u == 0 { c.fill(box) } else { falling.append(box) }
    }
    tint.setFill()
    c.fill(falling)
    for j in 0..<7 {
      let u = min(1,max(0,(t-2.05-CGFloat(j)*0.17)/1.58))
      tint.withAlphaComponent((1-u)*0.85).setStroke()
      c.strokeEllipse(in: CGRect(x: 96+CGFloat(j)*28-u*118, y: 401+CGFloat(j%3)*9-u*16,
        width: 236*u, height: 32*u))
    }
  }
  override func draw(_ rect: CGRect) {
    guard let c = UIGraphicsGetCurrentContext(), bounds.width > 0, bounds.height > 0 else { return }
    c.clear(bounds)
    if scene == "notice-word" { dissolve(c); return }
    if worldID != nil || scene.hasPrefix("object:") {
      world.draw(c, bounds, scene)
      return
    }
    if scene == "underwater" { underwater(c); return }
    if scene == "minnows" {
      for i in 0..<3 {
        c.saveGState()
        c.translateBy(x: 18 + CGFloat(i)*24, y: i == 1 ? 18 : 32 + CGFloat(i)*4)
        c.rotate(by: CGFloat(i-1)*0.16)
        let fish = UIBezierPath()
        fish.move(to:CGPoint(x:-11,y:3))
        fish.addCurve(to:CGPoint(x:9,y:0),controlPoint1:CGPoint(x:-3,y:-2),controlPoint2:CGPoint(x:4,y:6))
        fish.addCurve(to:CGPoint(x:-11,y:-3),controlPoint1:CGPoint(x:6,y:-6),controlPoint2:CGPoint(x:-3,y:2))
        fish.addLine(to:CGPoint(x:-8,y:0))
        fish.close()
        UIColor(red:0.98,green:0.82,blue:0.55,alpha:0.6).setFill()
        fish.fill()
        c.restoreGState()
      }
      return
    }
    if scene == "shore" {
      // Feather the water into the full-screen lake instead of drawing a second horizon.
      c.saveGState()
      c.translateBy(x: bounds.midX,y: bounds.midY)
      c.scaleBy(x: bounds.width/2,y: bounds.height/2)
      let bed = UIColor(red:0.012,green:0.085,blue:0.11,alpha:0.8)
      if let g = CGGradient(colorsSpace:nil,colors:[bed.cgColor,bed.withAlphaComponent(0).cgColor] as CFArray,locations:[0.2,1]) {
        c.drawRadialGradient(g,startCenter:.zero,startRadius:0,endCenter:.zero,endRadius:1,options:[])
      }
      c.restoreGState()
      let occupied = strokes.first?.count ?? 0
      for i in 0..<min(4,occupied/4) {
        c.saveGState()
        c.translateBy(x: bounds.width * (0.12 + CGFloat(i)*0.23),y:24+12*sin(CGFloat(i)*17))
        c.scaleBy(x:1,y:0.49)
        c.setShadow(offset:CGSize(width:0,height:4),blur:6,color:UIColor.black.cgColor)
        c.setFillColor(UIColor(red:0.15,green:0.35,blue:0.29,alpha:0.92).cgColor)
        c.fillEllipse(in:CGRect(x:-19,y:-15,width:38,height:30))
        c.setShadow(offset:.zero,blur:0,color:nil)
        for j in 0..<11 {
          c.rotate(by: .pi*2/11)
          c.setFillColor(UIColor(red:1,green:0.87,blue:0.79,alpha:0.76).cgColor)
          c.fillEllipse(in:CGRect(x:-2,y:-12,width:4,height:13))
        }
        c.setFillColor(gold.cgColor)
        c.fillEllipse(in:CGRect(x:-3,y:-3,width:6,height:6))
        c.restoreGState()
      }
      for dot in strokes.flatMap({$0}).sorted(by: { ($0.last ?? 0) < ($1.last ?? 0) }) where dot.count == 2 {
        let x = CGFloat(dot[0])/1000, y = CGFloat(dot[1])/1000
        let r = (6 + 14*y) * (0.8 + 0.25 * sin(x * 172))
        c.saveGState()
        c.translateBy(x: x*bounds.width,y: y*bounds.height)
        c.setLineWidth(0.65)
        for k in 1...3 {
          let a = r * (1 + CGFloat(k)*0.55)
          c.setStrokeColor(gold.withAlphaComponent(0.26/CGFloat(k)).cgColor)
          c.strokeEllipse(in:CGRect(x:-a,y:-a*0.26,width:a*2,height:a*0.52))
        }
        c.rotate(by: 0.33*cos(43*x))
        c.scaleBy(x:1,y:0.55+0.12*sin(y*34))
        let frame = CGRect(x:-r,y:-r,width:2*r,height:2*r)
        c.setShadow(offset: CGSize(width:2,height:4),blur:5,color:UIColor.black.withAlphaComponent(0.7).cgColor)
        c.setFillColor(UIColor.black.cgColor)
        c.fillEllipse(in:frame)
        c.addEllipse(in:frame)
        c.clip()
        let light = UIColor(hue: x > 0.55 ? 0.09 : 0.51,saturation:0.2,brightness:0.9,alpha:1)
        let colors = [light.cgColor,UIColor(white:0.32,alpha:1).cgColor,UIColor(white:0.08,alpha:1).cgColor]
        if let g = CGGradient(colorsSpace:nil,colors:colors as CFArray,locations:[0,0.55,1]) {
          c.drawRadialGradient(g,startCenter:CGPoint(x:-0.3*r,y:-0.6*r),startRadius:0,
            endCenter:.zero,endRadius:r,options:[.drawsAfterEndLocation])
        }
        c.restoreGState()
      }
      return
    }
    if scene == "ink" {
      c.setShadow(offset: .zero, blur: 6, color: gold.cgColor)
      trace(bounds, color: pearl, width: 2.5)
      return
    }
    if isBoat {
      if overlay == nil { drawBoat(c) }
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
    let step = CGFloat(practice)
    if scene == "stone" && released {
      c.setAlpha(max(0, 1 - p))
      if p >= 1 { return }
    }
    let warm = scene == "lantern"
    let light = warm ? gold : ice
    glow(c, 0, 0, 122, light.withAlphaComponent(0.16 + step * 0.055))
    // An elliptical trail passes behind the object and opens out on release.
    c.saveGState()
    c.rotate(by: -0.26 + 0.35 * p)
    let radius = 107 + 28 * p
    for i in 0..<3 {
      let r = radius + CGFloat(i) * 5
      let orbit = UIBezierPath(
        arcCenter: .zero, radius: r, startAngle: 0.2, endAngle: 5.7, clockwise: true)
      orbit.apply(CGAffineTransform(scaleX: 1, y: 0.55))
      light.withAlphaComponent(0.17 - CGFloat(i) * 0.04).setStroke()
      orbit.lineWidth = 0.6
      orbit.stroke()
    }
    let angle = 3.6 + p * 4.6 + step * 0.67
    let starX = radius * cos(angle)
    let starY = 0.55 * radius * sin(angle)
    glow(c, starX, starY, 14, pearl.withAlphaComponent(0.7))
    dot(starX, starY, 2.2, pearl)
    c.restoreGState()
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
      if let mineral = CGGradient(
        colorsSpace: CGColorSpaceCreateDeviceRGB(),
        colors: [UIColor(red: 0.74, green: 0.71, blue: 0.64, alpha: 1).cgColor,
                 UIColor(red: 0.31, green: 0.35, blue: 0.39, alpha: 1).cgColor,
                 UIColor(red: 0.04, green: 0.09, blue: 0.14, alpha: 1).cgColor] as CFArray,
        locations: [0, 0.45, 1]) {
        c.drawRadialGradient(mineral, startCenter: CGPoint(x: -22, y: -53), startRadius: 0,
          endCenter: CGPoint(x: -22, y: -53), endRadius: 110, options: [.drawsAfterEndLocation])
      }
      if held || practice == 2 {
        c.saveGState()
        c.setShadow(offset: .zero, blur: 7, color: gold.cgColor)
        c.setStrokeColor(gold.cgColor)
        c.setLineWidth(1.3)
        c.addLines(between: [CGPoint(x: -30,y: -56),CGPoint(x: -8,y: -19),
                             CGPoint(x: -14,y: -6),CGPoint(x: 20,y: 54)])
        c.addLines(between: [CGPoint(x: -14,y: -6),CGPoint(x: -42,y: 4),CGPoint(x: -58,y: 35)])
        c.addLines(between: [CGPoint(x: -8,y: -19),CGPoint(x: 24,y: -28),CGPoint(x: 38,y: -49)])
        c.strokePath()
        c.restoreGState()
      }
      glow(c, -25, -55, 100, ice.withAlphaComponent(0.68))
      glow(c, 44, 47, 65, gold.withAlphaComponent(0.34))
      for i in 0..<420 {
        let x = CGFloat((i * 113) % 151) - 75
        let y = CGFloat((i * 89) % 123) - 61 + sin(x * 0.15) * 3
        dot(x, y, CGFloat(1 + i % 4) * 0.23, (i % 2 == 0 ? ice : gold).withAlphaComponent(0.17))
      }
    case "knot":
      let loosen = max(p, practice == 2 ? 0.43 : 0)
      for j in 0..<5 {
        let path = UIBezierPath()
        for i in 0...220 {
          let u = CGFloat(i) / 220
          let a = u * 2 * CGFloat.pi
          let b = CGFloat(j) * 0.31 + 0.16 * sin(5 * a)
          let x = (68 * sin(3 * a + b) + dx * sin(a)) * (1 - loosen) + (u - 0.5) * 275 * loosen
          let y =
            (67 * cos(2 * a + b) + dy * cos(a)) * (1 - loosen) + loosen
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
        if practice == 2 && hypot(x + 28, y) < 64 { continue }
        let r = CGFloat(i % 4 + 1)
        dot(x + 0.6, y + 1, r * 1.14, UIColor.black.withAlphaComponent(0.27))
        dot(x, y, r, ice.withAlphaComponent(0.32))
        let edge = UIBezierPath(
          arcCenter: CGPoint(x: x, y: y), radius: r * 0.82, startAngle: 0.24, endAngle: 2.1,
          clockwise: true)
        ice.withAlphaComponent(0.84).setStroke()
        edge.lineWidth = 0.65
        edge.stroke()
        dot(x - r * 0.25, y - r * 0.4, r * 0.36, pearl)
        c.setStrokeColor(ice.withAlphaComponent(0.34).cgColor)
        c.move(to: CGPoint(x: x, y: y))
        c.addLine(to: CGPoint(x: x, y: y - 28 * p))
        c.strokePath()
      }
      c.translateBy(x: 0, y: p * 86)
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
      c.saveGState()
      shell.addClip()
      for i in -3...3 {
        let x = CGFloat(i) * 11
        let rib = UIBezierPath()
        rib.move(to: CGPoint(x: x * 0.75, y: -65))
        rib.addCurve(
          to: CGPoint(x: x * 0.7, y: 55), controlPoint1: CGPoint(x: x * 1.45, y: -38),
          controlPoint2: CGPoint(x: x * 1.45, y: 32))
        pearl.withAlphaComponent(0.45).setStroke()
        rib.stroke()
      }
      glow(c, 0, 10, 60 + step * 14, pearl)
      c.restoreGState()
      for y in [-65, 54] {
        let rim = UIBezierPath(ovalIn: CGRect(x: -19, y: CGFloat(y) - 3, width: 38, height: 6))
        gold.setStroke()
        rim.stroke()
      }
      for i in 0..<18 {
        let a = CGFloat(i) * 2.41
        let drift = CGFloat(i % 6) * 8
        dot(sin(a) * (49 + drift), cos(a) * 78 + 30 * p, 1.1, gold)
      }
      glow(c, 0, 56, 27, gold)
      labelColor = .black
      labelWidth = 78
    }
    if scene == "stone" { washLabel(c) }
    c.setAlpha(max(0, 1 - 2 * p) * (scene == "stone" ? 1-worldProgress : 1))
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
    if scene == "stone" {
      for i in 0..<5 {
        let radius = 32 + CGFloat(i * 16) + 45 * p
        let y = 70 + CGFloat(i * 6)
        let wave = UIBezierPath(
          ovalIn: CGRect(x: -radius, y: y, width: radius * 2, height: 8 + 15 * p))
        light.withAlphaComponent(0.62 - CGFloat(i) * 0.1).setStroke()
        wave.stroke()
      }
    }
  }
}

private extension PassageView {
  // The keel is the origin. Project each fold from the same hull so the inside
  // and outside edges move past one another as the boat turns.
  func foldedHull(_ c: CGContext, angle: CGFloat, swell: CGFloat, heel: CGFloat) {
    let fold: CGFloat = practice == 1 ? 0.28 : practice == 2 ? 0.68 : 1
    func point(_ x: CGFloat, _ height: CGFloat, _ depth: CGFloat) -> CGPoint {
      let h = height * cos(heel) - depth * sin(heel)
      let z = depth * cos(heel) + height * sin(heel)
      let d = z * cos(angle) - x * sin(angle)
      let perspective = 580 / (580 - d)
      return CGPoint(x: (x * cos(angle) + z * sin(angle)) * perspective,
                     y: (d * 0.26 - h + x * swell) * perspective)
    }
    func face(_ vertices: [CGPoint], _ top: Int, _ bottom: Int) {
      func paper(_ rgb: Int) -> CGColor {
        UIColor(red: CGFloat(rgb >> 16) / 255, green: CGFloat((rgb >> 8) & 255) / 255,
                blue: CGFloat(rgb & 255) / 255, alpha: 1).cgColor
      }
      let path = UIBezierPath()
      path.move(to: vertices[0])
      for v in vertices.dropFirst() { path.addLine(to: v) }
      path.close()
      let box = path.bounds
      c.saveGState()
      path.addClip()
      if let shade = CGGradient(colorsSpace: CGColorSpaceCreateDeviceRGB(),
                                colors: [paper(top), paper(bottom)] as CFArray, locations: nil) {
        c.drawLinearGradient(shade, start: CGPoint(x: box.midX, y: box.minY),
          end: CGPoint(x: box.midX, y: box.maxY), options: [])
      }
      if let paper = self.paper {
        // Keep fibers attached to the first edge of each projected face.
        let edge = vertices[1]
        c.translateBy(x: vertices[0].x, y: vertices[0].y)
        c.rotate(by: atan2(edge.y - vertices[0].y, edge.x - vertices[0].x))
        paper.draw(in: CGRect(x: -140, y: -140, width: 300, height: 300),
                   blendMode: .multiply, alpha: 0.84)
      }
      c.restoreGState()
      c.setStrokeColor(pearl.withAlphaComponent(0.55).cgColor)
      path.lineWidth = 0.65
      path.stroke()
    }
    let bow = point(109, 49 * fold, 0)
    let stern = point(-109, 49 * fold, 0)
    let far = point(0, 28, -35)
    let near = point(0, 28, 35)
    let peak = point(0, 86 * fold, 0)
    let ridge = point(0, 9, 29)
    let left = point(-62, 2, 0)
    let right = point(62, 2, 0)
    let keel = point(0, 4, 19)
    face([stern, far, left], 0xeed5af, 0x765439)
    face([far, bow, right], 0xffe4ac, 0xb77642)
    face([left, peak, ridge], 0xfffdf4, 0xe6b577)
    face([peak, right, ridge], 0xffc696, 0x633832)
    face([stern, near, keel, left], 0xfff9dc, 0xdba96f)
    face([stern, left, keel], 0xf5b77f, 0x854e3b)
    face([near, bow, right, keel], 0xfffef3, 0xffcb90)
    face([bow, right, keel], 0xffdbab, 0x946653)
  }

  private func washLabel(_ c: CGContext) {
    guard !words.isEmpty || !strokes.isEmpty, worldProgress > 0, worldProgress < 1 else { return }
    let amount = CGFloat(worldProgress)
    let pigment = scene == "stone" ? UIColor.white : UIColor.darkText
    c.setShadow(offset:CGSize(width:0,height:amount*5),blur:amount*8,color:pigment.cgColor)
    c.setFillColor(pigment.withAlphaComponent(0.35 * sin(amount * .pi)).cgColor)
    for i in 0..<17 {
      let phase = (amount * 2 + CGFloat(i)*0.41).truncatingRemainder(dividingBy:1)
      c.fillEllipse(in:CGRect(x:sin(CGFloat(i)*17)*30,y:phase*16,width:1.6,height:2+phase*5))
    }
  }

  func drawBoat(_ c: CGContext) {
    let p = time * time * (3 - 2 * time)
    let away = scene == "boat" || scene == "boat:time"
    let dock = scene == "boat:ready"
    let lift = scene == "boat:lighter"
    let sink = scene == "boat:letGo"
    let arrival = scene == "boat:home" && motion ? pow(max(0, 1 - tide / 3.8), 3) : 0
    let distance: CGFloat = away ? p : arrival * 0.48
    let size = min(bounds.width / 328, bounds.height / (scene == "boat" ? 200 : 166))
    // A tap disturbs the lake without pulling the hull to the finger.
    let drag = water == nil && motion && touchX >= 0 && !released ? (touchX - 0.5) * 78 : 0
    let x = drag + (away ? 99 * p : dock ? -51 * p : -88 * arrival) + 4 * sin(tide * 0.78)
    let stillY = -distance * 62 + (dock ? 13 * p : 0)
    let px = x * size / bounds.height
    let py = stillY * size / bounds.height * 2.4
    let wave = LakeSurface.height(px, py, tide)
    let y = stillY + (water == nil ? 2 * sin(1.67 * tide) : -4.8 * wave)
    let scale = 1 - 0.77 * distance
    c.translateBy(x: bounds.midX, y: bounds.height * 0.6)
    c.scaleBy(x: size, y: size)

    if let water {
      let boat = CGPoint(x: 0.5 + x * size / bounds.width, y: 0.6 + y * size / bounds.height)
      let wake = away ? sin(.pi * p) : 0.65 * sin(.pi * arrival)
      water.render(time: tide, boat: boat, scale: scale, wake: wake)
    } else {
      // Glints trace travelling wave crests. Their spacing opens toward the viewer.
      c.setLineCap(.round)
      for i in 0..<112 {
        let k = CGFloat(i)
        let depth = CGFloat((i * 37) % 113) / 113
        let phase = k * 8.31 + tide * (1.2 + depth)
        let u = 128 * sin(k * 7.43) + 4 * cos(phase)
        let v = 110 * depth * depth - 38 + 2 * sin(phase)
        let sun = exp(-pow((u + 73) / 48, 2))
        let shimmer = max(0, cos(phase))
        let intensity = (0.16 + sun * 0.7) * shimmer * shimmer
        guard intensity > 0.02 else { continue }
        glow(c, u, v, 1.4 + depth * 2.1, gold.withAlphaComponent(intensity))
        c.setStrokeColor(pearl.withAlphaComponent(intensity).cgColor)
        c.setLineWidth(0.35 + depth * 0.65)
        c.move(to: CGPoint(x: u - depth * 4, y: v))
        c.addLine(to: CGPoint(x: u + depth * 5, y: v - 0.55 * sin(phase)))
        c.strokePath()
      }
      // Short arcs break apart as the disturbance spreads away from the keel.
      for i in 0..<3 {
        let age = (tide * 0.33 + CGFloat(i) / 3).truncatingRemainder(dividingBy: 1)
        let radius = (49 + 90 * age) * scale
        for j in 0..<18 {
          let a = CGFloat(j) * 0.349 + 0.1 * sin(tide + CGFloat(j))
          let opacity = (1 - age) * min(1, age * 9) * (0.28 + 0.22 * cos(5 * a + tide))
          c.setStrokeColor(gold.withAlphaComponent(opacity).cgColor)
          c.setLineWidth(0.8)
          for sample in 0...6 {
            let theta = a + CGFloat(sample) * 0.04
            let ripple = 1.4 * sin(15 * theta - tide * 2 + age * 5)
            let u = x * (1 - age) + radius * cos(theta)
            let v = y * (1 - age) + radius * 0.14 * sin(theta) + ripple
            let pt = CGPoint(x: u, y: v)
            if sample == 0 { c.move(to: pt) } else { c.addLine(to: pt) }
          }
          c.strokePath()
        }
      }
    }
    c.translateBy(x: x, y: y)
    c.scaleBy(x: scale, y: scale)
    let alpha: CGFloat = lift || sink ? 1 - p : 1
    c.saveGState()
    c.scaleBy(x: 1, y: 0.14)
    glow(c, 0, 0, 91, UIColor.black.withAlphaComponent(0.92 * alpha))
    c.restoreGState()
    glow(c, 0, -26, 88, gold.withAlphaComponent(0.18 * alpha))

    // Rasterize only paper. Never copy the inscription or drawing into the reflection.
    let format = UIGraphicsImageRendererFormat()
    format.scale = min(3, max(1, size * contentScaleFactor))
    let hull = UIGraphicsImageRenderer(size: CGSize(width: 264, height: 144), format: format).image { ctx in
      ctx.cgContext.translateBy(x: 132, y: 109)
      let angle = 0.38 + 0.105 * sin(tide * 0.86) + distance * 0.54 - drag * 0.004
      let span = 55 * size * scale / bounds.height
      let rise = LakeSurface.height(px + span, py, tide) - LakeSurface.height(px - span, py, tide)
      let roll = LakeSurface.height(px, py + 0.12, tide) - LakeSurface.height(px, py - 0.12, tide)
      foldedHull(ctx.cgContext, angle: angle,
                 swell: water == nil ? 0.027 * sin(tide * 1.61) : -0.043 * rise,
                 heel: water == nil ? 0.084 * cos(tide * 1.18) : 0.09 * roll)
    }
    c.saveGState()
    c.scaleBy(x: 1, y: -0.65)
    for i in 0..<28 {
      let k = CGFloat(i)
      let phase = k * 0.81 - tide * 2.4 + 0.7 * sin(k * 2.3 + tide)
      let shift = (1 + k * 0.52) * sin(phase)
      c.saveGState()
      let band = UIBezierPath()
      for j in 0...36 {
        let u = CGFloat(j) * 7 - 126
        let wave = sin(u * 0.094 + phase) * min(2.4, k * 0.26)
        let pt = CGPoint(x: u, y: -3.3 * k - 1 + wave)
        if j == 0 { band.move(to: pt) } else { band.addLine(to: pt) }
      }
      c.addPath(band.cgPath)
      c.setLineWidth(3.3 + sin(phase))
      c.replacePathWithStrokedPath()
      c.clip()
      hull.draw(at: CGPoint(x: shift - 132, y: -109 + 3 * cos(phase)), blendMode: .normal,
                alpha: alpha * (0.51 + 0.19 * cos(phase)) * (1 - k / 28))
      c.restoreGState()
    }
    c.restoreGState()
    c.clip(to: CGRect(x: -150, y: -230, width: 300, height: 231))
    c.translateBy(x: 0, y: sink ? 88 * p : lift ? -82 * p : 0)
    hull.draw(at: CGPoint(x: -132, y: -109), blendMode: .normal, alpha: alpha)
    guard scene == "boat", p < 0.5 else { return }
    c.translateBy(x: 8, y: -16)
    washLabel(c)
    c.setAlpha((1 - 2 * p)*(1-worldProgress))
    trace(CGRect(x: -35, y: -10, width: 70, height: words.isEmpty ? 18 : 9),
          color: .darkText, width: 1.4)
    let style = NSMutableParagraphStyle()
    style.alignment = .center
    style.lineBreakMode = .byTruncatingTail
    (words as NSString).draw(in: CGRect(x: -40, y: strokes.isEmpty ? -7 : -2, width: 80, height: 15),
      withAttributes: [.font: UIFont.italicSystemFont(ofSize: 11), .foregroundColor: UIColor.darkText,
                       .paragraphStyle: style])
  }
}

// The texture is bundled artwork only. The user's drawing and words remain in UIKit.
private final class LakeSurface {
  typealias Vector = SIMD4<Float>
  // Wave vector, angular frequency (proportional to sqrt(wavenumber)), amplitude.
  static let modes: [Vector] = [
    Vector(3, 7, 1.59, 0.42), Vector(-6, 11, 2.04, 0.22),
    Vector(11, 16, 2.54, 0.12), Vector(-19, 24, 3.19, 0.056),
    Vector(27, 43, 4.11, 0.028),
  ]
  static func height(_ x: CGFloat, _ y: CGFloat, _ t: CGFloat) -> CGFloat {
    var h: Float = 0
    for w in modes {
      h += w.w * sin(w.x * Float(x) + w.y * Float(y) - w.z * Float(t))
    }
    return CGFloat(h)
  }

  let layer = CAMetalLayer()
  private let pipeline: MTLRenderPipelineState
  private let queue: MTLCommandQueue
  private let lake: MTLTexture
  private var impulses = Array(repeating: Vector.zero, count: 4)
  private var index = 0
  private var lastTouch: CGFloat = -1

  init?() {
    guard let device = MTLCreateSystemDefaultDevice(),
          let commands = device.makeCommandQueue(),
          let url = Bundle.main.url(forResource: "boat-lake", withExtension: "jpg",
                                    subdirectory: "assets/assets"),
          let image = try? MTKTextureLoader(device: device).newTexture(
            URL: url, options: [.SRGB: false, .origin: MTKTextureLoader.Origin.topLeft]),
          let library = try? device.makeLibrary(source: Self.shader, options: nil) else { return nil }
    let descriptor = MTLRenderPipelineDescriptor()
    descriptor.vertexFunction = library.makeFunction(name: "lakeVertex")
    descriptor.fragmentFunction = library.makeFunction(name: "lakeFragment")
    descriptor.colorAttachments[0].pixelFormat = .bgra8Unorm
    guard let state = try? device.makeRenderPipelineState(descriptor: descriptor) else { return nil }
    pipeline = state
    queue = commands
    lake = image
    layer.device = device
    layer.pixelFormat = .bgra8Unorm
    layer.framebufferOnly = true
  }

  func disturb(_ point: CGPoint, time: CGFloat, began: Bool) {
    guard began || time - lastTouch > 0.14 else { return }
    impulses[index] = Vector(Float(point.x), Float(point.y), Float(time), began ? 1 : 0.48)
    index = (index + 1) % impulses.count
    lastTouch = time
  }

  func render(time: CGFloat, boat: CGPoint, scale: CGFloat, wake: CGFloat) {
    guard layer.drawableSize.width > 0, layer.drawableSize.height > 0,
          let drawable = layer.nextDrawable(), let commands = queue.makeCommandBuffer() else { return }
    let pass = MTLRenderPassDescriptor()
    pass.colorAttachments[0].texture = drawable.texture
    pass.colorAttachments[0].loadAction = .dontCare
    pass.colorAttachments[0].storeAction = .store
    guard let encoder = commands.makeRenderCommandEncoder(descriptor: pass) else { return }
    let screen = Vector(Float(drawable.texture.width), Float(drawable.texture.height), Float(time),
                        layer.isOpaque ? 0 : 1)
    let hull = Vector(Float(boat.x), Float(boat.y), Float(scale), Float(wake))
    let inputs = [screen, hull] + Self.modes + impulses
    encoder.setRenderPipelineState(pipeline)
    encoder.setFragmentTexture(lake, index: 0)
    inputs.withUnsafeBytes { bytes in
      encoder.setFragmentBytes(bytes.baseAddress!, length: bytes.count, index: 0)
    }
    encoder.drawPrimitives(type: .triangle, vertexStart: 0, vertexCount: 3)
    encoder.endEncoding()
    commands.present(drawable)
    commands.commit()
  }

  private static let shader = """
  #include <metal_stdlib>
  using namespace metal;

  vertex float4 lakeVertex(uint i [[vertex_id]]) {
    return float4(i == 1 ? 3.0 : -1.0, i == 2 ? 3.0 : -1.0, 0, 1);
  }

  // Surface coordinates are in boat lengths, with perspective compression toward shore.
  // Sum deep-water modes, tracking height and both components of the slope.
  float3 surface(float2 p, float t, constant float4 *waves) {
    float3 h = 0;
    for (int i = 0; i < 5; ++i) {
      float4 w = waves[i];
      float phase = dot(w.xy, p) - w.z * t;
      h += w.w * float3(sin(phase), w.xy * cos(phase));
    }
    return h;
  }

  fragment float4 lakeFragment(float4 pos [[position]], texture2d<float> lake [[texture(0)]],
                              constant float4 *data [[buffer(0)]]) {
    constexpr sampler sampleLake(coord::normalized, address::clamp_to_edge, filter::linear);
    float2 uv = pos.xy / data[0].xy;
    float t = data[0].z;
    float aspect = data[0].x / data[0].y;
    float imageAspect = float(lake.get_width()) / lake.get_height();
    float2 crop = min(float2(aspect / imageAspect, imageAspect / aspect), float2(1));
    bool home = data[0].w > 0;
    float2 st = 0.5 + (uv - 0.5) * crop;
    // Keep the original Home horizon. Sample water only, even on narrow screens.
    if (home) st.y = 0.64 + (uv.y - 0.6) * min(crop.y, 0.58);
    float depth = smoothstep(0.19, 0.43, st.y);
    if (depth == 0) return lake.sample(sampleLake, st);

    float2 p = float2((uv.x - 0.5) * aspect, (uv.y - 0.6) * 2.4);
    float3 h = surface(p, t, data + 2);
    float gleam = 0;
    for (int i = 7; i < 11; ++i) {
      float4 touch = data[i];
      float age = t - touch.z;
      if (touch.w == 0 || age < 0 || age > 3.4) continue;
      float2 d = (uv - touch.xy) * float2(aspect, 1.75);
      float r = length(d);
      float delta = r - age * 0.36;
      float envelope = exp(-delta * delta * 55.0 - age * 0.91) * touch.w;
      float phi = 86 * delta + 2 * age;
      h.yz += d / max(r, 0.001) * cos(phi) * envelope * 1.35;
      gleam += pow(saturate(sin(phi)), 5.0) * envelope;
    }

    // A pair of diverging stern waves follows the keel. The wake fades behind it.
    float2 v = (uv - data[1].xy) * float2(aspect, 1.75);
    float2 heading = normalize(float2(1, home ? 0.59 : -1.1));
    float aft = -dot(v, heading);
    float2 side = float2(-heading.y, heading.x);
    float across = dot(v, side);
    float edge = abs(across) - (0.21 * data[1].z + 0.34 * aft);
    float wake = data[1].w * smoothstep(-0.04, 0.08, aft) *
                 exp(-max(0.0, aft) * 3.6 - edge * edge * 240.0);
    float line = sin(115 * edge - 4 * t + 2 * h.x);
    h.yz += side * sign(across) * line * wake;
    gleam += pow(saturate(line), 4.0) * wake;

    float2 slope = h.yz;
    float2 offset = float2(0.006 * slope.x, 0.022 * h.x + 0.003 * slope.y);
    float2 refracted = st + depth * crop * offset;
    float3 color = lake.sample(sampleLake, refracted).rgb;
    float3 normal = normalize(float3(-slope * 0.36, 1.0));
    float sun = exp(-pow(abs(st.x - 0.27) * 5.0, 2.0));
    float spec = pow(saturate(dot(normal, normalize(float3(-0.08, 0.26, 1)))), 150.0);
    float flecks = smoothstep(0.28, 0.92, color.r);
    float3 gold = float3(1, 0.68, 0.32);
    color *= 1.0 + depth * clamp(slope.y * 0.085, -0.12, 0.12);
    color += depth * gold * spec * (0.045 + sun * (0.1 + 0.54 * flecks));
    color += depth * mix(float3(0.36, 0.85, 0.96), gold, sun) * gleam * 0.8;
    if (home) {
      // Premultiplied edges let the water disappear into the time-of-day sky.
      float acrossLake = smoothstep(0.0, 0.23, min(uv.x, 1.0 - uv.x));
      float shore = smoothstep(0.18, 0.59, uv.y) * (1.0 - smoothstep(0.71, 1.0, uv.y));
      float alpha = 0.86 * acrossLake * shore;
      return float4(saturate(color) * alpha, alpha);
    }
    return float4(color, 1);
  }
  """
}

private final class PaperOverlay: UIView {
  var paint: ((CGContext) -> Void)?
  override func draw(_ rect: CGRect) {
    guard let context = UIGraphicsGetCurrentContext() else { return }
    paint?(context)
  }
}
