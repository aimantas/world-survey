import SwiftUI

/// The label of a small menu: what is chosen on paper grey, with a chevron. "World · Easy", "Not surveyed · 17"
struct MenuTag: View {
    let first: String
    let second: String
    var boxHeight: CGFloat

    init(_ first: String, _ second: String, boxHeight: CGFloat = 34) {
        self.first = first
        self.second = second
        self.boxHeight = boxHeight
    }

    var body: some View {
        HStack(spacing: 5) {
            Text(first)
            Text(verbatim: "·").foregroundStyle(Theme.ink3)
            Text(second)
            Image(systemName: "chevron.up.chevron.down")
                .font(.caption2.weight(.bold))
        }
        .font(.system(.footnote, weight: .semibold))
        .foregroundStyle(Theme.ink)
        .lineLimit(1)
        .padding(.horizontal, 10)
        .frame(minHeight: boxHeight)
        .background(Theme.paperDeep)
        .frame(minHeight: 44)
        .contentShape(.rect)
    }
}
