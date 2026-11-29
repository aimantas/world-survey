// Renders the app icon from the app's own globe texture: the relief globe the game is played on,
// framed like a survey sheet, with the magenta benchmark that marks a found country.
//
// Writes Assets.xcassets/AppIcon.appiconset: icon-1024.png (light), icon-dark-1024.png (dark) and
// icon-tinted-1024.png (grayscale for the tinted home screen), and the Contents.json for all three.
//
// Run from the ios folder:
//   swiftc -O tools/build-icon.swift -o build/build-icon && build/build-icon
import AppKit
import CoreGraphics
import Foundation
import ImageIO
import UniformTypeIdentifiers

let size = 1024
let ss = 2                       // supersampling for the globe body
let canvas = size * ss
let root = URL(fileURLWithPath: FileManager.default.currentDirectoryPath)
let texURL = root.appendingPathComponent("WorldSurvey/Resources/globe.jpg")
let outDir = root.appendingPathComponent("WorldSurvey/Assets.xcassets/AppIcon.appiconset")

// MARK: texture

guard let src = CGImageSourceCreateWithURL(texURL as CFURL, nil),
      let tex = CGImageSourceCreateImageAtIndex(src, 0, nil) else { fatalError("no globe.jpg") }
let tw = tex.width, th = tex.height
var texels = [UInt8](repeating: 0, count: tw * th * 4)
texels.withUnsafeMutableBytes { buf in
    let ctx = CGContext(data: buf.baseAddress, width: tw, height: th, bitsPerComponent: 8, bytesPerRow: tw * 4,
                        space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
    ctx.draw(tex, in: CGRect(x: 0, y: 0, width: tw, height: th))
}

func sample(lat: Double, lng: Double) -> (Double, Double, Double) {
    // Equirectangular, bilinear.
    let u = (lng + 180) / 360 * Double(tw) - 0.5
    let v = (90 - lat) / 180 * Double(th) - 0.5
    let x0 = Int(floor(u)), y0 = max(0, min(th - 2, Int(floor(v))))
    let fx = u - floor(u), fy = v - Double(y0)
    func px(_ x: Int, _ y: Int) -> (Double, Double, Double) {
        let xx = ((x % tw) + tw) % tw
        let i = (y * tw + xx) * 4
        return (Double(texels[i]), Double(texels[i + 1]), Double(texels[i + 2]))
    }
    let a = px(x0, y0), b = px(x0 + 1, y0), c = px(x0, y0 + 1), d = px(x0 + 1, y0 + 1)
    func mix(_ p: Double, _ q: Double, _ r: Double, _ s: Double) -> Double {
        (p * (1 - fx) + q * fx) * (1 - fy) + (r * (1 - fx) + s * fx) * fy
    }
    return (mix(a.0, b.0, c.0, d.0), mix(a.1, b.1, c.1, d.1), mix(a.2, b.2, c.2, d.2))
}

// MARK: projection

let lat0 = 24.0 * .pi / 180, lng0 = 14.0 * .pi / 180   // Europe, Africa and the Atlantic edge
let radius = 352.0                                       // in 1024 space
let cx = 512.0, cy = 500.0

/// Inverse orthographic: icon point -> (lat, lng, cosine to the viewer), nil off the disc.
func unproject(_ x: Double, _ y: Double) -> (Double, Double, Double)? {
    let px = (x - cx) / radius, py = (cy - y) / radius
    let rho2 = px * px + py * py
    guard rho2 <= 1 else { return nil }
    let cosc = sqrt(1 - rho2)
    let lat = asin(cosc * sin(lat0) + py * cos(lat0))
    let lng = lng0 + atan2(px, cosc * cos(lat0) - py * sin(lat0))
    return (lat * 180 / .pi, lng * 180 / .pi, cosc)
}

/// Forward orthographic: (lat, lng) degrees -> icon point and whether it faces the viewer.
func project(_ latD: Double, _ lngD: Double) -> (CGPoint, Bool) {
    let lat = latD * .pi / 180, lng = lngD * .pi / 180
    let cosc = sin(lat0) * sin(lat) + cos(lat0) * cos(lat) * cos(lng - lng0)
    let x = radius * cos(lat) * sin(lng - lng0)
    let y = radius * (cos(lat0) * sin(lat) - sin(lat0) * cos(lat) * cos(lng - lng0))
    return (CGPoint(x: cx + x, y: cy - y), cosc > 0)
}

// MARK: drawing

enum Variant { case light, dark, tinted }

func rgb(_ hex: UInt32, _ a: CGFloat = 1) -> CGColor {
    CGColor(srgbRed: CGFloat((hex >> 16) & 255) / 255, green: CGFloat((hex >> 8) & 255) / 255,
            blue: CGFloat(hex & 255) / 255, alpha: a)
}

func globeBody(_ variant: Variant) -> CGImage {
    var px = [UInt8](repeating: 0, count: canvas * canvas * 4)
    // Light from the upper left, as on a printed relief sheet.
    let lx = -0.45, ly = 0.55, lz = 0.70
    let ln = sqrt(lx * lx + ly * ly + lz * lz)
    for j in 0..<canvas {
        for i in 0..<canvas {
            let x = (Double(i) + 0.5) / Double(ss), y = (Double(j) + 0.5) / Double(ss)
            guard let (lat, lng, cosc) = unproject(x, y) else { continue }
            var (r, g, b) = sample(lat: lat, lng: lng)
            // Sphere shading: a soft lambert term plus a cool rim.
            let nx = (x - cx) / radius, ny = (cy - y) / radius, nz = cosc
            let lambert = max(0, (nx * lx + ny * ly + nz * lz) / ln)
            let shade = 0.80 + 0.30 * lambert
            r *= shade; g *= shade; b *= shade
            let rim = pow(1 - cosc, 3) * 0.55
            r = r * (1 - rim) + 42 * rim; g = g * (1 - rim) + 104 * rim; b = b * (1 - rim) + 147 * rim
            if variant == .tinted {
                let l = 0.2126 * r + 0.7152 * g + 0.0722 * b
                r = l; g = l; b = l
            }
            // Antialias the limb.
            let edge = (1 - sqrt((x - cx) * (x - cx) + (y - cy) * (y - cy)) / radius) * radius * Double(ss)
            let a = min(1, max(0, edge))
            let k = (j * canvas + i) * 4
            px[k] = UInt8(max(0, min(255, r * a)))
            px[k + 1] = UInt8(max(0, min(255, g * a)))
            px[k + 2] = UInt8(max(0, min(255, b * a)))
            px[k + 3] = UInt8(a * 255)
        }
    }
    let data = Data(px) as CFData
    return CGImage(width: canvas, height: canvas, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: canvas * 4,
                   space: CGColorSpace(name: CGColorSpace.sRGB)!,
                   bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.premultipliedLast.rawValue),
                   provider: CGDataProvider(data: data)!, decode: nil, shouldInterpolate: true, intent: .defaultIntent)!
}

func render(_ variant: Variant) -> CGImage {
    let ctx = CGContext(data: nil, width: size, height: size, bitsPerComponent: 8, bytesPerRow: 0,
                        space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
    ctx.translateBy(x: 0, y: CGFloat(size)); ctx.scaleBy(x: 1, y: -1)   // top-left origin
    ctx.interpolationQuality = .high
    let full = CGRect(x: 0, y: 0, width: size, height: size)

    let paper: CGColor, ink: CGColor, grid: CGColor, magenta: CGColor, ringCol: CGColor
    switch variant {
    case .light:
        paper = rgb(0xf4f5f0); ink = rgb(0x1b232b); grid = rgb(0x4f8fbd, 0.22); magenta = rgb(0xc3177b); ringCol = rgb(0xfbfcf8)
    case .dark:
        paper = rgb(0x141a20); ink = rgb(0x0b1015); grid = rgb(0x5d9cc0, 0.20); magenta = rgb(0xe0358f); ringCol = rgb(0x26313b)
    case .tinted:
        paper = rgb(0x000000, 0); ink = rgb(0x202020); grid = rgb(0xffffff, 0.0); magenta = rgb(0xffffff); ringCol = rgb(0x3a3a3a)
    }

    // Sheet: paper with a faint survey grid, the way the game's map sheet is ruled.
    ctx.setFillColor(paper); ctx.fill(full)
    if variant != .tinted {
        ctx.setStrokeColor(grid); ctx.setLineWidth(3)
        for k in stride(from: 64, through: 960, by: 128) {
            ctx.move(to: CGPoint(x: CGFloat(k), y: 0)); ctx.addLine(to: CGPoint(x: CGFloat(k), y: 1024))
            ctx.move(to: CGPoint(x: 0, y: CGFloat(k))); ctx.addLine(to: CGPoint(x: 1024, y: CGFloat(k)))
        }
        ctx.strokePath()
    }

    // Mat ring and drop shadow under the globe.
    let mat = CGRect(x: cx - radius - 30, y: cy - radius - 30, width: (radius + 30) * 2, height: (radius + 30) * 2)
    ctx.saveGState()
    ctx.setShadow(offset: CGSize(width: 0, height: 22), blur: 46, color: rgb(0x1b232b, variant == .light ? 0.28 : 0.6))
    ctx.setFillColor(ringCol); ctx.fillEllipse(in: mat)
    ctx.restoreGState()
    ctx.setStrokeColor(ink); ctx.setLineWidth(9); ctx.strokeEllipse(in: mat.insetBy(dx: 4.5, dy: 4.5))

    // The relief globe.
    let body = globeBody(variant)
    ctx.saveGState()
    ctx.translateBy(x: 0, y: CGFloat(size)); ctx.scaleBy(x: 1, y: -1)
    ctx.draw(body, in: full)
    ctx.restoreGState()

    // Graticule every 30°, front side only.
    ctx.saveGState()
    ctx.addEllipse(in: CGRect(x: cx - radius, y: cy - radius, width: radius * 2, height: radius * 2)); ctx.clip()
    ctx.setStrokeColor(variant == .tinted ? rgb(0xffffff, 0.35) : rgb(0x2a6893, 0.38)); ctx.setLineWidth(3.2)
    func polyline(_ pts: [(Double, Double)]) {
        var drawing = false
        for (la, lo) in pts {
            let (p, front) = project(la, lo)
            if front { if drawing { ctx.addLine(to: p) } else { ctx.move(to: p); drawing = true } } else { drawing = false }
        }
    }
    for lat in stride(from: -60.0, through: 60.0, by: 30.0) { polyline(stride(from: -180.0, through: 180.0, by: 2.0).map { (lat, $0) }) }
    for lng in stride(from: -180.0, to: 180.0, by: 30.0) { polyline(stride(from: -88.0, through: 88.0, by: 2.0).map { ($0, lng) }) }
    ctx.strokePath()
    ctx.restoreGState()

    // Limb line.
    ctx.setStrokeColor(ink); ctx.setLineWidth(12)
    ctx.strokeEllipse(in: CGRect(x: cx - radius, y: cy - radius, width: radius * 2, height: radius * 2))

    // The pin: a magenta survey pin whose tip lands on the Alps, with a target ring where it lands.
    let (spot, _) = project(46, 8)
    let outline: CGColor = variant == .tinted ? rgb(0x000000, 0.0) : rgb(0xfbfcf8)
    // Target ring on the ground.
    ctx.saveGState()
    ctx.setStrokeColor(magenta); ctx.setLineWidth(8)
    ctx.strokeEllipse(in: CGRect(x: spot.x - 46, y: spot.y - 17, width: 92, height: 34))
    ctx.restoreGState()
    // Pin body: a circle head of radius r whose tangents meet at the tip.
    let r = 92.0, tip = spot, head = CGPoint(x: spot.x, y: spot.y - 196)
    let d = Double(tip.y - head.y)
    let half = asin(r / d)                     // angle between the axis and a tangent line
    let pin = CGMutablePath()
    pin.move(to: tip)
    // Tangent points sit at angles (pi - half) and half from the head's centre (y points down);
    // the arc runs over the top between them.
    pin.addLine(to: CGPoint(x: head.x + CGFloat(r * cos(Double.pi - half)), y: head.y + CGFloat(r * sin(Double.pi - half))))
    pin.addArc(center: head, radius: r, startAngle: CGFloat(Double.pi - half), endAngle: CGFloat(2 * Double.pi + half), clockwise: false)
    pin.closeSubpath()
    ctx.saveGState()
    if variant != .tinted { ctx.setShadow(offset: CGSize(width: 0, height: 14), blur: 22, color: rgb(0x1b232b, 0.45)) }
    ctx.addPath(pin); ctx.setFillColor(magenta); ctx.fillPath()
    ctx.restoreGState()
    ctx.addPath(pin); ctx.setLineJoin(.round); ctx.setLineWidth(10); ctx.setStrokeColor(outline); ctx.strokePath()
    // Inner mark: a paper disc with the ink benchmark triangle.
    let disc = CGRect(x: head.x - 44, y: head.y - 44, width: 88, height: 88)
    ctx.setFillColor(variant == .tinted ? rgb(0x000000, 0.0) : rgb(0xfbfcf8)); ctx.fillEllipse(in: disc)
    if variant == .tinted {
        ctx.setBlendMode(.clear); ctx.fillEllipse(in: disc); ctx.setBlendMode(.normal)
    } else {
        let t = CGMutablePath(), s2 = 46.0
        t.move(to: CGPoint(x: head.x, y: head.y - s2 * 0.55))
        t.addLine(to: CGPoint(x: head.x + s2 / 2, y: head.y + s2 * 0.32))
        t.addLine(to: CGPoint(x: head.x - s2 / 2, y: head.y + s2 * 0.32))
        t.closeSubpath()
        ctx.addPath(t); ctx.setFillColor(ink); ctx.fillPath()
    }

    return ctx.makeImage()!
}

func write(_ image: CGImage, _ name: String, opaque: Bool) {
    var img = image
    if opaque {
        // App Store icons must not carry alpha.
        let ctx = CGContext(data: nil, width: size, height: size, bitsPerComponent: 8, bytesPerRow: 0,
                            space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
        ctx.draw(image, in: CGRect(x: 0, y: 0, width: size, height: size))
        img = ctx.makeImage()!
    }
    let url = outDir.appendingPathComponent(name)
    let dest = CGImageDestinationCreateWithURL(url as CFURL, UTType.png.identifier as CFString, 1, nil)!
    CGImageDestinationAddImage(dest, img, nil)
    CGImageDestinationFinalize(dest)
    print("wrote \(url.path)")
}

try FileManager.default.createDirectory(at: outDir, withIntermediateDirectories: true)
write(render(.light), "icon-1024.png", opaque: true)
write(render(.dark), "icon-dark-1024.png", opaque: true)
write(render(.tinted), "icon-tinted-1024.png", opaque: false)

let contents = """
{
  "images" : [
    { "filename" : "icon-1024.png", "idiom" : "universal", "platform" : "ios", "size" : "1024x1024" },
    { "appearances" : [ { "appearance" : "luminosity", "value" : "dark" } ], "filename" : "icon-dark-1024.png", "idiom" : "universal", "platform" : "ios", "size" : "1024x1024" },
    { "appearances" : [ { "appearance" : "luminosity", "value" : "tinted" } ], "filename" : "icon-tinted-1024.png", "idiom" : "universal", "platform" : "ios", "size" : "1024x1024" }
  ],
  "info" : { "author" : "xcode", "version" : 1 }
}
"""
try contents.write(to: outDir.appendingPathComponent("Contents.json"), atomically: true, encoding: .utf8)
