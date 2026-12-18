import AVFoundation
import UIKit

// Playback is explicitly enabled by the user. Mix with other audio and
// keep media volume and output routing under the user’s control.
final class Soundscape: NSObject {
  private var bed: AVAudioPlayer?
  private var fading: AVAudioPlayer?
  private var notes: [AVAudioPlayer] = []
  private var accent: AVAudioPlayer?
  private var generation = 0
  private var mix = ""
  private var drawing = false
  private var activated = false
  private let renderer = DispatchQueue(label: "unrush.local.score", qos: .userInitiated)

  override init() {
    super.init()
    NotificationCenter.default.addObserver(
      self, selector: #selector(stop), name: UIApplication.willResignActiveNotification, object: nil
    )
    NotificationCenter.default.addObserver(
      self, selector: #selector(interruption), name: AVAudioSession.interruptionNotification,
      object: nil)
  }
  @objc private func interruption(_ event: Notification) {
    guard
      (event.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt)
        == AVAudioSession.InterruptionType.began.rawValue
    else { return }
    DispatchQueue.main.async { [weak self] in self?.stop() }
  }
  @objc func stop() {
    generation += 1
    bed?.stop()
    bed = nil
    fading?.stop()
    fading = nil
    accent?.stop()
    accent = nil
    notes.forEach { $0.stop() }
    notes = []
    mix = ""
    drawing = false
    if activated {
      try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
      activated = false
    }
  }
  enum PlaybackFailure: Error { case unavailable }
  func status() -> String {
    if !activated { return "off" }
    if !mix.isEmpty && bed?.isPlaying != true { return "stopped" }
    if AVAudioSession.sharedInstance().outputVolume == 0 { return "muted" }
    return mix.isEmpty ? "ready" : "playing"
  }

  func configure(
    _ phase: String, _ weather: String, _ music: Bool, _ ink: Bool, _ world: String,
    completion: @escaping (String) -> Void
  ) throws {
    guard music || ink, UIApplication.shared.applicationState == .active else {
      stop()
      completion("off")
      return
    }
    if !activated {
      let session = AVAudioSession.sharedInstance()
      try session.setCategory(.playback, mode: .default, options: [.mixWithOthers])
      try session.setActive(true)
      activated = true
    }
    drawing = ink
    if !ink || (!music && !mix.isEmpty) {
      notes.forEach { $0.stop() }
      notes = []
    }
    let key = music ? phase + weather + world : ""
    if key == mix && (!music || (bed?.isPlaying == true && (bed?.currentTime ?? 0) > 0)) {
      completion(status())
      return
    }
    generation += 1
    let token = generation
    mix = key
    if !music {
      bed?.stop()
      bed = nil
      fading?.stop()
      fading = nil
      accent?.stop()
      accent = nil
      completion(status())
      return
    }
    renderer.async { [weak self] in
      let data = Score.sky(phase, weather, world)
      DispatchQueue.main.async {
        guard let self, self.generation == token, UIApplication.shared.applicationState == .active
        else {
          completion("off")
          return
        }
        guard let player = try? AVAudioPlayer(data: data) else {
          self.stop()
          completion("stopped")
          return
        }
        player.numberOfLoops = -1
        player.volume = self.bed == nil ? 0.75 : 0.05
        guard player.prepareToPlay(), player.play() else {
          self.stop()
          completion("stopped")
          return
        }
        self.fading?.stop()
        self.fading = self.bed
        self.fading?.setVolume(0, fadeDuration: 1.2)
        self.bed = player
        player.setVolume(0.9, fadeDuration: 1.2)
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.45) { [weak self] in
          guard let self, self.generation == token else {
            completion("off")
            return
          }
          guard player.isPlaying, player.currentTime > 0 else {
            self.stop()
            completion("stopped")
            return
          }
          completion(self.status())
        }
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.3) { [weak self] in
          guard let self, self.generation == token else { return }
          self.fading?.stop()
          self.fading = nil
        }
      }
    }
  }
  func sound(_ scene: String, _ pitch: Int, _ length: Double, _ pan: Double) throws {
    guard activated, UIApplication.shared.applicationState == .active else { return }
    if scene.hasPrefix("world:") {
      guard !mix.isEmpty else { return }
      let instrument = String(scene.dropFirst(6))
      let player = try AVAudioPlayer(data: Score.worldTone(instrument, pitch, length))
      notes.removeAll { !$0.isPlaying }
      if notes.count >= 8 { notes.removeFirst().stop() }
      player.pan = Float(pan)
      player.volume = 0.63
      notes.append(player)
      guard player.play() else { throw PlaybackFailure.unavailable }
    } else if scene == "ink" {
      guard drawing, let player = try? AVAudioPlayer(data: Score.note(pitch, length)) else {
        throw PlaybackFailure.unavailable
      }
      notes.removeAll { !$0.isPlaying }
      if notes.count >= 8 { notes.removeFirst().stop() }
      player.pan = Float(pan)
      player.volume = 0.64
      notes.append(player)
      guard player.play() else { throw PlaybackFailure.unavailable }
    } else if !mix.isEmpty {
      accent = try? AVAudioPlayer(data: Score.release(scene))
      accent?.volume = 0.7
      guard accent?.play() == true else { throw PlaybackFailure.unavailable }
    }
  }
}
