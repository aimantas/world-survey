import CoreGraphics

/// Finds room for a label on the globe among the marks around it, in screen points.
enum LabelRoom {
    /// How far a label moves up (negative) or down so it touches none of `others`: the shortest way that stays
    /// inside `band`, and zero when nothing is in the way. Where up and down are equally far it goes down.
    static func shift(for label: CGRect, avoiding others: [CGRect], gap: CGFloat, within band: ClosedRange<CGFloat>) -> CGFloat {
        func isClear(_ dy: CGFloat) -> Bool {
            let moved = label.offsetBy(dx: 0, dy: dy)
            return !others.contains { $0.intersects(moved) }
        }
        guard !isClear(0) else { return 0 }
        let ways = others.flatMap { [$0.maxY + gap - label.minY, $0.minY - gap - label.maxY] }
        let free = ways.filter { isClear($0) && label.minY + $0 >= band.lowerBound && label.maxY + $0 <= band.upperBound }
        return free.min { abs($0) == abs($1) ? $0 > $1 : abs($0) < abs($1) } ?? 0
    }
}
