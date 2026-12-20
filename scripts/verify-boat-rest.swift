import AppKit

// Use only synthetic Maestro screenshots of Home on the same solo simulator.
// Compare the opaque paper, excluding the moving sky, status bar and caption.
guard CommandLine.arguments.count == 3 else {
  print("Pass two synthetic Home captures taken after the boat settled")
  exit(1)
}
func sample(_ path: String) -> (paper: [UInt8], scene: [UInt8]) {
  guard let image = NSImage(contentsOfFile: path)?.cgImage(forProposedRect: nil, context: nil, hints: nil) else {
    fatalError("Cannot read simulator capture")
  }
  let w = image.width, h = image.height
  let box = CGRect(x: w * 39 / 100, y: h * 35 / 100, width: w * 22 / 100, height: h * 20 / 100)
  let crop = image.cropping(to: box)!
  let ctx = CGContext(data: nil, width: crop.width, height: crop.height, bitsPerComponent: 8,
                      bytesPerRow: crop.width * 4, space: CGColorSpaceCreateDeviceRGB(),
                      bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
  ctx.draw(crop, in: CGRect(x: 0, y: 0, width: crop.width, height: crop.height))
  let bytes = ctx.data!.assumingMemoryBound(to: UInt8.self)
  let paper: [UInt8] = stride(from: 0, to: crop.width * crop.height * 4, by: 4).map { i in
    bytes[i] > 190 && bytes[i + 1] > 135 && bytes[i + 2] < 217 ? bytes[i] : 0
  }
  let scene = Array(UnsafeBufferPointer(start: bytes, count: crop.width * crop.height * 4))
  return (paper, scene)
}
let a = sample(CommandLine.arguments[1])
let b = sample(CommandLine.arguments[2])
guard a.scene.count == b.scene.count, a.paper.filter({ $0 > 0 }).count > 1000 else {
  print("Expected matching simulator dimensions and a visible boat")
  exit(1)
}
let changed = zip(a.paper, b.paper).filter { abs(Int($0) - Int($1)) > 4 }.count
print("Changed paper pixels: \(changed)")
// Allow small background brightness changes through the translucent water.
let differences = zip(a.scene, b.scene).filter { abs(Int($0) - Int($1)) > 12 }.count
print("Changed scene channels: \(differences) of \(a.scene.count)")
exit(changed < 100 && differences < a.scene.count / 1000 ? 0 : 1)
