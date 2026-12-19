import SwiftUI

/// The magenta rule just inside a card's edge (`sheetCard`).
enum SheetRule {
    /// Scrolling content ends this far from the edge, so the rule never runs through it.
    static let inset: CGFloat = 5
}

extension View {
    /// For a scroll view at the bottom of a card: what goes on below fades into the card, so a list that is
    /// cut does not look finished. At its end the fade is gone.
    func scrollEndFade() -> some View {
        modifier(ScrollEndFade())
    }
}

private struct ScrollEndFade: ViewModifier {
    @State private var hasMore = false

    func body(content: Content) -> some View {
        content
            .onScrollGeometryChange(for: Bool.self) { geometry in
                geometry.visibleRect.maxY < geometry.contentSize.height - 2
            } action: { _, more in
                hasMore = more
            }
            .overlay(alignment: .bottom) {
                LinearGradient(colors: [Theme.card.opacity(0), Theme.card], startPoint: .top, endPoint: .bottom)
                    .frame(height: 20)
                    .opacity(hasMore ? 1 : 0)
                    .allowsHitTesting(false)
            }
            .padding(.bottom, SheetRule.inset)
    }
}
