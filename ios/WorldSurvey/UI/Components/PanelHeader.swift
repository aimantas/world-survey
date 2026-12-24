import SwiftUI

/// The header strip of a panel: where you are on the left, context or a menu on the right.
struct PanelHeader<Accessory: View>: View {
    let title: String
    var detail = ""
    var back: (() -> Void)?
    private let accessory: Accessory
    @Environment(\.dynamicTypeSize) private var typeSize

    /// A menu in place of the plain detail.
    init(title: String, @ViewBuilder accessory: () -> Accessory) {
        self.title = title
        self.accessory = accessory()
    }

    var body: some View {
        // A long title wraps beside its detail. With very large text the title comes first and the detail gives way.
        let titleFirst = typeSize.isAccessibilitySize
        HStack(spacing: 6) {
            if let back {
                Button(action: back) {
                    Label("Back", systemImage: "chevron.left")
                        .labelStyle(.iconOnly)
                        .font(.body.weight(.semibold))
                        .foregroundStyle(Theme.ink)
                        .frame(width: 44, height: 44)
                        .contentShape(.rect)
                }
            }
            Text(title)
                .font(.system(.footnote, weight: .bold).width(.condensed))
                .textCase(.uppercase)
                .tracking(1.4)
                .foregroundStyle(Theme.ink)
                // Long titles in German or French ("Höher oder niedriger · Bevölkerung") wrap rather than cut.
                .lineLimit(2)
                .minimumScaleFactor(0.9)
                .fixedSize(horizontal: false, vertical: true)
                .padding(.vertical, 5)
                .layoutPriority(titleFirst ? 2 : 0)
                .accessibilityAddTraits(.isHeader)
            Spacer(minLength: 8)
            if !detail.isEmpty {
                Text(detail)
                    .font(.system(.footnote, weight: .semibold).width(.condensed))
                    .textCase(.uppercase)
                    .tracking(1.4)
                    .foregroundStyle(Theme.ink3)
                    .multilineTextAlignment(.trailing)
                    .lineLimit(titleFirst ? 2 : 1)
                    .minimumScaleFactor(titleFirst ? 0.8 : 1)
                    .layoutPriority(1)
            }
            accessory
        }
        .padding(.leading, back == nil ? 16 : 4)
        .padding(.trailing, 16)
        .frame(minHeight: 44)
        // The strip grows with its text instead of letting the title print over its rules.
        .fixedSize(horizontal: false, vertical: true)
        .dynamicTypeSize(...DynamicTypeSize.accessibility1)
        .overlay(alignment: .bottom) { Rectangle().fill(Theme.ink.opacity(0.5)).frame(height: 1) }
    }
}

extension PanelHeader where Accessory == EmptyView {
    init(title: String, detail: String = "", back: (() -> Void)? = nil) {
        self.title = title
        self.detail = detail
        self.back = back
        accessory = EmptyView()
    }
}
