// Renders the Game Center achievement images (1024 x 1024 PNG, no alpha): each medal's SF Symbol
// on a survey-green disc with an ink ring and a paper mat, the way earned medals look in the app.
//
//   swiftc -O tools/gc-images.swift -o build/gc-images && build/gc-images tools/medal-symbols.txt AppStore/game-center
// medal-symbols.txt lines: "<medal id> <sf symbol>" (taken from Game/Medal.swift).
import AppKit
import ImageIO

let args = CommandLine.arguments
let list = try String(contentsOfFile: args[1], encoding: .utf8)
let out = URL(fileURLWithPath: args[2])
try FileManager.default.createDirectory(at: out, withIntermediateDirectories: true)

let size = 1024.0
let paper = NSColor(srgbRed: 0.957, green: 0.961, blue: 0.941, alpha: 1)
let ink = NSColor(srgbRed: 0.106, green: 0.137, blue: 0.169, alpha: 1)
let green = NSColor(srgbRed: 0.243, green: 0.478, blue: 0.271, alpha: 1)
let magenta = NSColor(srgbRed: 0.765, green: 0.090, blue: 0.482, alpha: 1)
let card = NSColor(srgbRed: 0.984, green: 0.988, blue: 0.973, alpha: 1)

for line in list.split(separator: "\n") {
    let parts = line.split(separator: " ").map(String.init)
    guard parts.count == 2 else { continue }
    let (id, symbol) = (parts[0], parts[1])

    let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: Int(size), pixelsHigh: Int(size), bitsPerSample: 8,
                               samplesPerPixel: 4, hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
    NSGraphicsContext.saveGraphicsState()
    NSGraphicsContext.current = NSGraphicsContext(bitmapImageRep: rep)

    paper.setFill(); NSRect(x: 0, y: 0, width: size, height: size).fill()
    // Mat, ink ring, magenta inner rule, green disc.
    card.setFill(); NSBezierPath(ovalIn: NSRect(x: 92, y: 92, width: 840, height: 840)).fill()
    ink.setStroke()
    let ring = NSBezierPath(ovalIn: NSRect(x: 100, y: 100, width: 824, height: 824)); ring.lineWidth = 16; ring.stroke()
    magenta.setStroke()
    let rule = NSBezierPath(ovalIn: NSRect(x: 140, y: 140, width: 744, height: 744)); rule.lineWidth = 6; rule.stroke()
    green.setFill(); NSBezierPath(ovalIn: NSRect(x: 176, y: 176, width: 672, height: 672)).fill()

    // The medal's symbol in paper white, centred.
    let config = NSImage.SymbolConfiguration(pointSize: 330, weight: .semibold)
        .applying(NSImage.SymbolConfiguration(paletteColors: [card]))
    if let image = NSImage(systemSymbolName: symbol, accessibilityDescription: nil)?.withSymbolConfiguration(config) {
        let s = image.size
        let scale = min(400 / s.width, 400 / s.height, 1.4)
        let w = s.width * scale, h = s.height * scale
        image.draw(in: NSRect(x: (size - w) / 2, y: (size - h) / 2, width: w, height: h))
    } else {
        print("no symbol \(symbol)")
    }
    NSGraphicsContext.restoreGraphicsState()

    let flat = CGContext(data: nil, width: Int(size), height: Int(size), bitsPerComponent: 8, bytesPerRow: 0,
                         space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
    flat.draw(rep.cgImage!, in: CGRect(x: 0, y: 0, width: size, height: size))
    let url = out.appendingPathComponent("medal-\(id).png")
    let dest = CGImageDestinationCreateWithURL(url as CFURL, "public.png" as CFString, 1, nil)!
    CGImageDestinationAddImage(dest, flat.makeImage()!, nil)
    CGImageDestinationFinalize(dest)
}
print("done")
