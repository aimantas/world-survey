// Two more app icon concepts, rendered from the app's own relief texture and country outlines.
//   A "Ocean globe": a big, lit relief globe on deep survey blue with a glow, ink borders and the magenta pin.
//   B "Survey target": a zoomed relief map of Europe with ink borders, Italy hatched in overprint
//     magenta and the game's Find-it reticle over it.
//
//   swiftc -O tools/icon-concepts.swift -o build/icon-concepts && build/icon-concepts AppStore/icon-concepts
import AppKit
import CoreGraphics
import Foundation
import ImageIO

let size = 1024
let ss = 2
let canvas = size * ss
let root = URL(fileURLWithPath: FileManager.default.currentDirectoryPath)
let outDir = URL(fileURLWithPath: CommandLine.arguments.count > 1 ? CommandLine.arguments[1] : "AppStore/icon-concepts")
try FileManager.default.createDirectory(at: outDir, withIntermediateDirectories: true)

// MARK: texture

let src = CGImageSourceCreateWithURL(root.appendingPathComponent("WorldSurvey/Resources/globe.jpg") as CFURL, nil)!
let tex = CGImageSourceCreateImageAtIndex(src, 0, nil)!
let tw = tex.width, th = tex.height
var texels = [UInt8](repeating: 0, count: tw * th * 4)
texels.withUnsafeMutableBytes { buf in
    let ctx = CGContext(data: buf.baseAddress, width: tw, height: th, bitsPerComponent: 8, bytesPerRow: tw * 4,
                        space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
    ctx.draw(tex, in: CGRect(x: 0, y: 0, width: tw, height: th))
}
func sample(_ lat: Double, _ lng: Double) -> (Double, Double, Double) {
    let u = (lng + 180) / 360 * Double(tw) - 0.5, v = (90 - lat) / 180 * Double(th) - 0.5
    let x0 = Int(floor(u)), y0 = max(0, min(th - 2, Int(floor(v))))
    let fx = u - floor(u), fy = v - Double(y0)
    func px(_ x: Int, _ y: Int) -> (Double, Double, Double) {
        let i = (y * tw + ((x % tw) + tw) % tw) * 4
        return (Double(texels[i]), Double(texels[i + 1]), Double(texels[i + 2]))
    }
    let a = px(x0, y0), b = px(x0 + 1, y0), c = px(x0, y0 + 1), d = px(x0 + 1, y0 + 1)
    func m(_ p: Double, _ q: Double, _ r: Double, _ s: Double) -> Double { (p * (1 - fx) + q * fx) * (1 - fy) + (r * (1 - fx) + s * fx) * fy }
    return (m(a.0, b.0, c.0, d.0), m(a.1, b.1, c.1, d.1), m(a.2, b.2, c.2, d.2))
}

// MARK: outlines (TopoJSON)

let topo = try JSONSerialization.jsonObject(with: Data(contentsOf: root.appendingPathComponent("WorldSurvey/Resources/world.json"))) as! [String: Any]
let tr = topo["transform"] as! [String: [Double]]
let arcs: [[(Double, Double)]] = (topo["arcs"] as! [[[Double]]]).map { arc in
    var x = 0.0, y = 0.0
    return arc.map { p in x += p[0]; y += p[1]; return (y * tr["scale"]![1] + tr["translate"]![1], x * tr["scale"]![0] + tr["translate"]![0]) } // (lat, lng)
}
let geometries = ((topo["objects"] as! [String: Any])["countries"] as! [String: Any])["geometries"] as! [[String: Any]]
func rings(of iso: String) -> [[(Double, Double)]] {
    guard let g = geometries.first(where: { ($0["id"] as? String) == iso }) else { return [] }
    let polys: [[[Int]]] = (g["type"] as! String) == "Polygon" ? [g["arcs"] as! [[Int]]] : (g["arcs"] as! [[[Int]]]).map { $0 }
    return polys.map { poly in
        var out: [(Double, Double)] = []
        for i in poly[0] { let pts = i >= 0 ? arcs[i] : arcs[~i].reversed(); out.append(contentsOf: out.isEmpty ? pts : Array(pts.dropFirst())) }
        return out
    }
}

// MARK: projection

struct Ortho {
    var lat0: Double, lng0: Double, radius: Double, cx: Double, cy: Double
    func unproject(_ x: Double, _ y: Double) -> (Double, Double, Double, Double, Double)? {
        let px = (x - cx) / radius, py = (cy - y) / radius
        let r2 = px * px + py * py
        guard r2 <= 1 else { return nil }
        let c = sqrt(1 - r2), la = lat0 * .pi / 180, lo = lng0 * .pi / 180
        let lat = asin(c * sin(la) + py * cos(la))
        let lng = lo + atan2(px, c * cos(la) - py * sin(la))
        return (lat * 180 / .pi, lng * 180 / .pi, px, py, c)
    }
    func project(_ latD: Double, _ lngD: Double) -> (CGPoint, Bool) {
        let lat = latD * .pi / 180, lng = lngD * .pi / 180, la = lat0 * .pi / 180, lo = lng0 * .pi / 180
        let c = sin(la) * sin(lat) + cos(la) * cos(lat) * cos(lng - lo)
        let x = radius * cos(lat) * sin(lng - lo)
        let y = radius * (cos(la) * sin(lat) - sin(la) * cos(lat) * cos(lng - lo))
        return (CGPoint(x: cx + x, y: cy - y), c > 0)
    }
}

func rgb(_ h: UInt32, _ a: CGFloat = 1) -> CGColor {
    CGColor(srgbRed: CGFloat(h >> 16 & 255) / 255, green: CGFloat(h >> 8 & 255) / 255, blue: CGFloat(h & 255) / 255, alpha: a)
}

/// Shaded relief body as an image the size of the icon (supersampled).
func body(_ o: Ortho, saturation: Double, light: (Double, Double, Double), ambient: Double, rimColor: (Double, Double, Double)?, rim: Double) -> CGImage {
    var px = [UInt8](repeating: 0, count: canvas * canvas * 4)
    let ln = sqrt(light.0 * light.0 + light.1 * light.1 + light.2 * light.2)
    for j in 0..<canvas {
        for i in 0..<canvas {
            let x = (Double(i) + 0.5) / Double(ss), y = (Double(j) + 0.5) / Double(ss)
            guard let (lat, lng, nx, ny, nz) = o.unproject(x, y) else { continue }
            var (r, g, b) = sample(lat, lng)
            let l = 0.299 * r + 0.587 * g + 0.114 * b
            r = l + (r - l) * saturation; g = l + (g - l) * saturation; b = l + (b - l) * saturation
            let lam = max(0, (nx * light.0 + ny * light.1 + nz * light.2) / ln)
            let s = ambient + (1.25 - ambient) * lam
            r *= s; g *= s; b *= s
            if let rc = rimColor {
                let k = pow(1 - nz, 2.6) * rim
                r = r * (1 - k) + rc.0 * k; g = g * (1 - k) + rc.1 * k; b = b * (1 - k) + rc.2 * k
            }
            let edge = min(1, max(0, (1 - sqrt(nx * nx + ny * ny)) * o.radius * Double(ss)))
            let k = (j * canvas + i) * 4
            px[k] = UInt8(max(0, min(255, r * edge))); px[k + 1] = UInt8(max(0, min(255, g * edge)))
            px[k + 2] = UInt8(max(0, min(255, b * edge))); px[k + 3] = UInt8(edge * 255)
        }
    }
    return CGImage(width: canvas, height: canvas, bitsPerComponent: 8, bitsPerPixel: 32, bytesPerRow: canvas * 4,
                   space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.premultipliedLast.rawValue),
                   provider: CGDataProvider(data: Data(px) as CFData)!, decode: nil, shouldInterpolate: true, intent: .defaultIntent)!
}

func newContext() -> CGContext {
    let ctx = CGContext(data: nil, width: size, height: size, bitsPerComponent: 8, bytesPerRow: 0,
                        space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
    ctx.translateBy(x: 0, y: CGFloat(size)); ctx.scaleBy(x: 1, y: -1)
    ctx.interpolationQuality = .high
    return ctx
}
func drawBody(_ ctx: CGContext, _ img: CGImage) {
    ctx.saveGState(); ctx.translateBy(x: 0, y: CGFloat(size)); ctx.scaleBy(x: 1, y: -1)
    ctx.draw(img, in: CGRect(x: 0, y: 0, width: size, height: size)); ctx.restoreGState()
}
func strokeArcs(_ ctx: CGContext, _ o: Ortho, color: CGColor, width: CGFloat) {
    ctx.setStrokeColor(color); ctx.setLineWidth(width); ctx.setLineJoin(.round); ctx.setLineCap(.round)
    for arc in arcs {
        var drawing = false
        for (la, lo) in arc {
            let (p, front) = o.project(la, lo)
            if front { if drawing { ctx.addLine(to: p) } else { ctx.move(to: p); drawing = true } } else { drawing = false }
        }
    }
    ctx.strokePath()
}
func countryPath(_ o: Ortho, _ iso: String) -> CGPath {
    let path = CGMutablePath()
    for ring in rings(of: iso) {
        for (k, (la, lo)) in ring.enumerated() { let p = o.project(la, lo).0; if k == 0 { path.move(to: p) } else { path.addLine(to: p) } }
        path.closeSubpath()
    }
    return path
}
func pin(_ ctx: CGContext, tip: CGPoint, r: Double, magenta: CGColor) {
    let head = CGPoint(x: tip.x, y: tip.y - r * 2.15)
    let half = asin(r / Double(tip.y - head.y))
    let path = CGMutablePath()
    path.move(to: tip)
    path.addLine(to: CGPoint(x: head.x + CGFloat(r * cos(.pi - half)), y: head.y + CGFloat(r * sin(.pi - half))))
    path.addArc(center: head, radius: r, startAngle: CGFloat(Double.pi - half), endAngle: CGFloat(2 * Double.pi + half), clockwise: false)
    path.closeSubpath()
    ctx.saveGState()
    ctx.setShadow(offset: CGSize(width: 0, height: 16), blur: 26, color: rgb(0x05121d, 0.55))
    ctx.addPath(path); ctx.setFillColor(magenta); ctx.fillPath()
    ctx.restoreGState()
    // Gloss: a lighter band on the upper left of the head.
    ctx.saveGState(); ctx.addPath(path); ctx.clip()
    let grad = CGGradient(colorsSpace: CGColorSpace(name: CGColorSpace.sRGB)!, colors: [rgb(0xffffff, 0.35), rgb(0xffffff, 0)] as CFArray, locations: [0, 1])!
    ctx.drawLinearGradient(grad, start: CGPoint(x: head.x - r, y: head.y - r), end: CGPoint(x: head.x + r * 0.4, y: head.y + r * 0.6), options: [])
    ctx.restoreGState()
    ctx.addPath(path); ctx.setLineWidth(9); ctx.setLineJoin(.round); ctx.setStrokeColor(rgb(0xfbfcf8)); ctx.strokePath()
    let d = r * 0.48
    ctx.setFillColor(rgb(0xfbfcf8)); ctx.fillEllipse(in: CGRect(x: head.x - d, y: head.y - d, width: d * 2, height: d * 2))
    let t = CGMutablePath(), s = d * 1.05
    t.move(to: CGPoint(x: head.x, y: head.y - s * 0.55)); t.addLine(to: CGPoint(x: head.x + s / 2, y: head.y + s * 0.32)); t.addLine(to: CGPoint(x: head.x - s / 2, y: head.y + s * 0.32)); t.closeSubpath()
    ctx.addPath(t); ctx.setFillColor(rgb(0x1b232b)); ctx.fillPath()
}

func write(_ ctx: CGContext, _ name: String) {
    let flat = CGContext(data: nil, width: size, height: size, bitsPerComponent: 8, bytesPerRow: 0,
                         space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.noneSkipLast.rawValue)!
    flat.draw(ctx.makeImage()!, in: CGRect(x: 0, y: 0, width: size, height: size))
    let dest = CGImageDestinationCreateWithURL(outDir.appendingPathComponent(name) as CFURL, "public.png" as CFString, 1, nil)!
    CGImageDestinationAddImage(dest, flat.makeImage()!, nil); CGImageDestinationFinalize(dest)
    print("wrote \(name)")
}

let space = CGColorSpace(name: CGColorSpace.sRGB)!

// MARK: A — Ocean globe

do {
    let ctx = newContext()
    let bg = CGGradient(colorsSpace: space, colors: [rgb(0x2b86b8), rgb(0x0d3553), rgb(0x071d30)] as CFArray, locations: [0, 0.62, 1])!
    ctx.drawRadialGradient(bg, startCenter: CGPoint(x: 380, y: 300), startRadius: 0, endCenter: CGPoint(x: 512, y: 512), endRadius: 820, options: [.drawsAfterEndLocation])
    let o = Ortho(lat0: 28, lng0: 18, radius: 392, cx: 512, cy: 548)
    // Atmosphere glow.
    let glow = CGGradient(colorsSpace: space, colors: [rgb(0x9fe3ff, 0.55), rgb(0x9fe3ff, 0)] as CFArray, locations: [0, 1])!
    ctx.drawRadialGradient(glow, startCenter: CGPoint(x: o.cx, y: o.cy), startRadius: o.radius * 0.96, endCenter: CGPoint(x: o.cx, y: o.cy), endRadius: o.radius + 70, options: [])
    drawBody(ctx, body(o, saturation: 1.35, light: (-0.55, 0.6, 0.75), ambient: 0.42, rimColor: (150, 220, 255), rim: 0.55))
    ctx.saveGState(); ctx.addEllipse(in: CGRect(x: o.cx - o.radius, y: o.cy - o.radius, width: o.radius * 2, height: o.radius * 2)); ctx.clip()
    strokeArcs(ctx, o, color: rgb(0x3a2a40, 0.42), width: 1.6)
    // Highlight on the lit side.
    let spec = CGGradient(colorsSpace: space, colors: [rgb(0xffffff, 0.30), rgb(0xffffff, 0)] as CFArray, locations: [0, 1])!
    ctx.drawRadialGradient(spec, startCenter: CGPoint(x: o.cx - 150, y: o.cy - 180), startRadius: 0, endCenter: CGPoint(x: o.cx - 150, y: o.cy - 180), endRadius: 260, options: [])
    ctx.restoreGState()
    let (spot, _) = o.project(45.5, 9.5)
    ctx.setStrokeColor(rgb(0xff4fb0)); ctx.setLineWidth(7)
    ctx.strokeEllipse(in: CGRect(x: spot.x - 40, y: spot.y - 14, width: 80, height: 28))
    pin(ctx, tip: spot, r: 96, magenta: rgb(0xd61c86))
    write(ctx, "concept-a-ocean-globe.png")
}

// MARK: B — Survey target

do {
    let ctx = newContext()
    ctx.setFillColor(rgb(0xa9d2e4)); ctx.fill(CGRect(x: 0, y: 0, width: size, height: size))
    let o = Ortho(lat0: 42.5, lng0: 12.5, radius: 3300, cx: 512, cy: 512)
    drawBody(ctx, body(o, saturation: 1.25, light: (-0.5, 0.6, 0.7), ambient: 0.9, rimColor: nil, rim: 0))
    strokeArcs(ctx, o, color: rgb(0x5b3654, 0.85), width: 3.2)
    // Italy as the game prints an answer: overprint tint, diagonal hatching and a bold outline.
    let italy = countryPath(o, "ITA")
    ctx.saveGState(); ctx.addPath(italy); ctx.clip()
    ctx.setFillColor(rgb(0xc3177b, 0.22)); ctx.fill(CGRect(x: 0, y: 0, width: size, height: size))
    ctx.setStrokeColor(rgb(0xc3177b, 0.75)); ctx.setLineWidth(5)
    for k in stride(from: -1024, to: 2048, by: 26) { ctx.move(to: CGPoint(x: k, y: 0)); ctx.addLine(to: CGPoint(x: k - 1024, y: 1024)) }
    ctx.strokePath(); ctx.restoreGState()
    ctx.addPath(italy); ctx.setStrokeColor(rgb(0xc3177b)); ctx.setLineWidth(10); ctx.setLineJoin(.round); ctx.strokePath()
    // Vignette towards the edges so the centre reads first.
    let vig = CGGradient(colorsSpace: space, colors: [rgb(0x0b2236, 0), rgb(0x0b2236, 0.38)] as CFArray, locations: [0.55, 1])!
    ctx.drawRadialGradient(vig, startCenter: CGPoint(x: 512, y: 512), startRadius: 0, endCenter: CGPoint(x: 512, y: 512), endRadius: 760, options: [.drawsAfterEndLocation])
    // The Find-it reticle, centred on Italy's mainland.
    let c = o.project(42.4, 12.9).0
    let R: CGFloat = 250
    ctx.setShadow(offset: .zero, blur: 0, color: nil)
    for (color, w) in [(rgb(0xfbfcf8), CGFloat(34)), (rgb(0xc3177b), CGFloat(20))] {
        ctx.setStrokeColor(color); ctx.setLineWidth(w); ctx.setLineCap(.round)
        ctx.strokeEllipse(in: CGRect(x: c.x - R, y: c.y - R, width: R * 2, height: R * 2))
        for (dx, dy) in [(0.0, -1.0), (0.0, 1.0), (-1.0, 0.0), (1.0, 0.0)] {
            ctx.move(to: CGPoint(x: c.x + CGFloat(dx) * (R - 70), y: c.y + CGFloat(dy) * (R - 70)))
            ctx.addLine(to: CGPoint(x: c.x + CGFloat(dx) * (R + 70), y: c.y + CGFloat(dy) * (R + 70)))
        }
        ctx.strokePath()
    }
    ctx.setFillColor(rgb(0xfbfcf8)); ctx.fillEllipse(in: CGRect(x: c.x - 22, y: c.y - 22, width: 44, height: 44))
    ctx.setFillColor(rgb(0xc3177b)); ctx.fillEllipse(in: CGRect(x: c.x - 13, y: c.y - 13, width: 26, height: 26))
    write(ctx, "concept-b-survey-target.png")
}
