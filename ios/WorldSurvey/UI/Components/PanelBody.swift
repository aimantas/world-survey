import SwiftUI

/// Shows its content at its natural height, and scrolls it once it would outgrow the panel.
struct PanelBody<Content: View>: View {
    @Environment(\.panelBodyMaxHeight) private var maxHeight
    @State private var contentHeight: CGFloat = 0
    @State private var position = ScrollPosition(edge: .top)
    /// The panel returns to its first line when this changes, such as when an answer takes the place of a question.
    var isAnswered = false
    @ViewBuilder let content: Content

    var body: some View {
        ScrollView {
            content
                .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { contentHeight = $0 }
        }
        .scrollBounceBehavior(.basedOnSize)
        .scrollPosition($position)
        .onChange(of: isAnswered) { position.scrollTo(edge: .top) }
        // A scroll view takes all the height it is offered, so the panel is sized from its content.
        .frame(height: min(maxHeight, contentHeight > 0 ? contentHeight : 140))
    }
}
