import Foundation

// Local PCM synthesis for the live score, finite rain and interaction tones.
struct Score {
  private static let rate = 22050
  private static let scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21]
  private var samples: [Double]
  private var seed: UInt32 = 4091
  private init(_ duration: Double) {
    samples = Array(repeating: 0, count: Int(duration * Double(Self.rate)))
  }
  private mutating func voice(
    _ start: Double, _ duration: Double, _ midi: Double, _ gain: Double, attack: Double = 0.018,
    color: Double = 0.24, bend: Double = 0
  ) {
    let rate = Double(Self.rate)
    let frequency = 440 * pow(2, (midi - 69) / 12)
    let offset = Int(start * rate)
    let count = samples.count
    for i in 0..<Int(duration * rate) {
      let t = Double(i) / rate
      let phase = 2 * Double.pi * frequency * (t + bend * t * t / (2 * duration))
      let env = min(1, t / attack) * pow(1 - t / duration, 2)
      let tone = sin(phase) + color * sin(2.002 * phase) * exp(-2 * t) + 0.07 * sin(3 * phase)
      samples[(offset + i) % count] += gain * env * tone
    }
  }
  private mutating func air(_ amount: Double, _ brightness: Double) {
    var low = 0.0
    for i in samples.indices {
      seed = seed &* 1_664_525 &+ 1_013_904_223
      let white = Double(seed) / 2_147_483_648 - 1
      low += brightness * (white - low)
      let wave = sin(6 * Double.pi * Double(i) / Double(samples.count))
      samples[i] +=
        low * amount * (0.72 + 0.28 * wave) * min(1, Double(min(i, samples.count - i - 1)) / 160)
    }
  }
  private func wav() -> Data {
    var result = Data()
    func word<T: FixedWidthInteger>(_ n: T) {
      var value = n.littleEndian
      withUnsafeBytes(of: &value) { result.append(contentsOf: $0) }
    }
    result.append(Data("RIFF".utf8))
    word(UInt32(36 + samples.count * 2))
    result.append(Data("WAVEfmt ".utf8))
    word(UInt32(16))
    word(UInt16(1))
    word(UInt16(1))
    word(UInt32(Self.rate))
    word(UInt32(Self.rate * 2))
    word(UInt16(2))
    word(UInt16(16))
    result.append(Data("data".utf8))
    word(UInt32(samples.count * 2))
    let pcm = samples.map { Int16(28000 * tanh($0)).littleEndian }
    pcm.withUnsafeBytes { result.append(contentsOf: $0) }
    return result
  }
  struct Sky {
    let phase, weather, world: String
    let season, moon, day: Int
    let midnight: Bool

    init(phase: String, weather: String, world: String, date: Date) {
      self.phase = phase
      self.weather = weather
      self.world = world
      var calendar = Calendar(identifier: .gregorian)
      calendar.timeZone = .current
      let month = calendar.component(.month, from: date)
      season = (month % 12) / 3
      day =
        calendar.component(.year, from: date) * 400
        + (calendar.ordinality(of: .day, in: .year, for: date) ?? 1)
      midnight = phase == "night" && calendar.component(.hour, from: date) < 5
      // Same epoch and synodic month as postcardScene.
      let cycles = (date.timeIntervalSince1970 - 947_182_440) / (86400 * 29.53059)
      moon = Int(((cycles - floor(cycles)) * 8).rounded()) % 8
    }

    var fullness: Int { min(moon, 8 - moon) }
    var register: Int { phase == "night" ? 48 : 60 }
    var motif: [Int] {
      let theme = [0, 7, 9, 4, 2]
      switch phase {
      case "dawn": return [0, 7, 9, 16, 14]
      case "dusk": return theme.reversed()
      default: return theme
      }
    }
    var response: [Int] {
      switch world {
      case "warm-drink": return [0, 7, 4, 2]
      case "sky": return [7, 14, 12, 9]
      case "texture": return [-8, -3, 0, 4]
      case "sounds": return [-12, -5, 0, -8]
      case "light": return [4, 12, 7, 14]
      case "unoccupied": return [-3, 0, -5, -12]
      default: return []
      }
    }
  }

  // One stream per opt-in. Only the render queue mutates the stream. Carry
  // tails into the next two-second block so attacks never restart at a seam.
  struct Stream {
    private var bed = Score(8)
    private var block = 0
    private var echo: [Int] = []
    private var gain = 0.0
    private var wind = 0.0
    private var breath = 0.0
    private var lastSky: Sky?
    init(seed: UInt32) { bed.seed = seed }

    mutating func respond(_ scene: String) {
      switch scene {
      case "stone": echo = [-12, -5, 0, 7, 12]
      case "boat": echo = [-5, 2, 7, 9, 7]
      default: break
      }
    }

    mutating func next(_ sky: Sky, idle: Double) -> [Float] {
      let count = rate * 2
      if idle >= 180 && gain == 0 {
        return [Float](repeating: 0, count: count)
      }
      let step = block % 8
      let restful = idle > 40 || sky.midnight
      let last = lastSky
      let changed =
        last?.phase != sky.phase || last?.world != sky.world || last?.weather != sky.weather
      if changed || last?.day != sky.day {
        bed.seed ^= UInt32(truncatingIfNeeded: sky.day &* 397 + sky.moon * 31 + sky.season)
        for byte in (sky.phase + sky.weather + sky.world).utf8 {
          bed.seed = (bed.seed ^ UInt32(byte)) &* 16_777_619
        }
      }
      lastSky = sky
      let root = Double(sky.register)
      let beat = 0.08 + bed.random() * (sky.phase == "day" ? 0.24 : 0.65)
      let intensity = restful ? 0.48 : 1.0
      if block % 2 == 0 || changed {
        let bass = [36, 33, 36, 31][(block / 2) % 4]
        bed.voice(0, 6.4, Double(bass), 0.103 * intensity, attack: 1.35, color: 0.14)
        bed.voice(0, 6.8, 55, 0.054 * intensity, attack: 2.0, color: 0.13)
        if sky.fullness >= 2 && !restful {
          bed.voice(0.25, 6.1, 60.025, 0.045, attack: 1.6, color: 0.08)
        }
      }
      if (step < 5 || changed) && (!restful || step % 2 == 0) {
        let note = sky.motif[step % 5]
        let octave = bed.random() < 0.23 && step > 0 ? 12 : 0
        bed.instrument(beat, root + Double(note + octave), sky.season, 0.105 * intensity)
      }
      if !sky.response.isEmpty && (changed || block % 2 == 0) {
        let n = sky.response[(block / 2) % 4]
        bed.voice(
          1.04, 3.7, root + Double(n), 0.076 * intensity,
          attack: sky.world == "light" ? 0.04 : 0.6, color: sky.world == "texture" ? 0.62 : 0.19)
      }
      if !restful && bed.random() < 0.12 + Double(sky.fullness) * 0.19 {
        let n = scale[min(9, Int(bed.random() * 10))]
        bed.instrument(1.25 + bed.random() * 0.4, root + Double(n), sky.season, 0.05)
      }
      if !echo.isEmpty {
        bed.voice(0.28, 4.8, root + Double(echo.removeFirst()), 0.092 * intensity, attack: 0.35)
      }
      if sky.weather == "Rain" {
        for _ in 0..<12 {
          let t = bed.random() * 1.99
          bed.voice(t, 0.16, 71 + bed.random() * 17, 0.015, bend: -0.32)
        }
      }
      let mist = sky.weather == "Mist"
      let target = sky.weather == "Rain" ? 0.052 : mist ? 0.068 : 0.025
      let brightness = sky.weather == "Rain" ? 0.42 : mist ? 0.018 : 0.04
      let level = max(0, 1 - max(0, idle - 25) / 155)
      let delta = (level - gain) / Double(count)
      let airDelta = (target - breath) / Double(count)
      var pcm = [Float](repeating: 0, count: count)
      for i in pcm.indices {
        wind += brightness * (2 * bed.random() - 1 - wind)
        breath += airDelta
        gain += delta
        pcm[i] = Float(0.85 * gain * tanh(bed.samples[i] + wind * breath))
      }
      if level == 0 {
        bed.samples = Array(repeating: 0, count: bed.samples.count)
        echo = []
        lastSky = nil
        block = -1
      }
      gain = level
      breath = target
      bed.samples.removeFirst(count)
      bed.samples.append(contentsOf: repeatElement(0, count: count))
      block += 1
      return pcm
    }
  }

  private mutating func random() -> Double {
    seed = seed &* 1_664_525 &+ 1_013_904_223
    return Double(seed) / 4_294_967_296
  }

  private mutating func instrument(_ at: Double, _ note: Double, _ season: Int, _ gain: Double) {
    switch season {
    case 0:  // Frosted glass, a short inharmonic strike above a long fundamental.
      voice(at, 5.6, note + 12, gain, attack: 0.012, color: 0.11)
      voice(at, 1.2, note + 31.18, gain * 0.21, attack: 0.008)
    case 1, 2:
      let tine = season == 1
      let midi = note + (tine ? 12 : 0)
      let period = Double(Self.rate) / (440 * pow(2, (midi - 69) / 12))
      // Karplus–Strong. Interpolate the fractional delay to keep high notes in tune.
      let length = Int(period + 0.5)
      let weight = Double(length) - (period - 0.5)
      var string = (0...length).map { _ in random() * 2 - 1 }
      let mean = string.reduce(0, +) / Double(string.count)
      for i in string.indices { string[i] -= mean }
      let start = Int(at * Double(Self.rate))
      let total = Self.rate * (tine ? 2 : 4)
      var low = 0.0
      for i in 0..<total {
        let j = i % string.count
        let a = string[j]
        let b = string[(j + 1) % string.count]
        let c = string[(j + 2) % string.count]
        let filtered = ((a + b) * (1 - weight) + (b + c) * weight) * 0.5
        string[j] = filtered * (tine ? 0.989 : 0.996)
        low += 0.4 * (filtered - low)
        let env = min(1, Double(i) / 110) * (1 - Double(i) / Double(total))
        samples[start + i] += gain * 1.5 * low * env
      }
      voice(at, tine ? 1.6 : 3.1, midi, gain * 0.72, attack: 0.008, color: tine ? 0.6 : 0.18)
    default:
      voice(at, 5.3, note, gain, attack: 0.56, color: 0.46)
      voice(at, 4.9, note - 12.04, gain * 0.52, attack: 0.9, color: 0.24)
    }
  }

  static func note(_ pitch: Int, _ length: Double) -> Data {
    let duration = min(2, max(0.45, length))
    let n = Double(scale[min(9, max(0, pitch))] + 60)
    var s = Score(duration + 0.2)
    s.voice(0, duration, n, 0.16)
    s.voice(0.12, duration, n + 12, 0.035, attack: 0.08)
    return s.wav()
  }
  static func worldTone(_ id: String, _ pitch: Int, _ length: Double) -> Data {
    let duration = min(2.5, max(0.4, length))
    let n = Double(scale[min(9, max(0, pitch))] + 60)
    var s = Score(duration + 0.5)
    let instrument = String(id.split(separator: "-").first ?? "")
    switch instrument {
    case "orb0", "warm": s.voice(0, duration, n - 12, 0.20, bend: -0.13)
    case "orb1", "light": s.voice(0, duration, n + 12, 0.13, color: 0.65)
    case "orb2", "texture":
      s.voice(0, duration, n, 0.16, color: 0.4)
      s.voice(0.03, duration, n + 7, 0.05)
    case "orb3", "sky":
      s.voice(0, duration, n + 7, 0.14, attack: 0.17)
      s.air(0.024, 0.12)
    default: s.voice(0, duration, n - 12, 0.19, attack: 0.12, color: 0.07)
    }
    if id.hasSuffix("-chord") {
      s.voice(0.05, duration, n + 4, 0.09)
      s.voice(0.12, duration, n + 7, 0.09)
    }
    return s.wav()
  }
  static func release(_ scene: String) -> Data {
    var s = Score(3.4)
    switch scene {
    case "stone":
      s.voice(0, 3, 48, 0.26, attack: 0.06, bend: -0.08)
      s.voice(0.35, 1.6, 67, 0.09, bend: -0.03)
    case "knot":
      for (i, n) in [59.8, 60.2, 64, 67, 72].enumerated() {
        s.voice(Double(i) * 0.26, 2.1, n, 0.11, attack: 0.23)
      }
    case "rain":
      for (i, n) in [79, 84, 76, 81, 72, 67].enumerated() {
        s.voice(Double(i) * 0.29, 1.5, Double(n), 0.095, bend: -0.02)
      }
    case "boat":
      s.air(0.058, 0.067)
      s.voice(0, 2.5, 55, 0.14, attack: 0.3)
      s.voice(0.68, 2.65, 62, 0.1, attack: 0.4)
    default:
      for (i, n) in [60, 67, 72, 76, 84].enumerated() {
        s.voice(Double(i) * 0.33, 2, Double(n), 0.10, attack: 0.18)
      }
    }
    return s.wav()
  }
}

extension Score {
  // Two bands of wind and pattering spray, punctuated by resonant water drops.
  // Bake the entire decay into the buffer so it doesn't need a JS clock at lock.
  static func clearing() -> Data {
    var s = Score(3)
    s.air(0.04, 0.10)
    for t in [0.2, 1.24] {
      s.voice(t, 0.21, 90, 0.032, bend: 0.4)
      s.voice(t + 0.19, 0.25, 94, 0.023, bend: -0.3)
    }
    return s.wav()
  }

  static func rain(seconds: Int = 90, thunder: Bool = false) -> Data {
    let duration = Double(seconds)
    // Render straight into PCM so a half-hour track needs no Double scratch array.
    let frames = seconds * rate
    var data = Score(0).wav()
    func size(_ at: Int, _ value: Int) {
      var n = UInt32(value).littleEndian
      withUnsafeBytes(of: &n) { data.replaceSubrange(at..<(at + 4), with: $0) }
    }
    size(4, 36 + frames * 2)
    size(40, frames * 2)
    data.count = 44 + frames * 2
    var seed = UInt32.random(in: 1...UInt32.max)
    var low = 0.0
    data.withUnsafeMutableBytes { (bytes: UnsafeMutableRawBufferPointer) in
      let pcm = bytes.bindMemory(to: Int16.self)
      var mist = 0.0
      var wind = 0.0
      var drop = 0.0
      var previous = 0.0
      var pitch = 1.0
      for i in 0..<frames {
        let t = Double(i) / Double(rate)
        seed = seed &* 1_664_525 &+ 1_013_904_223
        let noise = Double(seed) / 2_147_483_648 - 1
        wind += 0.023 * (noise - wind)
        mist += 0.44 * (noise - mist)
        let strength = 1 - t / duration
        if noise > 1 - 0.004 * strength, abs(drop) < 0.003 {
          pitch = 1.985 * cos(2 * .pi * (560 + 2300 * abs(mist)) / Double(rate))
          previous = -0.035
          drop = 0
        }
        (drop, previous) = (pitch * drop - 0.986 * previous, drop)
        let breeze = 0.86 + 0.09 * sin(0.63 * t) + 0.05 * sin(1.31 * t)
        let envelope = min(1, t * 2) * strength * min(1, (duration - t) / 12)
        low += 0.018 * (wind - low)
        let delay = (t + 33).truncatingRemainder(dividingBy: 47)
        let rumble = thunder && delay < 8 ? low * 1.7 * sin(.pi * delay / 8) : 0
        let sample = envelope * (breeze * (wind * 0.54 + (mist - wind) * 0.23) + drop + rumble)
        pcm[22 + i] = Int16(28000 * tanh(sample)).littleEndian
      }
    }
    return data
  }
}
