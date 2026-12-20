import Foundation

@main struct ScoreCheck {
  static func main() throws {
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
        let audio = Score.sky(phase, weather)
        check(audio)
        if let directory = CommandLine.arguments.dropFirst().first {
          try audio.write(
            to: URL(fileURLWithPath: directory).appendingPathComponent(phase + weather + ".wav"))
        }
      }
    }
    for world in ["warm-drink", "sky", "texture", "sounds", "light", "unoccupied"] {
      let audio = Score.sky("day", "Clear", world)
      check(audio)
      if let directory = CommandLine.arguments.dropFirst().first {
        try audio.write(
          to: URL(fileURLWithPath: directory).appendingPathComponent("world-" + world + ".wav"))
      }
      check(Score.worldTone(world == "sounds" ? "orb2-chord" : world, 4, 1.2))
    }
    for phase in ["dawn", "day", "dusk", "night"] {
      for world in ["other-side", "after-rain"] {
        let audio = Score.sky(phase, "Clear", world)
        check(audio)
        if let directory = CommandLine.arguments.dropFirst().first {
          try audio.write(
            to: URL(fileURLWithPath: directory).appendingPathComponent(phase + "-" + world + ".wav"))
        }
      }
    }
    for scene in ["stone", "knot", "rain", "boat", "lantern", "clearing"] {
      check(Score.release(scene))
    }
    for pitch in 0...9 { check(Score.note(pitch, 1.2)) }
    print(
      "Verified 12 soundscapes, 6 world mixes, 8 rain mixes, 6 touch sounds, 6 releases and 10 drawing notes."
    )
  }
}
