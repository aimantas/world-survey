import SwiftUI

/// A place name in map lettering: wide, letter-spaced capitals that shrink before they wrap badly.
struct PlaceName: View {
    let name: String
    var style = Font.TextStyle.title2
    var lines = 2
    var minimumScale: CGFloat = 0.6

    init(_ name: String, style: Font.TextStyle = .title2, lines: Int = 2, minimumScale: CGFloat = 0.6) {
        self.name = name
        self.style = style
        self.lines = lines
        self.minimumScale = minimumScale
    }

    var body: some View {
        Text(name)
            .font(.place(style))
            .textCase(.uppercase)
            .tracking(2)
            .foregroundStyle(Theme.ink)
            .lineLimit(lines)
            .minimumScaleFactor(minimumScale)
            .accessibilityAddTraits(.isHeader)
    }
}
