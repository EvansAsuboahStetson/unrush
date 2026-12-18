import UIKit

// Run on a booted iOS simulator. Compare in-memory renders, never user content.
@main struct VerifyWorlds {
  @MainActor static func main() {
    let rect = CGRect(x: 0, y: 0, width: 340, height: 280)
    let format = UIGraphicsImageRendererFormat()
    format.scale = 1
    let renderer = UIGraphicsImageRenderer(bounds: rect, format: format)
    var scenes = Set<Data>()
    for id in ["warm-drink", "sky", "texture", "sounds", "light", "unoccupied"] {
      let world = MomentWorld()
      func frame() -> Data {
        renderer.pngData { image in world.draw(image.cgContext, rect, "world:" + id) }
      }
      let start = frame()
      precondition(scenes.insert(start).inserted)
      world.elapsed = 2
      precondition(frame() != start, "No ambient movement in " + id)
      let early = frame()
      world.progress = 0.82
      precondition(frame() != early, "No visual timer in " + id)
      world.still = true
      let frozen = frame()
      world.elapsed = 7
      world.progress = 0.95
      precondition(frame() == frozen, "Unexpected movement in " + id)
      world.pulse(id, 1)
      precondition(frame() != frozen, "No button feedback in " + id)
    }
    for scene in ["island.01.12", "waiting.00.10", "thread.00.10", "eclipse.00.10"] {
      let world = MomentWorld()
      func render() -> Data {
        renderer.pngData { image in world.draw(image.cgContext, rect, "world:quiet." + scene) }
      }
      let start = render()
      precondition(scenes.insert(start).inserted)
      world.elapsed = 3
      precondition(start != render())
      world.still = true
      let frozen = render()
      world.elapsed = 10
      precondition(frozen == render())
      if scene.hasPrefix("eclipse") {
        let date = Date().timeIntervalSince1970 * 1000
        world.trails = [[0, 100, 300, 1, date], [0, 410, 460, 0, date]]
        let mine = render()
        precondition(mine != frozen)
        world.trails += [[1, 800, 300, 1, date], [1, 490, 480, 0, date]]
        precondition(render() != mine)
        world.trails = [[1, 300, 460, 1, date - 8100]]
        precondition(render() == frozen)
      }
    }
    print("Verified the island, separated stars, golden thread and eclipse with motion on and off.")
    let orchestra = MomentWorld()
    orchestra.touch("sounds", orchestra.orbs[0], "begin")
    orchestra.touch("sounds", orchestra.orbs[1], "move")
    precondition(orchestra.chord && orchestra.picked == 0)
    orchestra.touch("sounds", orchestra.orbs[4], "begin")
    precondition(orchestra.picked == 4 && !orchestra.chord)
    print("Verified six unique scenes, ambient motion, timers, still frames, buttons and orb contact.")
  }
}
