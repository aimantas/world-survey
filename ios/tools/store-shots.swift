// Composes App Store screenshots (6.9-inch, 1320 x 2868, no alpha) from raw simulator captures.
// Each shot: a themed background (learn = survey green, play = ink, daily/atlas = water blue) with a
// faint survey grid, a magenta label chip, a two-line headline with one highlighted phrase, an
// explanatory line, and the real app screen in an ink frame. The screen is placed, never edited.
//
//   swiftc -O tools/store-shots.swift -o build/store-shots
//   build/store-shots AppStore/shots.tsv AppStore/raw2 AppStore/screenshots-6.9
//   build/store-shots --overview AppStore/screenshots-fr AppStore/screenshots-fr-overview.jpg
// shots.tsv columns (tab-separated): file, theme (learn|play|daily), chip, line 1, line 2, highlight, subline
// The same columns in every language (shots-<locale>.tsv); tools/store-shots.sh composes one language,
// numbers the files and writes the 6.3-inch copies. A line wider than its box is reported, not shrunk.
import AppKit
import Foundation
import ImageIO

let W = 1320.0, H = 2868.0
let args = CommandLine.arguments

/// A contact sheet of a composed set, five across, for review (not uploaded).
func overview(_ dir: URL, _ out: URL) throws {
    let files = try FileManager.default.contentsOfDirectory(atPath: dir.path).filter { $0.hasSuffix(".png") }.sorted()
    let (tw, th, gap, margin) = (262.0, 569.0, 8.0, 10.0)
    let rows = (files.count + 4) / 5
    let (ow, oh) = (Int(margin * 2 + tw * 5 + gap * 4), Int(margin * 2 + th * Double(rows) + gap * Double(rows - 1)))
    let ctx = CGContext(data: nil, width: ow, height: oh, bitsPerComponent: 8, bytesPerRow: 0,
                        space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
    ctx.setFillColor(CGColor(gray: 1, alpha: 1)); ctx.fill(CGRect(x: 0, y: 0, width: ow, height: oh))
    ctx.interpolationQuality = .high
    for (i, file) in files.enumerated() {
        guard let src = CGImageSourceCreateWithURL(dir.appendingPathComponent(file) as CFURL, nil),
              let image = CGImageSourceCreateImageAtIndex(src, 0, nil) else { continue }
        let (col, row) = (Double(i % 5), Double(i / 5))
        ctx.draw(image, in: CGRect(x: margin + col * (tw + gap), y: Double(oh) - margin - th - row * (th + gap), width: tw, height: th))
    }
    let dest = CGImageDestinationCreateWithURL(out as CFURL, "public.jpeg" as CFString, 1, nil)!
    CGImageDestinationAddImage(dest, ctx.makeImage()!, [kCGImageDestinationLossyCompressionQuality: 0.85] as CFDictionary)
    CGImageDestinationFinalize(dest)
    print("wrote \(out.lastPathComponent)")
}
if args.count == 4, args[1] == "--overview" {
    try overview(URL(fileURLWithPath: args[2]), URL(fileURLWithPath: args[3]))
    exit(0)
}

guard args.count == 4 else { fatalError("usage: store-shots spec.tsv rawDir outDir | store-shots --overview shotsDir out.jpg") }
let spec = try String(contentsOfFile: args[1], encoding: .utf8)
let rawDir = URL(fileURLWithPath: args[2]), outDir = URL(fileURLWithPath: args[3])
try FileManager.default.createDirectory(at: outDir, withIntermediateDirectories: true)

func c(_ h: UInt32, _ a: CGFloat = 1) -> NSColor {
    NSColor(srgbRed: CGFloat(h >> 16 & 255) / 255, green: CGFloat(h >> 8 & 255) / 255, blue: CGFloat(h & 255) / 255, alpha: a)
}
let themes: [String: (top: NSColor, bottom: NSColor)] = [
    "learn": (c(0x3e7a45), c(0x1f4a28)),
    "play": (c(0x2a3540), c(0x12181e)),
    "daily": (c(0x2a6893), c(0x123a57)),
]
let paper = c(0xfbfcf8), ink = c(0x1b232b), magenta = c(0xc3177b), highlight = c(0xffd166)
let headFont = NSFont.systemFont(ofSize: 98, weight: .heavy, width: .expanded)
let subFont = NSFont.systemFont(ofSize: 44, weight: .medium)
let chipFont = NSFont.systemFont(ofSize: 34, weight: .bold, width: .condensed)

func centered(_ s: String, font: NSFont, color: NSColor, kern: CGFloat = 0, accent: String = "") -> NSAttributedString {
    let p = NSMutableParagraphStyle(); p.alignment = .center
    let a = NSMutableAttributedString(string: s, attributes: [.font: font, .foregroundColor: color, .paragraphStyle: p, .kern: kern])
    if !accent.isEmpty, let r = s.range(of: accent) { a.addAttribute(.foregroundColor, value: highlight, range: NSRange(r, in: s)) }
    return a
}

for row in spec.split(separator: "\n") where !row.hasPrefix("#") {
    let f = row.split(separator: "\t", omittingEmptySubsequences: false).map(String.init)
    guard f.count >= 7, let theme = themes[f[1]] else { continue }
    let (file, chip, l1, l2, accent, sub) = (f[0], f[2], f[3], f[4], f[5], f[6])
    guard let shot = NSImage(contentsOf: rawDir.appendingPathComponent(file)) else { print("missing \(file)"); continue }
    // Each text has one line in a box of fixed width: report one that would wrap or be cut.
    for (label, text, width) in [("chip", NSAttributedString(string: chip.uppercased(), attributes: [.font: chipFont, .kern: 4]), W - 64 - 60),
                                 ("line 1", centered(l1, font: headFont, color: paper, kern: 1), W - 60),
                                 ("line 2", centered(l2, font: headFont, color: paper, kern: 1), W - 60),
                                 ("subline", centered(sub, font: subFont, color: paper), W - 160)] where text.size().width > width {
        print("too wide: \(file) \(label) \(Int(text.size().width.rounded())) of \(Int(width)) px")
    }
    if !accent.isEmpty, !l1.contains(accent), !l2.contains(accent) { print("highlight not found: \(file) \(accent)") }

    let rep = NSBitmapImageRep(bitmapDataPlanes: nil, pixelsWide: Int(W), pixelsHigh: Int(H), bitsPerSample: 8, samplesPerPixel: 4,
                               hasAlpha: true, isPlanar: false, colorSpaceName: .deviceRGB, bytesPerRow: 0, bitsPerPixel: 0)!
    NSGraphicsContext.saveGraphicsState()
    let ctx = NSGraphicsContext(bitmapImageRep: rep)!
    NSGraphicsContext.current = ctx

    // Background: vertical gradient and a faint survey grid (AppKit is y-up).
    NSGradient(starting: theme.top, ending: theme.bottom)!.draw(in: NSRect(x: 0, y: 0, width: W, height: H), angle: -90)
    c(0xffffff, 0.06).setStroke()
    let grid = NSBezierPath(); grid.lineWidth = 3
    for k in stride(from: 60.0, through: W, by: 150) { grid.move(to: NSPoint(x: k, y: 0)); grid.line(to: NSPoint(x: k, y: H)) }
    for k in stride(from: 30.0, through: H, by: 150) { grid.move(to: NSPoint(x: 0, y: k)); grid.line(to: NSPoint(x: W, y: k)) }
    grid.stroke()

    // Chip.
    let chipText = NSAttributedString(string: chip.uppercased(), attributes: [.font: chipFont, .foregroundColor: paper, .kern: 4])
    let cs = chipText.size()
    let chipRect = NSRect(x: (W - cs.width - 64) / 2, y: H - 120 - 64, width: cs.width + 64, height: 64)
    magenta.setFill(); NSBezierPath(roundedRect: chipRect, xRadius: 32, yRadius: 32).fill()
    chipText.draw(at: NSPoint(x: chipRect.minX + 32, y: chipRect.minY + (64 - cs.height) / 2))

    // Headline and the explanatory line.
    centered(l1, font: headFont, color: paper, kern: 1, accent: accent).draw(in: NSRect(x: 30, y: H - 330, width: W - 60, height: 130))
    centered(l2, font: headFont, color: paper, kern: 1, accent: accent).draw(in: NSRect(x: 30, y: H - 450, width: W - 60, height: 130))
    centered(sub, font: subFont, color: paper.withAlphaComponent(0.82)).draw(in: NSRect(x: 80, y: H - 540, width: W - 160, height: 64))

    // The app screen in an ink frame with a soft shadow.
    let scale = 0.775
    let sw = W * scale, sh = H * scale
    let frame = NSRect(x: (W - sw) / 2, y: 44, width: sw, height: sh)
    let radius = 92.0
    NSGraphicsContext.saveGraphicsState()
    let shadow = NSShadow(); shadow.shadowColor = c(0x000000, 0.45); shadow.shadowBlurRadius = 60; shadow.shadowOffset = NSSize(width: 0, height: -24); shadow.set()
    ink.setFill(); NSBezierPath(roundedRect: frame.insetBy(dx: -16, dy: -16), xRadius: radius + 16, yRadius: radius + 16).fill()
    NSGraphicsContext.restoreGraphicsState()
    c(0xffffff, 0.18).setStroke()
    let bezelEdge = NSBezierPath(roundedRect: frame.insetBy(dx: -16, dy: -16), xRadius: radius + 16, yRadius: radius + 16); bezelEdge.lineWidth = 3; bezelEdge.stroke()
    NSGraphicsContext.saveGraphicsState()
    NSBezierPath(roundedRect: frame, xRadius: radius, yRadius: radius).addClip()
    shot.draw(in: frame, from: .zero, operation: .copy, fraction: 1)
    NSGraphicsContext.restoreGraphicsState()
    NSGraphicsContext.restoreGraphicsState()

    let flat = CGContext(data: nil, width: Int(W), height: Int(H), bitsPerComponent: 8, bytesPerRow: 0,
                         space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
    flat.draw(rep.cgImage!, in: CGRect(x: 0, y: 0, width: W, height: H))
    let out = outDir.appendingPathComponent(file)
    let dest = CGImageDestinationCreateWithURL(out as CFURL, "public.png" as CFString, 1, nil)!
    CGImageDestinationAddImage(dest, flat.makeImage()!, nil); CGImageDestinationFinalize(dest)
    print("wrote \(file)")
}
