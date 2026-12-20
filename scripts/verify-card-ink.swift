import CoreGraphics
import Foundation

@main struct VerifyCardInk {
  static func main() {
    let first = [CGPoint(x: 1, y: 0), CGPoint(x: 0.98, y: 0), CGPoint(x: 0, y: 0)]
    let second = [CGPoint(x: 0, y: 1), CGPoint(x: 1, y: 1)]
    let dot = [CGPoint(x: 0.5, y: 0.5)]
    let lines = [first, second, dot]
    let replay = SignatureReplay(lines)
    precondition(replay.visible(frame: 56).isEmpty)
    let early = replay.visible(frame: 62)
    precondition(early.count == 1 && early[0].first == first.first)
    precondition(abs(early[0].last!.x - 0.5) < 0.08, "Pace by distance, not sample count")
    let later = replay.visible(frame: 74)
    precondition(later.count == 2 && later[0] == first && later[1].first == second.first)
    precondition(replay.visible(frame: 80) == lines && replay.visible(frame: 99) == lines)
    precondition(SignatureReplay([dot]).visible(frame: 60) == [dot])
    precondition(SignatureReplay([]).visible(frame: 72).isEmpty)
    let vertical = [CGPoint(x: 0, y: 0), CGPoint(x: 0, y: 1)]
    let spaced = SignatureReplay([[], vertical, second])
    let middle = spaced.visible(frame: 68)
    precondition(middle.count == 2 && middle[0] == vertical)
    precondition(abs(middle[1].last!.x - 0.2922) < 0.001, "Respect the canvas aspect ratio")
    precondition(spaced.visible(frame: 80) == [vertical, second])
    print("Signature order, spacing, dots and final hold passed")
  }
}
