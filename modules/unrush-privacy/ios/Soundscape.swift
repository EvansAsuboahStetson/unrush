// Accelerometer z is +1 g with the display resting face down. Separate thresholds
// and short dwell times reject a passing tilt and slight table movement.
struct LakeGesture {
  enum Phase: String { case ready, raining, clear }
  private(set) var phase = Phase.ready
  private var since: Double?

  mutating func observe(z: Double, at time: Double) {
    guard phase != .clear, phase == .ready ? z > 0.88 : z < 0.63 else {
      since = nil
      return
    }
    guard let since else { since = time; return }
    if time - since >= (phase == .ready ? 0.32 : 0.15) {
      phase = phase == .ready ? .raining : .clear
      self.since = nil
    }
  }
  mutating func pause() { since = nil }
}

#if canImport(UIKit)
import CoreMotion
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

// Separate from the foreground score. No motion reads while inactive and no
// background work other than the one finite track the listener requested.
final class RainLake: NSObject, AVAudioPlayerDelegate {
  private let motion = CMMotionManager()
  private var gesture = LakeGesture()
  private var phase = LakeGesture.Phase.ready
  private var manual = false
  private var enabled = false
  private var failed = false
  private var player: AVAudioPlayer?
  private var volume: NSKeyValueObservation?
  private var buffer: Data?
  private var generation = 0
  private var report: (([String: Any]) -> Void)?

  override init() {
    super.init()
    let center = NotificationCenter.default
    center.addObserver(self, selector: #selector(pause), name: UIApplication.willResignActiveNotification, object: nil)
    center.addObserver(self, selector: #selector(watch), name: UIApplication.didBecomeActiveNotification, object: nil)
    center.addObserver(self, selector: #selector(interrupted), name: AVAudioSession.interruptionNotification, object: nil)
    center.addObserver(self, selector: #selector(route), name: AVAudioSession.routeChangeNotification, object: nil)
  }

  func command(_ action: String, send: @escaping ([String: Any]) -> Void) {
    if action == "open" {
      close()
      report = send
      phase = .ready
      gesture = LakeGesture()
      manual = false
      failed = false
      watch()
    }
    guard report != nil else { return }
    switch action {
    case "close": close()
    case "sound" where phase != .clear && !enabled && UIApplication.shared.applicationState == .active:
      failed = false
      enabled = true
      volume = AVAudioSession.sharedInstance().observe(\.outputVolume) { [weak self] _, _ in
        DispatchQueue.main.async { [weak self] in self?.publish() }
      }
      generation += 1
      let token = generation
      DispatchQueue.global(qos: .userInitiated).async { [weak self] in
        let data = Score.rain()
        DispatchQueue.main.async { [weak self] in
          guard let self, self.generation == token else { return }
          self.buffer = data
          self.play()
          self.publish()
        }
      }
    case "mute": silence()
    case "start" where phase == .ready:
      manual = true
      phase = .raining
      pause()
      play()
    case "finish": finish()
    default: break
    }
    publish()
  }

  private func publish() {
    report?(["phase": phase.rawValue, "sound": enabled, "failed": failed,
             "muted": enabled && AVAudioSession.sharedInstance().outputVolume == 0,
             "sensor": motion.isAccelerometerAvailable])
  }

  @objc private func watch() {
    guard report != nil, UIApplication.shared.applicationState == .active else { return }
    publish()
    guard !manual, phase != .clear, motion.isAccelerometerAvailable, !motion.isAccelerometerActive else { return }
    motion.accelerometerUpdateInterval = 0.1
    motion.startAccelerometerUpdates(to: .main) { [weak self] sample, _ in
      guard let self, self.report != nil, !self.manual, self.phase != .clear,
            UIApplication.shared.applicationState == .active, let sample else { return }
      self.gesture.observe(z: sample.acceleration.z, at: sample.timestamp)
      guard self.phase != self.gesture.phase else { return }
      self.phase = self.gesture.phase
      if self.phase == .clear { self.finish() } else { self.play() }
      self.publish()
    }
  }

  @objc private func pause() {
    motion.stopAccelerometerUpdates()
    gesture.pause()
    if phase == .ready && enabled { silence(); publish() }
  }

  private func play() {
    guard phase == .raining, enabled, let buffer, player == nil,
          UIApplication.shared.applicationState == .active else { return }
    do {
      let track = try AVAudioPlayer(data: buffer)
      track.delegate = self
      let session = AVAudioSession.sharedInstance()
      try session.setCategory(.playback, mode: .default, options: [.mixWithOthers])
      try session.setActive(true)
      player = track
      if !track.play() { throw Soundscape.PlaybackFailure.unavailable }
    } catch {
      failed = true
      silence()
    }
  }

  func audioPlayerDidFinishPlaying(_ track: AVAudioPlayer, successfully flag: Bool) {
    guard player === track else { return }
    finish()
    publish()
  }

  @objc private func interrupted(_ event: Notification) {
    if event.userInfo?[AVAudioSessionInterruptionTypeKey] as? UInt == AVAudioSession.InterruptionType.began.rawValue {
      cancelAudio()
    }
  }
  @objc private func route(_ event: Notification) {
    if event.userInfo?[AVAudioSessionRouteChangeReasonKey] as? UInt == AVAudioSession.RouteChangeReason.oldDeviceUnavailable.rawValue {
      cancelAudio()
    }
  }
  private func cancelAudio() {
    DispatchQueue.main.async { [weak self] in
      guard let self, self.enabled else { return }
      self.silence()
      self.publish()
    }
  }
  private func silence() {
    generation += 1
    enabled = false
    volume = nil
    buffer = nil
    guard let player else { return }
    player.stop()
    self.player = nil
    try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
  }
  private func finish() {
    phase = .clear
    pause()
    silence()
  }
  func close() {
    report = nil
    finish()
  }
}
#endif
