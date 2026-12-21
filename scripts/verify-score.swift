import Foundation

@main struct ScoreCheck {
  static func main() throws {
    let dawn = Score.Sky(
      phase: "dawn", weather: "Clear", world: "sky",
      date: Date(timeIntervalSince1970: 1_704_067_200))
    var composer = Score.Stream(seed: 17)
    var twin = Score.Stream(seed: 17)
    var phrases = Set<[Float]>()
    for _ in 0..<32 {
      let pcm = composer.next(dawn, idle: 0)
      precondition(pcm == twin.next(dawn, idle: 0))
      precondition(pcm.count == 44100 && pcm.allSatisfy { abs($0) < 1 })
      precondition(phrases.insert(pcm).inserted)
    }
    for scene in ["stone", "boat"] {
      var echo = Score.Stream(seed: 17)
      echo.respond(scene)
      var plain = Score.Stream(seed: 17)
      precondition(echo.next(dawn, idle: 0) != plain.next(dawn, idle: 0))
    }
    let newMoon = Score.Sky(
      phase: "night", weather: "Clear", world: "", date: Date(timeIntervalSince1970: 947_182_440))
    let fullMoon = Score.Sky(
      phase: "night", weather: "Clear", world: "",
      date: Date(timeIntervalSince1970: 947_182_440 + 15 * 86400))
    precondition(newMoon.fullness == 0 && fullMoon.fullness == 4)
    for (index, days) in [0, 90, 180, 270].enumerated() {
      let date = Date(timeIntervalSince1970: 1_704_067_200 + Double(days) * 86400)
      precondition(Score.Sky(phase: "day", weather: "Rain", world: "", date: date).season == index)
    }
    var quiet = Score.Stream(seed: 17)
    _ = quiet.next(dawn, idle: 0)
    _ = quiet.next(dawn, idle: 180)
    precondition(quiet.next(dawn, idle: 240).allSatisfy { $0 == 0 })
    precondition(quiet.next(dawn, idle: 0).contains { abs($0) > 0.01 })
    func sample(_ phase: String, _ weather: String, _ world: String = "", days: Int = 0) -> Data {
      let sky = Score.Sky(
        phase: phase, weather: weather, world: world,
        date: Date(timeIntervalSince1970: 1_704_067_200 + Double(days) * 86400))
      var stream = Score.Stream(seed: 42)
      let frames = (0..<12).flatMap { _ in stream.next(sky, idle: 0) }
      for i in stride(from: 44100, to: frames.count, by: 44100) {
        precondition(abs(frames[i] - frames[i - 1]) < 0.08)
      }
      return Score.preview(frames)
    }
    var fingerprints = Set<Data>()
    func check(_ data: Data) {
      precondition(data.starts(with: Data("RIFF".utf8)) && data.count > 2048)
      let peak = data.dropFirst(44).withUnsafeBytes { buffer in
        buffer.bindMemory(to: Int16.self).reduce(0) { max($0, abs(Int($1))) }
      }
      precondition(peak > 300 && peak < 30000)
      precondition(fingerprints.insert(data).inserted)
    }
    for phase in ["dawn", "day", "dusk", "night"] {
      for weather in ["Clear", "Rain", "Mist"] {
        let audio = sample(phase, weather)
        check(audio)
        if let directory = CommandLine.arguments.dropFirst().first {
          try audio.write(
            to: URL(fileURLWithPath: directory).appendingPathComponent(phase + weather + ".wav"))
        }
      }
    }
    for (name, days) in [("spring", 90), ("summer", 180), ("autumn", 270)] {
      let audio = sample("day", "Clear", days: days)
      check(audio)
      if let directory = CommandLine.arguments.dropFirst().first {
        try audio.write(to: URL(fileURLWithPath: directory).appendingPathComponent(name + ".wav"))
      }
    }
    for world in ["warm-drink", "sky", "texture", "sounds", "light", "unoccupied"] {
      let audio = sample("day", "Clear", world)
      check(audio)
      if let directory = CommandLine.arguments.dropFirst().first {
        try audio.write(
          to: URL(fileURLWithPath: directory).appendingPathComponent("world-" + world + ".wav"))
      }
      check(Score.worldTone(world == "sounds" ? "orb2-chord" : world, 4, 1.2))
    }
    for scene in ["stone", "knot", "rain", "boat", "lantern"] { check(Score.release(scene)) }
    for pitch in 0...9 { check(Score.note(pitch, 1.2)) }
    print(
      "Verified 12 soundscapes, 6 world mixes, 6 touch sounds, 5 releases and 10 drawing notes.")
  }
}

extension Score {
  static func preview(_ frames: [Float]) -> Data {
    var result = Data("RIFF".utf8)
    func append<T: FixedWidthInteger>(_ number: T) {
      var word = number.littleEndian
      withUnsafeBytes(of: &word) { result.append(contentsOf: $0) }
    }
    append(UInt32(frames.count * 2 + 36))
    result.append(Data("WAVEfmt ".utf8))
    append(UInt32(16))
    append(UInt16(1))
    append(UInt16(1))
    append(UInt32(22050))
    append(UInt32(44100))
    append(UInt16(2))
    append(UInt16(16))
    result.append(Data("data".utf8))
    append(UInt32(frames.count * 2))
    for frame in frames { append(Int16(frame * 32767)) }
    return result
  }
}
