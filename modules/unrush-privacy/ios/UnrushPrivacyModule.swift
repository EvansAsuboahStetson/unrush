import ExpoModulesCore
import UIKit
import UserNotifications
import WidgetKit
import UniformTypeIdentifiers

public final class UnrushPrivacyModule: Module {
  private let exporter = ThoughtExporter()
  private let files = ProtectedFiles()
  private let audio = Soundscape()
  private let lake = RainLake()
  private let cover = SceneCover()

  public func definition() -> ModuleDefinition {
    Name("UnrushPrivacy")

    AsyncFunction("shore") { (action: String) -> [Int] in
      try self.files.shore(action)
    }
    AsyncFunction("lakeRipple") {
      guard let group = Bundle.main.object(forInfoDictionaryKey: "LakeGroup") as? String,
            let url = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: group) else { return }
      let file = url.appendingPathComponent("ripple")
      try Data().write(to: file, options: [.atomic, .completeFileProtection])
      WidgetCenter.shared.reloadTimelines(ofKind: "Lake")
      DispatchQueue.main.asyncAfter(deadline: .now()+600) {
        if let date = try? file.resourceValues(forKeys: [.contentModificationDateKey]).contentModificationDate,
           date.timeIntervalSinceNow <= -599 { try? FileManager.default.removeItem(at: file) }
      }
    }
    AsyncFunction("cancelBoat") { (id: String) in
      let center = UNUserNotificationCenter.current()
      center.removePendingNotificationRequests(withIdentifiers: [id])
      center.removeDeliveredNotifications(withIdentifiers: [id])
    }
    AsyncFunction("boatBell") { (id: String, timestamp: Double, message: String) async throws -> Bool in
      let center = UNUserNotificationCenter.current()
      guard try await center.requestAuthorization(options: [.alert]) else { return false }
      let delay = timestamp / 1000 - Date().timeIntervalSince1970
      guard delay > 0 else { return false }
      let content = UNMutableNotificationContent()
      content.body = message
      let trigger = UNTimeIntervalNotificationTrigger(timeInterval: max(1,delay), repeats: false)
      try await center.add(UNNotificationRequest(identifier: id, content: content, trigger: trigger))
      return true
    }
    AsyncFunction("postcard") { (line: String) in
      guard let presenter = self.appContext?.utilities?.currentViewController(),
            let url = Bundle.main.url(forResource: "dream-lake", withExtension: "jpg", subdirectory: "assets/assets"),
            let lake = UIImage(contentsOfFile: url.path) else { throw CocoaError(.fileReadUnknown) }
      let format = UIGraphicsImageRendererFormat()
      format.scale = 1
      let image = UIGraphicsImageRenderer(size: CGSize(width: 898, height: 1500), format: format).image { _ in
        lake.draw(at: .zero)
        let style = NSMutableParagraphStyle()
        style.alignment = .center
        (line as NSString).draw(in: CGRect(x: 32,y: 1250,width: 834,height: 210),
          withAttributes: [.paragraphStyle: style, .foregroundColor: UIColor.white,
            .font: UIFont(name:"Georgia-Italic",size:44) ?? UIFont.systemFont(ofSize:44)])
      }
      let sheet = UIActivityViewController(activityItems:[image],applicationActivities:nil)
      sheet.popoverPresentationController?.sourceView = presenter.view
      presenter.present(sheet,animated:true)
    }.runOnQueue(.main)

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

  private let shoreLock = NSLock()
  func shore(_ action: String) throws -> [Int] {
    shoreLock.lock()
    defer { shoreLock.unlock() }
    let file = try root().appendingPathComponent("shore")
    if action == "clear" {
      if try exists(file) { try fm.removeItem(at: file) }
      return []
    }
    guard try !exists(marker()) else { throw CocoaError(.fileWriteNoPermission) }
    let present = try exists(file)
    if !present && action != "enable" { return [] }
    var map = present ? try Data(contentsOf: file) : Data(repeating: 0,count: 96)
    if action == "drop", let i = map.indices.filter({map[$0] == 0}).randomElement() {
      map[i] = UInt8.random(in: 1...255)
    }
    if action != "read" {
      try secureDirectory(root())
      try map.write(to:file,options:[.atomic,.completeFileProtection])
    }
    return map.map(Int.init)
  }

  func removeFiles() throws {
    _ = try shore("clear")
    UNUserNotificationCenter.current().removeAllPendingNotificationRequests()
    UNUserNotificationCenter.current().removeAllDeliveredNotifications()
    if let group = Bundle.main.object(forInfoDictionaryKey:"LakeGroup") as? String,
       let url = fm.containerURL(forSecurityApplicationGroupIdentifier:group) {
      let file = url.appendingPathComponent("ripple")
      if try exists(file) { try fm.removeItem(at:file) }
      WidgetCenter.shared.reloadTimelines(ofKind:"Lake")
    }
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
