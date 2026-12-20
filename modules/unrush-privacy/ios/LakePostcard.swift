import AVFoundation
import UIKit

private final class Autograph: UIView {
  var lines = [[CGPoint]]() { didSet { setNeedsDisplay() } }
  private var drawing = false
  private func append(_ touches: Set<UITouch>, _ event: UIEvent?) {
    guard drawing, let touch = touches.first, bounds.width > 0, bounds.height > 0 else { return }
    for sample in event?.coalescedTouches(for: touch) ?? [touch] {
      let p = sample.location(in: self)
      guard bounds.contains(p) else {
        drawing = false
        return
      }
      let normalized = CGPoint(x: p.x / bounds.width, y: p.y / bounds.height)
      if lines.last?.last == normalized { continue }
      lines[lines.count - 1].append(normalized)
    }
  }
  override func touchesBegan(_ touches: Set<UITouch>, with event: UIEvent?) {
    drawing = true
    lines.append([])
    append(touches, event)
  }
  override func touchesMoved(_ touches: Set<UITouch>, with event: UIEvent?) {
    append(touches, event)
  }
  override func touchesEnded(_ touches: Set<UITouch>, with event: UIEvent?) {
    append(touches, event)
    drawing = false
  }
  override func touchesCancelled(_ touches: Set<UITouch>, with event: UIEvent?) {
    drawing = false
  }
  override func draw(_ rect: CGRect) {
    guard let c = UIGraphicsGetCurrentContext() else { return }
    c.setStrokeColor(UIColor.white.cgColor)
    PostcardArt.drawInk(lines, in: bounds, context: c)
  }
}

final class LakePostcard: UIViewController, UIScrollViewDelegate {
  private let input: CardInput
  private var art: PostcardArt
  private let page = UIStackView(), buttons = UIStackView(), preview = UIImageView(),
    pad = Autograph()
  private let address = UITextField(), status = UILabel()
  private var share = UIButton(), movie = UIButton(), flip = UIButton(), ratio = UIButton(),
    caption = UIButton()
  private let scroll = UIScrollView()
  private let signing = UIStackView()
  private var signButton = UIButton()
  private var task: Task<Void, Never>?
  private var clip: URL?
  private var playback: AVPlayerLayer?
  private var loop: AVPlayerLooper?
  private var sharing = false
  var reduce: Bool { input.reduced || UIAccessibility.isReduceMotionEnabled }
  private func text(_ id: String) -> String { input.copy[id] ?? "" }
  private nonisolated static var folder: URL {
    FileManager.default.temporaryDirectory.appendingPathComponent("UnrushCards", isDirectory: true)
  }
  nonisolated static func purgeAbandonedClips() { try? FileManager.default.removeItem(at: folder) }
  init(_ json: String) throws {
    let value = try JSONDecoder().decode(CardInput.self, from: Data(json.utf8))
    input = value
    art = try PostcardArt(value.scene)
    super.init(nibName: nil, bundle: nil)
    modalPresentationStyle = .fullScreen
    overrideUserInterfaceStyle = .dark
  }
  required init?(coder: NSCoder) { nil }
  private func button(_ title: String, _ action: @escaping (LakePostcard) -> Void) -> UIButton {
    var cfg = UIButton.Configuration.tinted()
    cfg.title = title
    cfg.cornerStyle = .capsule
    let b = UIButton(
      configuration: cfg,
      primaryAction: UIAction { [weak self] _ in
        guard let self else { return }
        self.view.endEditing(true)
        action(self)
      })
    b.heightAnchor.constraint(greaterThanOrEqualToConstant: 46).isActive = true
    return b
  }
  private func toggle(_ id: String, _ action: @escaping (LakePostcard, Bool) -> Void) {
    let control = UISwitch()
    control.accessibilityLabel = text(id)
    control.accessibilityIdentifier = "card-\(id)"
    control.addAction(
      UIAction { [weak self, weak control] _ in
        guard let self, let control else { return }
        action(self, control.isOn)
        self.refresh()
      }, for: .valueChanged)
    let row = UIStackView(arrangedSubviews: [label(text(id)), control])
    row.alignment = .center
    row.spacing = 8
    row.heightAnchor.constraint(greaterThanOrEqualToConstant: 44).isActive = true
    buttons.addArrangedSubview(row)
  }
  private func label(_ s: String) -> UILabel {
    let l = UILabel()
    l.text = s
    l.numberOfLines = 0
    l.font = .preferredFont(forTextStyle: .body)
    l.adjustsFontForContentSizeCategory = true
    return l
  }
  override func viewDidLoad() {
    super.viewDidLoad()
    view.backgroundColor = UIColor(red: 0.02, green: 0.11, blue: 0.15, alpha: 1)
    view.tintColor = UIColor(red: 1, green: 0.9, blue: 0.71, alpha: 1)
    let title = label(text("title"))
    title.textAlignment = .center
    let bar = UIStackView(arrangedSubviews: [
      button(text("back")) { $0.close() }, title, button(text("exit")) { $0.close() },
    ])
    bar.spacing = 10
    share = button(text("movie")) { editor in
      if editor.scroll.contentOffset.y > 2 {
        editor.showPreview()
      } else if let url = editor.clip {
        editor.presentShare(url)
      } else {
        editor.toggleClip()
      }
    }
    var action = UIButton.Configuration.filled()
    action.title = text("movie")
    action.cornerStyle = .capsule
    action.baseBackgroundColor = view.tintColor
    action.baseForegroundColor = view.backgroundColor
    share.configuration = action
    let root = UIStackView(arrangedSubviews: [bar, scroll, signing, share])
    signing.isHidden = true
    signing.axis = .vertical
    signing.spacing = 16
    root.axis = .vertical
    root.spacing = 10
    root.translatesAutoresizingMaskIntoConstraints = false
    view.addSubview(root)
    let safe = view.safeAreaLayoutGuide
    scroll.delegate = self
    scroll.keyboardDismissMode = .onDrag
    page.translatesAutoresizingMaskIntoConstraints = false
    scroll.addSubview(page)
    for stack in [page, buttons] {
      stack.axis = .vertical
      stack.spacing = 12
    }
    NSLayoutConstraint.activate([
      root.topAnchor.constraint(equalTo: safe.topAnchor),
      root.bottomAnchor.constraint(equalTo: view.keyboardLayoutGuide.topAnchor, constant: -6),
      root.leftAnchor.constraint(equalTo: safe.leftAnchor, constant: 20),
      root.rightAnchor.constraint(equalTo: safe.rightAnchor, constant: -20),
      page.widthAnchor.constraint(equalTo: scroll.frameLayoutGuide.widthAnchor),
      page.leftAnchor.constraint(equalTo: scroll.contentLayoutGuide.leftAnchor),
      page.topAnchor.constraint(equalTo: scroll.contentLayoutGuide.topAnchor),
      page.rightAnchor.constraint(equalTo: scroll.contentLayoutGuide.rightAnchor),
      page.bottomAnchor.constraint(equalTo: scroll.contentLayoutGuide.bottomAnchor, constant: -18),
    ])
    preview.contentMode = .scaleAspectFit
    preview.isAccessibilityElement = true
    preview.setContentCompressionResistancePriority(.defaultLow, for: .vertical)
    preview.setContentCompressionResistancePriority(.defaultLow, for: .horizontal)
    preview.accessibilityIdentifier = "card-preview"
    page.addArrangedSubview(preview)
    preview.heightAnchor.constraint(equalTo: view.heightAnchor, multiplier: 0.41).isActive = true
    status.numberOfLines = 0
    status.textAlignment = .center
    status.font = .preferredFont(forTextStyle: .footnote)
    status.adjustsFontForContentSizeCategory = true
    page.addArrangedSubview(status)
    movie = button(text("share")) { editor in
      if editor.task != nil || editor.clip != nil {
        editor.clearClip()
        editor.refresh()
      } else if let image = editor.preview.image {
        editor.presentShare(image)
      }
    }
    page.addArrangedSubview(movie)
    page.addArrangedSubview(buttons)
    flip = button("") { editor in
      editor.art.back.toggle()
      if editor.reduce {
        editor.refresh()
      } else {
        UIView.transition(
          with: editor.preview, duration: 0.44, options: .transitionFlipFromRight,
          animations: { editor.refresh() })
      }
    }
    ratio = button("") {
      $0.art.story.toggle()
      $0.refresh()
    }
    let choices = UIStackView(arrangedSubviews: [flip, ratio])
    choices.spacing = 8
    choices.distribution = .fillEqually
    buttons.addArrangedSubview(choices)
    buttons.addArrangedSubview(label(text("caption")))
    caption = button("") { _ in }
    caption.showsMenuAsPrimaryAction = true
    buttons.addArrangedSubview(caption)
    toggle("mark") { $0.art.stamp = $1 }
    if ["night", "dusk"].contains(input.scene.phase) { toggle("lunar") { $0.art.lunar = $1 } }
    buttons.addArrangedSubview(label(text("timeHint")))
    toggle("brand") { $0.art.brand = $1 }
    toggle("address") { editor, on in
      editor.address.isHidden = !on
      if on {
        editor.address.becomeFirstResponder()
      } else {
        editor.address.text = ""
        editor.art.address = ""
      }
    }
    address.accessibilityIdentifier = "card-name"
    address.isHidden = true
    address.placeholder = text("placeholder")
    address.borderStyle = .roundedRect
    address.autocorrectionType = .no
    address.spellCheckingType = .no
    address.returnKeyType = .done
    address.addAction(
      UIAction { [weak self] _ in
        guard let self else { return }
        let value = String((self.address.text ?? "").prefix(38))
        self.address.text = value
        self.art.address = value
        self.refresh()
      }, for: .editingChanged)
    address.addAction(
      UIAction { [weak self] _ in
        self?.view.endEditing(true)
        self?.showPreview()
      }, for: .editingDidEndOnExit)
    address.addAction(
      UIAction { [weak self] _ in
        DispatchQueue.main.asyncAfter(deadline: .now() + 0.4) { [weak self] in
          guard let self else { return }
          self.scroll.scrollRectToVisible(
            self.address.convert(self.address.bounds, to: self.scroll), animated: !self.reduce)
        }
      }, for: .editingDidBegin)
    buttons.addArrangedSubview(address)
    signButton = button(text("sign")) { editor in
      editor.pad.lines = editor.art.ink
      editor.setSigning(true)
    }
    signButton.accessibilityIdentifier = "card-sign"
    buttons.addArrangedSubview(signButton)
    pad.accessibilityIdentifier = "signature-pad"
    pad.isAccessibilityElement = true
    pad.accessibilityLabel = text("draw")
    pad.accessibilityTraits = .allowsDirectInteraction
    pad.backgroundColor = UIColor.white.withAlphaComponent(0.12)
    pad.layer.cornerRadius = 18
    pad.clipsToBounds = true
    let area = UIView()
    area.addSubview(pad)
    pad.translatesAutoresizingMaskIntoConstraints = false
    let fit = pad.widthAnchor.constraint(equalTo: area.widthAnchor)
    fit.priority = .defaultHigh
    NSLayoutConstraint.activate([
      pad.centerXAnchor.constraint(equalTo: area.centerXAnchor),
      pad.centerYAnchor.constraint(equalTo: area.centerYAnchor),
      pad.heightAnchor.constraint(equalTo: pad.widthAnchor, multiplier: 160.0 / 385),
      pad.widthAnchor.constraint(lessThanOrEqualTo: area.widthAnchor),
      pad.heightAnchor.constraint(lessThanOrEqualTo: area.heightAnchor), fit,
    ])
    signing.addArrangedSubview(label(text("draw")))
    signing.addArrangedSubview(area)
    let edit = UIStackView(arrangedSubviews: [
      button(text("undo")) { editor in
        if !editor.pad.lines.isEmpty { editor.pad.lines.removeLast() }
      },
      button(text("clear")) { $0.pad.lines = [] },
    ])
    let finish = UIStackView(arrangedSubviews: [
      button(text("cancelInk")) { $0.setSigning(false) },
      button(text("done")) { editor in
        editor.art.ink = editor.pad.lines.filter { !$0.isEmpty }
        editor.setSigning(false)
        editor.refresh()
        editor.showPreview()
      },
    ])
    for row in [edit, finish] {
      row.distribution = .fillEqually
      row.spacing = 10
      signing.addArrangedSubview(row)
    }
    NotificationCenter.default.addObserver(
      self, selector: #selector(background), name: UIApplication.didEnterBackgroundNotification,
      object: nil)
    refresh()
  }
  override func viewDidLayoutSubviews() {
    super.viewDidLayoutSubviews()
    playback?.frame = preview.bounds
  }
  func scrollViewDidScroll(_ scrollView: UIScrollView) {
    let title = text(scroll.contentOffset.y > 2 ? "preview" : clip == nil ? "movie" : "shareMovie")
    if share.configuration?.title != title { share.configuration?.title = title }
  }
  private func showPreview() { scroll.setContentOffset(.zero, animated: !reduce) }
  private func setSigning(_ on: Bool) {
    scroll.isHidden = on
    share.isHidden = on
    signing.isHidden = !on
    if !on { pad.lines = [] }
    UIAccessibility.post(notification: .screenChanged, argument: on ? pad : nil)
  }
  private func clearInk() {
    pad.lines = []
    pad.setNeedsDisplay()
    art.ink = []
  }
  private func refresh() {
    signButton.configuration?.title = text(art.ink.isEmpty ? "sign" : "editSign")
    flip.configuration?.title = text(art.back ? "front" : "reverse")
    ratio.configuration?.title = text(art.story ? "classic" : "story")
    caption.configuration?.title = art.caption
    caption.menu = UIMenu(
      children: [input.scene.caption, text("neutral"), text("rain")].map { value in
        UIAction(title: value, state: value == art.caption ? .on : .off) { [weak self] _ in
          self?.art.caption = value
          self?.refresh()
          self?.showPreview()
        }
      })
    preview.image = art.image()
    preview.accessibilityValue = art.ink.isEmpty ? nil : text("signed")
    preview.accessibilityLabel = [
      art.address, art.caption, art.stamp ? input.scene.stamp : "", art.brand ? "unrush" : "",
    ].joined(separator: " ")
    status.text = text("note")
  }
  private func toggleClip() {
    guard task == nil, clip == nil else { return }
    do {
      try FileManager.default.createDirectory(
        at: Self.folder, withIntermediateDirectories: true,
        attributes: [.protectionKey: FileProtectionType.complete])
    } catch {
      status.text = text("error")
      return
    }
    let url = Self.folder.appendingPathComponent(UUID().uuidString + ".mp4")
    let snapshot = art
    let gentle = reduce
    share.isEnabled = false
    buttons.isHidden = true
    status.text = text("busy")
    movie.configuration?.title = text("stop")
    showPreview()
    task = Task { [weak self] in
      do {
        try await snapshot.encode(to: url, gentle: gentle)
        try Task.checkCancellation()
        guard let self else {
          try? FileManager.default.removeItem(at: url)
          return
        }
        self.clip = url
        let player = AVQueuePlayer()
        self.loop = AVPlayerLooper(player: player, templateItem: AVPlayerItem(url: url))
        let layer = AVPlayerLayer(player: player)
        layer.frame = self.preview.bounds
        self.preview.layer.addSublayer(layer)
        self.playback = layer
        player.play()
        self.status.text = self.text("ready")
        self.share.configuration?.title = self.text("shareMovie")
        self.share.isEnabled = true
      } catch {
        try? FileManager.default.removeItem(at: url)
        if !Task.isCancelled {
          self?.clearClip()
          self?.status.text = self?.text("error")
        }
      }
    }
  }
  private func clearClip() {
    task?.cancel()
    task = nil
    playback?.player?.pause()
    playback?.removeFromSuperlayer()
    playback = nil
    loop = nil
    if let clip { try? FileManager.default.removeItem(at: clip) }
    clip = nil
    buttons.isHidden = false
    share.isEnabled = true
    share.configuration?.title = text("movie")
    movie.configuration?.title = text("share")
  }
  private func presentShare<T>(_ item: T) {
    guard !sharing else { return }
    guard preview.bounds.height > 0, preview.bounds.width > 0 else { return }
    if scroll.contentOffset.y > 2 {
      showPreview()
      return
    }
    let sheet = UIActivityViewController(activityItems: [item], applicationActivities: nil)
    sheet.popoverPresentationController?.sourceView = share
    sheet.completionWithItemsHandler = { [weak self] _, _, _, _ in
      DispatchQueue.main.async { [weak self] in
        guard let self else { return }
        self.sharing = false
        self.clearClip()
        self.refresh()
      }
    }
    sharing = true
    present(sheet, animated: !reduce)
  }
  @objc private func background() {
    if !signing.isHidden { setSigning(false) }
    clearInk()
    address.text = ""
    art.address = ""
    if !sharing { clearClip() }
    refresh()
  }
  private func close() {
    clearClip()
    clearInk()
    address.text = ""
    art.address = ""
    preview.image = nil
    dismiss(animated: !reduce)
  }
}
