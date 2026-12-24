import SwiftUI

/// The ruled panel a tab lives in: a header strip over content that scrolls, at a fixed share of
/// the screen so the globe above keeps its room.
struct TabPanel<Content: View>: View {
    var title: String? = nil
    var detail = ""
    var share: CGFloat = 0.5
    @ViewBuilder let content: Content
    @Environment(\.dynamicTypeSize) private var typeSize

    var body: some View {
        VStack(spacing: 0) {
            if let title { PanelHeader(title: title, detail: detail) }
            ScrollView {
                content
            }
            .scrollBounceBehavior(.basedOnSize)
            .scrollEndFade()
            // Without a header the content also has to stop short of the rule at the top.
            .padding(.top, title == nil ? SheetRule.inset : 0)
        }
        .containerRelativeFrame(.vertical) { height, _ in height * (typeSize.isAccessibilitySize ? 0.68 : share) }
        .sheetCard()
    }
}
