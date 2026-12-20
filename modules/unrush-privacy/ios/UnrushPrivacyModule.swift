import ExpoModulesCore
import UIKit
import UniformTypeIdentifiers

public final class UnrushPrivacyModule: Module {
  private let exporter = ThoughtExporter()
  private let files = ProtectedFiles()
  private let audio = Soundscape()
  private let lake = RainLake()
  private let cover = SceneCover()

  public func definition() -> ModuleDefinition {
    Name("UnrushPrivacy")

    Events("onRainLake")
    AsyncFunction("rainLake") { (action: String) in
      if action == "open" { self.audio.stop() }
      self.lake.command(action) { [weak self] status in self?.sendEvent("onRainLake", status) }
    }.runOnQueue(.main)
    OnDestroy { [weak self] in self?.lake.close() }

    AsyncFunction("configureSound") {
      (phase: String, weather: String, music: Bool, ink: Bool, world: String, promise: Promise) in
      do {
        try self.audio.configure(phase, weather, music, ink, world) { status in
          if status == "stopped" {
            promise.reject("PLAYBACK_FAILED", "Audio could not start.")
          } else {
            promise.resolve(status)
          }
        }
      } catch { promise.reject("SESSION_FAILED", "Audio is unavailable.") }
    }.runOnQueue(.main)
    AsyncFunction("soundStatus") {
      self.audio.status()
    }.runOnQueue(.main)
    AsyncFunction("playTone") { (scene: String, pitch: Int, length: Double, pan: Double) in
      try self.audio.sound(scene, pitch, length, pan)
    }.runOnQueue(.main)
    AsyncFunction("softTouch") {
      UIImpactFeedbackGenerator(style: .soft).impactOccurred(intensity: 0.5)
    }.runOnQueue(.main)

    View(PassageView.self) {
      Prop("timedWorld") { (view, value: Bool) in view.timedWorld = value }
      Prop("worldProgress") { (view, value: Double) in view.worldProgress = value }
      Prop("worldStill") { (view, value: Bool) in view.worldStill = value }
      Prop("pulse") { (view, value: Int) in view.pulse = value }
      Prop("liveWater") { (view, value: Bool) in view.liveWater = value }
      Prop("paperURI") { (view, value: String) in view.paperURI = value }
      Prop("scene") { (view, value: String) in view.scene = value }
      Prop("words") { (view, value: String) in view.words = value }
      Prop("ink") { (view, value: String) in view.ink = value }
      Events("onTrace")
      Prop("interactive") { (view, value: Bool) in view.isUserInteractionEnabled = value }
      Prop("practice") { (view, value: Int) in view.practice = value }
      Prop("motion") { (view, value: Bool) in view.motion = value }
      Prop("released") { (view, value: Bool) in view.released = value }
    }

    AsyncFunction("exportThoughts") { (json: String, promise: Promise) in
      self.exporter.choose(json, presenter: self.appContext?.utilities?.currentViewController(), promise: promise)
    }.runOnQueue(.main)

    AsyncFunction("startCover") {
      self.cover.start()
    }.runOnQueue(.main)

    AsyncFunction("reveal") {
      self.cover.reveal()
    }.runOnQueue(.main)

    AsyncFunction("inspect") { try self.files.inspect() }
    AsyncFunction("directory") { try self.files.prepare().path }
    AsyncFunction("protect") { try self.files.protect() }
    AsyncFunction("markWipe") { try self.files.markWipe() }
    AsyncFunction("removeFiles") { try self.files.removeFiles() }
    AsyncFunction("clearWipe") { try self.files.clearWipe() }
  }
}

private final class ProtectedFiles {
  private let fm = FileManager.default
  private let attributes: [FileAttributeKey: Any] = [.protectionKey: FileProtectionType.complete]

  private func root() throws -> URL {
    let support = try fm.url(
      for: .applicationSupportDirectory, in: .userDomainMask,
      appropriateFor: nil, create: true)
    return support.appendingPathComponent("UnrushPrivate", isDirectory: true)
  }

  private func databaseDirectory() throws -> URL {
    try root().appendingPathComponent("Database", isDirectory: true)
  }

  private func marker() throws -> URL {
    try root().appendingPathComponent("wipe-pending")
  }

  private func exists(_ url: URL) throws -> Bool {
    do {
      _ = try fm.attributesOfItem(atPath: url.path)
      return true
    } catch let error as CocoaError
      where error.code == .fileNoSuchFile || error.code == .fileReadNoSuchFile
    {
      return false
    }
  }

  private func secureDirectory(_ input: URL) throws {
    var url = input
    try fm.createDirectory(at: url, withIntermediateDirectories: true, attributes: attributes)
    try fm.setAttributes(attributes, ofItemAtPath: url.path)
    var values = URLResourceValues()
    values.isExcludedFromBackup = true
    try url.setResourceValues(values)
    guard try url.resourceValues(forKeys: [.isExcludedFromBackupKey]).isExcludedFromBackup == true
    else {
      throw CocoaError(.fileWriteUnknown)
    }
  }

  func prepare() throws -> URL {
    try secureDirectory(root())
    let dir = try databaseDirectory()
    try secureDirectory(dir)
    return dir
  }

  func inspect() throws -> [String: Bool] {
    let directory = try databaseDirectory()
    let directoryExists = try exists(directory)
    let entries = directoryExists ? try fm.contentsOfDirectory(atPath: directory.path) : []
    return [
      "dbExists": entries.contains("unrush.db"),
      "remnants": entries.contains { $0 != "unrush.db" },
      "wipePending": try exists(marker()),
    ]
  }

  func protect() throws {
    let directory = try prepare()
    for entry in try fm.contentsOfDirectory(at: directory, includingPropertiesForKeys: nil) {
      try fm.setAttributes(attributes, ofItemAtPath: entry.path)
      var url = entry
      var values = URLResourceValues()
      values.isExcludedFromBackup = true
      try url.setResourceValues(values)
    }
  }

  func markWipe() throws {
    try secureDirectory(root())
    try Data([1]).write(to: marker(), options: [.atomic, .completeFileProtection])
  }

  func removeFiles() throws {
    let directory = try databaseDirectory()
    if try exists(directory) { try fm.removeItem(at: directory) }
  }

  func clearWipe() throws {
    let file = try marker()
    if try exists(file) { try fm.removeItem(at: file) }
  }
}

private final class SceneCover {
  private var observation: NSObjectProtocol?
  private var covers: [UIView] = []

  func start() {
    guard observation == nil else { return }
    observation = NotificationCenter.default.addObserver(
      forName: UIScene.willDeactivateNotification, object: nil, queue: .main
    ) { [weak self] notification in
      guard let scene = notification.object as? UIWindowScene else { return }
      self?.obscure(scene)
    }
  }

  private func obscure(_ scene: UIWindowScene) {
    for window in scene.windows where !window.isHidden && window.windowLevel == .normal {
      guard !covers.contains(where: { $0.superview === window }) else { continue }
      window.endEditing(true)
      let cover = UIView(frame: window.bounds)
      cover.backgroundColor = UIColor(red: 20 / 255, green: 36 / 255, blue: 31 / 255, alpha: 1)
      cover.autoresizingMask = [.flexibleWidth, .flexibleHeight]
      cover.accessibilityViewIsModal = true
      window.addSubview(cover)
      covers.append(cover)
    }
  }

  func reveal() {
    covers.removeAll { cover in
      guard cover.window?.windowScene?.activationState == .foregroundActive || cover.window == nil
      else { return false }
      cover.removeFromSuperview()
      return true
    }
  }

  deinit {
    if let observation { NotificationCenter.default.removeObserver(observation) }
  }
}

// No staging file or persistent folder permission. iOS supplies the chosen folder.
private final class ThoughtExporter: NSObject, UIDocumentPickerDelegate {
  private weak var picker: UIDocumentPickerViewController?
  private var pending: (json: String, promise: Promise)?

  func choose(_ json: String, presenter: UIViewController?, promise: Promise) {
    guard pending == nil, let presenter, presenter.view.window != nil,
          presenter.presentedViewController == nil, UIApplication.shared.applicationState == .active else {
      promise.reject("EXPORT_UNAVAILABLE", "Export is unavailable.")
      return
    }
    let panel = UIDocumentPickerViewController(forOpeningContentTypes: [.folder])
    panel.delegate = self
    panel.allowsMultipleSelection = false
    panel.isModalInPresentation = true
    pending = (json, promise)
    picker = panel
    NotificationCenter.default.addObserver(self, selector: #selector(background),
      name: UIApplication.didEnterBackgroundNotification, object: nil)
    presenter.present(panel, animated: true)
  }

  private func clear() {
    NotificationCenter.default.removeObserver(self)
    picker = nil
    pending = nil
  }

  @objc private func background() {
    picker?.dismiss(animated: false)
    pending?.promise.resolve(false)
    clear()
  }

  func documentPickerWasCancelled(_ controller: UIDocumentPickerViewController) {
    guard picker === controller else { return }
    pending?.promise.resolve(false)
    clear()
  }

  func documentPicker(_ controller: UIDocumentPickerViewController, didPickDocumentsAt urls: [URL]) {
    guard picker === controller, let request = pending else { return }
    clear()
    guard let folder = urls.first, folder.startAccessingSecurityScopedResource() else {
      request.promise.reject("EXPORT_FAILED", "Folder unavailable.")
      return
    }
    DispatchQueue.global(qos: .userInitiated).async {
      defer { folder.stopAccessingSecurityScopedResource() }
      let file = folder.appendingPathComponent("Unrush-\(UUID().uuidString.prefix(12)).json")
      var error: NSError?
      var saved = false
      NSFileCoordinator().coordinate(writingItemAt: file, options: [], error: &error) { destination in
        do {
          try Data(request.json.utf8).write(to: destination, options: .atomic)
          saved = true
        } catch { saved = false }
      }
      if saved && error == nil { request.promise.resolve(true) }
      else { request.promise.reject("EXPORT_FAILED", "Could not save the copy.") }
    }
  }
}
