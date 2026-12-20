import Foundation

@main struct OtherSideCheck {
  static func main() {
    var gesture = LakeGesture()
    gesture.observe(z: 1, at: 0)
    gesture.observe(z: 0, at: 0.2)
    precondition(gesture.phase == .ready)
    gesture.observe(z: 0.98, at: 1)
    gesture.observe(z: 0.99, at: 1.5)
    precondition(gesture.phase == .raining)
    gesture.observe(z: 0.76, at: 2)
    precondition(gesture.phase == .raining)
    gesture.observe(z: 0, at: 2.1)
    gesture.observe(z: -1, at: 2.4)
    precondition(gesture.phase == .clear)
    gesture.observe(z: 1, at: 3)
    gesture.observe(z: 1, at: 5)
    precondition(gesture.phase == .clear)
    var locked = LakeGesture()
    locked.observe(z: 1, at: 0)
    locked.observe(z: 1, at: 0.5)
    locked.pause()
    locked.observe(z: 0.99, at: 33)
    precondition(locked.phase == .raining)
    locked.pause()
    locked.observe(z: -0.95, at: 43)
    precondition(locked.phase == .clear, "lifted while locked")
    let data = Score.rain()
    let second = 22050 * 2
    for seconds in [60, 180, 300, 900, 1800] {
      precondition(Score.rain(seconds: seconds).count == 44 + seconds * second)
    }
    precondition(Score.clearing().count == 44 + 3 * second)
    precondition(data.count == 44 + 90 * second)
    func energy(_ start: Int) -> Int {
      let offset = 44 + start * second
      return data[offset..<(offset + second)].withUnsafeBytes {
        $0.bindMemory(to: Int16.self).reduce(0) { $0 + abs(Int($1)) }
      }
    }
    precondition(energy(5) > energy(55) && energy(55) > energy(85))
    precondition(energy(40) > 22050 * 200 && energy(89) < energy(5) / 50)
    print("Gesture and finite rain checks passed")
  }
}
