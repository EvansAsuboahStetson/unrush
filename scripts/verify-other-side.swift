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
    let data = Score.rain()
    let second = 22050 * 2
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
