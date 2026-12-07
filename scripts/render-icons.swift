// Renders the MeeTrans icon PNGs from the SVG sources in assets/brand.
// Usage: swiftc -o <bin> scripts/render-icons.swift && <bin> <repo root>
// NSImage draws SVG natively, so no image tool has to be installed.
import AppKit

struct Layer {
  let svg: String
  // Position inside the output, as fractions of its size.
  let x, y, w, h: CGFloat
}

func render(_ layers: [Layer], size: Int, to path: String, root: URL) throws {
  guard let rep = NSBitmapImageRep(
    bitmapDataPlanes: nil, pixelsWide: size, pixelsHigh: size, bitsPerSample: 8,
    samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB,
    bytesPerRow: 0, bitsPerPixel: 0)
  else { throw NSError(domain: "render", code: 1) }
  rep.size = NSSize(width: size, height: size)
  NSGraphicsContext.saveGraphicsState()
  NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)
  NSGraphicsContext.current?.imageInterpolation = .high
  let s = CGFloat(size)
  for layer in layers {
    let url = root.appendingPathComponent("assets/brand/\(layer.svg)")
    guard let image = NSImage(contentsOf: url) else { throw NSError(domain: "render: \(layer.svg)", code: 2) }
    // AppKit's origin is bottom-left; layer positions are given from the top.
    let rect = NSRect(x: layer.x * s, y: s - (layer.y + layer.h) * s, width: layer.w * s, height: layer.h * s)
    image.draw(in: rect)
  }
  NSGraphicsContext.restoreGraphicsState()
  guard let png = rep.representation(using: .png, properties: [:]) else { throw NSError(domain: "render", code: 3) }
  let out = root.appendingPathComponent(path)
  try FileManager.default.createDirectory(at: out.deletingLastPathComponent(), withIntermediateDirectories: true)
  try png.write(to: out)
}

let root = URL(fileURLWithPath: CommandLine.arguments.count > 1 ? CommandLine.arguments[1] : ".")
let icon = Layer(svg: "meetrans-icon.svg", x: 0, y: 0, w: 1, h: 1)
let badge = Layer(svg: "active-badge.svg", x: 0.5, y: 0.5, w: 0.5, h: 0.5)
// macOS app icons sit on a 1024 grid with an 824 square in the middle.
let appIcon = Layer(svg: "meetrans-icon.svg", x: 100 / 1024, y: 100 / 1024, w: 824 / 1024, h: 824 / 1024)

do {
  for size in [16, 32, 48, 96, 128] {
    try render([icon], size: size, to: "public/icon/\(size).png", root: root)
  }
  for size in [16, 32, 48] {
    try render([icon, badge], size: size, to: "public/icon/\(size)-active.png", root: root)
  }
  try render([icon], size: 256, to: "src/assets/icons/logo.png", root: root)
  let appIconDir = "assets/brand/AppIcon.appiconset"
  for points in [16, 32, 128, 256, 512] {
    for scale in [1, 2] {
      try render([appIcon], size: points * scale, to: "\(appIconDir)/mac-icon-\(points)@\(scale)x.png", root: root)
    }
  }
  // The window the app opens shows this at 128 points.
  try render([appIcon], size: 256, to: "assets/brand/app-window-icon.png", root: root)
} catch {
  FileHandle.standardError.write("\(error)\n".data(using: .utf8)!)
  exit(1)
}
