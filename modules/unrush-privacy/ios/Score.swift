import Foundation

// Original, deterministic PCM. Long voices wrap around the loop boundary so
// that the previous chord's tail is present on the first beat.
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
  // The other side: rain on the lake while the phone is face down, then the
  // quiet after it. Both loop seamlessly like the sky bed.
  private static func shower(_ phase: String, clearing: Bool) -> Data {
    var s = Score(24)
    let root: Double = ["dawn": 41, "day": 43, "dusk": 38][phase] ?? 36
    for (i, bass) in [root, root - 5, root + 3, root].enumerated() {
      s.voice(Double(i * 6), 11, bass, clearing ? 0.07 : 0.05, attack: 3, color: 0.08)
      s.voice(Double(i * 6), 11, bass + 7, clearing ? 0.04 : 0.03, attack: 3.2, color: 0.06)
    }
    if clearing {
      s.air(0.014, 0.03)
      for i in 0..<18 {
        s.voice(Double((i * 233) % 2350) / 100, 0.22, Double(84 + i % 7), 0.016, bend: -0.3)
      }
      if phase != "night" {
        for i in 0..<5 {
          let t = Double(i) * 4.6 + 1.3
          s.voice(t, 0.16, 91, 0.02, bend: 0.5)
          s.voice(t + 0.2, 0.14, 94, 0.016, bend: -0.3)
        }
      }
    } else {
      s.air(0.12, 0.55)
      s.air(0.05, 0.06)
      for i in 0..<520 {
        s.voice(
          Double((i * 137 + i * i * 13) % 2390) / 100, 0.09 + Double(i % 3) * 0.03,
          Double(76 + (i * 7) % 22), 0.012 + Double(i % 4) * 0.003, attack: 0.003, bend: -0.4)
      }
    }
    return s.wav()
  }
  static func sky(_ phase: String, _ weather: String, _ world: String = "") -> Data {
    if world == "other-side" || world == "after-rain" {
      return shower(phase, clearing: world == "after-rain")
    }
    var s = Score(24)
    let melody: [Int]
    let octave: Double
    switch phase {
    case "dawn":
      melody = [4, 7, 9, 14, 12, 9, 7, 2]
      octave = 60
    case "day":
      melody = [0, 7, 4, 9, 12, 7, 14, 9]
      octave = 60
    case "dusk":
      melody = [9, 7, 4, 2, 0, 7, 4, 2]
      octave = 60
    default:
      melody = [0, 7, 14, 12, 7, 9, 4, 2]
      octave = 48
    }
    for (i, bass) in [36, 33, 41, 36].enumerated() {
      for interval in [0, 7, 14] {
        let pitch = Double(bass + interval)
        s.voice(Double(i * 6), 11, pitch, 0.10, attack: 2.4, color: 0.12)
        s.voice(Double(i * 6), 10, pitch + 0.035, 0.05, attack: 2.1, color: 0.1)
      }
    }
    for (i, n) in melody.enumerated() {
      let beat = Double(i) * 3 + (i % 2 == 0 ? 0.3 : 0.65)
      let pitch = octave + Double(n)
      s.voice(beat, 5, pitch, 0.092, attack: phase == "dusk" ? 0.9 : 0.04)
      s.voice(beat + 0.62, 4, pitch + 12, 0.023, attack: 0.18)
      if phase == "dawn" && i % 3 == 1 {
        s.voice(beat + 1, 0.36, 87, 0.021, bend: 0.42)
        s.voice(beat + 1.24, 0.3, 91, 0.014, bend: -0.22)
      }
    }
    // Each world contributes a different countermelody against the local sky.
    let colors = [
      "warm-drink": [72, 79, 76, 74], "sky": [79, 86, 84, 81], "texture": [64, 69, 72, 76],
      "sounds": [48, 55, 60, 52], "light": [76, 84, 79, 86], "unoccupied": [45, 52, 55, 48],
    ]
    if let notes = colors[world] {
      for (index, n) in notes.enumerated() {
        let soft = world == "unoccupied" || world == "sky"
        s.voice(
          Double(index) * 6 + 1.4, soft ? 8 : 4, Double(n), soft ? 0.067 : 0.086,
          attack: soft ? 1.6 : 0.08, color: world == "light" ? 0.6 : 0.19)
      }
    }
    if weather == "Rain" {
      s.air(0.042, 0.46)
      for i in 0..<140 {
        s.voice(
          Double((i * 137 + i * i * 13) % 2400) / 100, 0.18, Double(73 + i % 17), 0.018, bend: -0.36
        )
      }
    } else if weather == "Mist" {
      s.air(0.07, 0.024)
      for i in 0..<4 { s.voice(Double(i * 6), 12, 67.03, 0.045, attack: 3.8) }
    } else {
      s.air(phase == "day" ? 0.06 : 0.026, 0.032)
    }
    return s.wav()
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
      s.voice(0, 3, 44, 0.26, attack: 0.06, bend: -0.5)
      s.voice(0.35, 1.6, 67, 0.09, bend: -0.24)
    case "knot":
      for (i, n) in [59.8, 60.2, 64, 67, 72].enumerated() {
        s.voice(Double(i) * 0.26, 2.1, n, 0.11, attack: 0.23)
      }
    case "rain":
      for (i, n) in [79, 84, 76, 81, 72, 67].enumerated() {
        s.voice(Double(i) * 0.29, 1.5, Double(n), 0.095, bend: -0.02)
      }
    case "clearing":
      for (i, n) in [72, 79, 84].enumerated() {
        s.voice(Double(i) * 0.42, 2.4, Double(n), 0.085, attack: 0.25)
      }
      s.voice(1.5, 0.16, 93, 0.03, bend: 0.5)
      s.voice(1.72, 0.14, 96, 0.024, bend: -0.3)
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
