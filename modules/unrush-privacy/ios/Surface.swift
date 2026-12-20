import CoreMotion
import UIKit

// Gravity is read only while The other side is open, and is never stored.
// Device motion needs no permission prompt. Proximity monitoring and the
// idle-timer hold apply only while the phone lies face down during a rain.
final class Surface {
  private let motion = CMMotionManager()

  func start(_ report: @escaping (Double) -> Void) {
    stop()
    guard motion.isDeviceMotionAvailable else { return }
    motion.deviceMotionUpdateInterval = 0.2
    motion.startDeviceMotionUpdates(to: .main) { data, _ in
      guard let gravity = data?.gravity else { return }
      report(gravity.z)
    }
  }

  func hold(_ on: Bool) {
    UIApplication.shared.isIdleTimerDisabled = on
    UIDevice.current.isProximityMonitoringEnabled = on
  }

  func stop() {
    motion.stopDeviceMotionUpdates()
    hold(false)
  }
}
