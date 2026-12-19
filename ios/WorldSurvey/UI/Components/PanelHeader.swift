import SwiftUI

/// The header strip of a panel: where you are on the left, context on the right.
struct PanelHeader: View {
    let title: String
    var detail = ""
    var back: (() -> Void)?

    var body: some View {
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
                .accessibilityAddTraits(.isHeader)
            Spacer(minLength: 8)
            Text(detail)
                .font(.system(.footnote, weight: .semibold).width(.condensed))
                .textCase(.uppercase)
                .tracking(1.4)
                .foregroundStyle(Theme.ink3)
                .lineLimit(1)
                .layoutPriority(1)
        }
        .padding(.leading, back == nil ? 16 : 4)
        .padding(.trailing, 16)
        .frame(minHeight: 44)
        .overlay(alignment: .bottom) { Rectangle().fill(Theme.ink.opacity(0.5)).frame(height: 1) }
    }
}
