import AVFoundation
import UIKit

private final class Autograph: UIView {
  var lines = [[CGPoint]]()
  var changed: () -> Void = {}
  private func add(_ touches: Set<UITouch>) {
    guard let p = touches.first?.location(in: self), bounds.width > 0, bounds.height > 0,
      !lines.isEmpty, lines[lines.count - 1].count < 512
    else { return }
    lines[lines.count - 1].append(
      CGPoint(x: min(1, max(0, p.x / bounds.width)), y: min(1, max(0, p.y / bounds.height))))
    setNeedsDisplay()
  }
  override func touchesBegan(_ touches: Set<UITouch>, with event: UIEvent?) {
    guard lines.count < 48 else { return }
    lines.append([])
    add(touches)
  }
  override func touchesMoved(_ touches: Set<UITouch>, with event: UIEvent?) { add(touches) }
  override func touchesEnded(_ touches: Set<UITouch>, with event: UIEvent?) { changed() }
  override func touchesCancelled(_ touches: Set<UITouch>, with event: UIEvent?) { changed() }
  override func draw(_ rect: CGRect) {
    UIColor.white.setStroke()
    for line in lines {
      let path = UIBezierPath()
      path.lineWidth = 2
      path.lineCapStyle = .round
      for (i, p) in line.enumerated() {
        let v = CGPoint(x: p.x * bounds.width, y: p.y * bounds.height)
        if i == 0 { path.move(to: v) }
        path.addLine(to: v)
      }
      path.stroke()
    }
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
    share = button(text("share")) { $0.presentShare() }
    var action = UIButton.Configuration.filled()
    action.title = text("share")
    action.cornerStyle = .capsule
    action.baseBackgroundColor = view.tintColor
    action.baseForegroundColor = view.backgroundColor
    share.configuration = action
    let root = UIStackView(arrangedSubviews: [bar, scroll, share])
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
    movie = button(text("movie")) { $0.toggleClip() }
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
    let box = UIStackView(arrangedSubviews: [
      label(text("draw")), pad,
      button(text("clear")) {
        $0.clearInk()
        $0.refresh()
      },
    ])
    box.axis = .vertical
    box.spacing = 8
    box.isHidden = true
    toggle("sign") { editor, on in
      box.isHidden = !on
      if !on { editor.clearInk() }
    }
    pad.heightAnchor.constraint(equalTo: pad.widthAnchor, multiplier: 112 / 385.0).isActive = true
    pad.backgroundColor = UIColor.white.withAlphaComponent(0.1)
    pad.layer.cornerRadius = 14
    pad.clipsToBounds = true
    pad.changed = { [weak self] in
      guard let self else { return }
      self.art.ink = self.pad.lines
      self.refresh()
    }
    buttons.addArrangedSubview(box)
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
    let title = text(scroll.contentOffset.y > 2 ? "preview" : clip == nil ? "share" : "shareMovie")
    if share.configuration?.title != title { share.configuration?.title = title }
  }
  private func showPreview() { scroll.setContentOffset(.zero, animated: !reduce) }
  private func clearInk() {
    pad.lines = []
    pad.setNeedsDisplay()
    art.ink = []
  }
  private func refresh() {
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
    preview.accessibilityLabel = [
      art.address, art.caption, art.stamp ? input.scene.stamp : "", art.brand ? "unrush" : "",
    ].joined(separator: " ")
    status.text = text("note")
  }
  private func toggleClip() {
    if task != nil || clip != nil {
      clearClip()
      refresh()
      return
    }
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
    share.isEnabled = false
    buttons.isHidden = true
    status.text = text("busy")
    movie.configuration?.title = text("stop")
    showPreview()
    task = Task { [weak self] in
      do {
        try await snapshot.encode(to: url)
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
    share.configuration?.title = text("share")
    movie.configuration?.title = text("movie")
  }
  private func presentShare() {
    guard !sharing, let image = preview.image else { return }
    guard preview.bounds.height > 0, preview.bounds.width > 0 else { return }
    if scroll.contentOffset.y > 2 {
      showPreview()
      return
    }
    let items: [Any]
    if let clip { items = [clip] } else { items = [image] }
    let sheet = UIActivityViewController(activityItems: items, applicationActivities: nil)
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
