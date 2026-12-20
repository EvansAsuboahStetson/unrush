// Accelerometer z is +1 g with the display resting face down. Separate thresholds
// and short dwell times reject a passing tilt and slight table movement.
struct LakeGesture {
  enum Phase: String { case ready, raining, clear }
  private(set) var phase = Phase.ready
  private var since: Double?
  private var resuming = false

  mutating func observe(z: Double, at time: Double) {
    // The up edge may have happened while Core Motion was suspended.
    if resuming {
      resuming = false
      if phase == .raining && z < 0.5 { phase = .clear; return }
    }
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
  mutating func pause() { since = nil; resuming = phase == .raining }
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
  private var seconds = 90
  private let clock = ContinuousClock()
  private var deadline: ContinuousClock.Instant?
  private var endTimer: Timer?
  private var taps: Timer?
  private var haptics = false
  private let impact = UIImpactFeedbackGenerator(style: .light)
  private var thunder = false
  private var ripple: AVAudioPlayer?
  private var waitForLift = false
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
      waitForLift = false
      manual = false
      thunder = false
      seconds = 90
      haptics = false
      failed = false
      watch()
    }
    guard report != nil else { return }
    switch action {
    case "close": close()
    case "waitForLift": waitForLift = true
    case "noObject": waitForLift = false
    case "taps": haptics = true
    case "quiet": haptics = false; taps?.invalidate()
    case "thunder", "plain":
      guard phase == .ready else { return }
      thunder = action == "thunder"
      if enabled { renderRain() }
    case "wave0", "wave1", "wave2", "wave3":
      guard enabled, phase == .raining, player != nil,
            UIApplication.shared.applicationState == .active else { return }
      ripple = try? AVAudioPlayer(data: Score.note(Int(action.suffix(1)) ?? 0, 1.4))
      ripple?.volume = 0.32
      ripple?.play()
      return
    case "60", "90", "180", "300", "900", "1800":
      guard phase == .ready, let value = Int(action), value != seconds else { return }
      seconds = value
      if enabled { renderRain() }
    case "sound" where phase != .clear && !enabled && UIApplication.shared.applicationState == .active:
      failed = false
      enabled = true
      volume = AVAudioSession.sharedInstance().observe(\.outputVolume) { [weak self] _, _ in
        DispatchQueue.main.async { [weak self] in self?.publish() }
      }
      if !waitingAtShore { renderRain() }
    case "mute": silence()
    case "start" where phase == .ready:
      manual = true
      motion.stopAccelerometerUpdates()
      begin()
    case "finish": finish(reveal: true)
    default: break
    }
    publish()
  }

  private let renderer = DispatchQueue(label: "unrush.rain", qos: .userInitiated)
  private func renderRain() {
    buffer = nil
    let length = seconds
    let rumble = thunder
    generation += 1
    let token = generation
    renderer.async { [weak self] in
      let data = Score.rain(seconds: length, thunder: rumble)
      DispatchQueue.main.async { [weak self] in
        guard let self, self.generation == token else { return }
        self.buffer = data
        self.play()
        self.publish()
      }
    }
  }

  private func begin() {
    phase = .raining
    deadline = clock.now.advanced(by: .seconds(seconds))
    endTimer = Timer.scheduledTimer(withTimeInterval: Double(seconds), repeats: false) { [weak self] _ in
      self?.expire()
    }
    play()
    patter()
  }

  private func expire() {
    guard phase == .raining else { return }
    // End sound and taps on schedule. The object still needs a visible lift.
    if waitForLift && !manual {
      endTimer?.invalidate()
      deadline = nil
      taps?.invalidate()
      // Release audio resources, retaining only consent for the eventual lift.
      stopPlayback()
      publish()
      return
    }
    finish(reveal: true)
    publish()
  }

  private func patter() {
    guard haptics, phase == .raining, let deadline,
          UIApplication.shared.applicationState == .active else { return }
    let remaining = clock.now.duration(to: deadline)
    guard remaining > .zero else { return }
    let strength = min(1, Double(remaining.components.seconds) / 20)
    impact.impactOccurred(intensity: CGFloat(0.13 + 0.24 * strength))
    let delay = Double.random(in: 0.45...1.6) + 1.8 * (1 - strength)
    taps = Timer.scheduledTimer(withTimeInterval: delay, repeats: false) { [weak self] _ in
      self?.patter()
    }
  }

  private var waitingAtShore: Bool {
    phase == .raining && waitForLift && !manual && deadline == nil
  }

  private func publish() {
    report?(["thunder": thunder, "seconds": seconds, "haptics": haptics, "phase": phase.rawValue, "sound": enabled, "failed": failed,
             "muted": enabled && AVAudioSession.sharedInstance().outputVolume == 0,
             "sensor": motion.isAccelerometerAvailable])
  }

  @objc private func watch() {
    guard report != nil, UIApplication.shared.applicationState == .active else { return }
    if phase == .raining, let deadline, clock.now >= deadline { expire() }
    publish()
    if manual {
      if taps?.isValid != true { patter() }
      return
    }
    guard phase != .clear, motion.isAccelerometerAvailable, !motion.isAccelerometerActive else { return }
    motion.accelerometerUpdateInterval = 0.1
    motion.startAccelerometerUpdates(to: .main) { [weak self] sample, _ in
      guard let self, self.report != nil, !self.manual, self.phase != .clear,
            UIApplication.shared.applicationState == .active, let sample else { return }
      self.gesture.observe(z: sample.acceleration.z, at: sample.timestamp)
      guard self.phase != self.gesture.phase else {
        // On unlock, verify the phone is still down before restarting taps.
        if self.phase == .raining, sample.acceleration.z >= 0.63, self.taps?.isValid != true {
          self.patter()
        }
        return
      }
      if self.gesture.phase == .clear { self.finish(reveal: true) } else { self.begin() }
      self.publish()
    }
  }

  @objc private func pause() {
    motion.stopAccelerometerUpdates()
    gesture.pause()
    taps?.invalidate()
    taps = nil
    if phase == .clear { silence() }
    if enabled && player == nil && !waitingAtShore { silence(); publish() }
  }

  private func play() {
    guard phase == .raining, enabled, let buffer, player == nil,
          UIApplication.shared.applicationState == .active else { return }
    do {
      let track = try AVAudioPlayer(data: buffer)
      if let deadline {
        let left = clock.now.duration(to: deadline).components
        track.currentTime = max(0, Double(seconds) - Double(left.seconds) - Double(left.attoseconds) / 1e18)
      }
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
    if phase == .raining { expire() } else { silence(); publish() }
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
    enabled = false
    stopPlayback()
  }

  private func stopPlayback() {
    generation += 1
    ripple = nil
    volume = nil
    buffer = nil
    guard let player else { return }
    player.stop()
    self.player = nil
    try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
  }
  private func finish(reveal: Bool = false) {
    let audible = seconds < 900 && phase == .raining && reveal && enabled && (player != nil || waitingAtShore)
      && UIApplication.shared.applicationState == .active
    endTimer?.invalidate()
    deadline = nil
    ripple = nil
    phase = .clear
    motion.stopAccelerometerUpdates()
    taps?.invalidate()
    if audible, let tail = try? AVAudioPlayer(data: Score.clearing()) {
      if player == nil {
        do {
          let session = AVAudioSession.sharedInstance()
          try session.setCategory(.playback, mode: .default, options: [.mixWithOthers])
          try session.setActive(true)
        } catch {
          silence()
          return
        }
      }
      player?.stop()
      tail.delegate = self
      player = tail
      if tail.play() { return }
    }
    silence()
  }
  func close() {
    report = nil
    finish()
  }
}
#endif
