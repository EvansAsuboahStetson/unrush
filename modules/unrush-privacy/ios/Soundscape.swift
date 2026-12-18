import AVFoundation
import UIKit

// Only coarse music parameters enter this adapter. Playback uses the ambient
// category, respecting the silent switch and other apps' audio.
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
  func configure(_ phase: String, _ weather: String, _ music: Bool, _ ink: Bool) throws {
    guard music || ink, UIApplication.shared.applicationState == .active else {
      stop()
      return
    }
    if !activated {
      let session = AVAudioSession.sharedInstance()
      try session.setCategory(.ambient, mode: .default)
      try session.setActive(true)
      activated = true
    }
    drawing = ink
    if !ink {
      notes.forEach { $0.stop() }
      notes = []
    }
    let key = music ? phase + weather : ""
    guard mix != key else { return }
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
      return
    }
    renderer.async { [weak self] in
      let data = Score.sky(phase, weather)
      DispatchQueue.main.async {
        guard let self, self.generation == token, UIApplication.shared.applicationState == .active
        else { return }
        guard let player = try? AVAudioPlayer(data: data) else {
          self.stop()
          return
        }
        player.numberOfLoops = -1
        player.volume = 0
        guard player.play() else {
          self.stop()
          return
        }
        self.fading?.stop()
        self.fading = self.bed
        self.fading?.setVolume(0, fadeDuration: 1.2)
        self.bed = player
        player.setVolume(0.62, fadeDuration: 1.2)
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.3) { [weak self] in
          guard let self, self.generation == token else { return }
          self.fading?.stop()
          self.fading = nil
        }
      }
    }
  }
  func sound(_ scene: String, _ pitch: Int, _ length: Double, _ pan: Double) {
    guard activated, UIApplication.shared.applicationState == .active else { return }
    if scene == "ink" {
      guard drawing, let player = try? AVAudioPlayer(data: Score.note(pitch, length)) else {
        return
      }
      notes.removeAll { !$0.isPlaying }
      if notes.count >= 8 { notes.removeFirst().stop() }
      player.pan = Float(pan)
      player.volume = 0.64
      notes.append(player)
      player.play()
    } else if !mix.isEmpty {
      accent = try? AVAudioPlayer(data: Score.release(scene))
      accent?.volume = 0.7
      accent?.play()
    }
  }
}
