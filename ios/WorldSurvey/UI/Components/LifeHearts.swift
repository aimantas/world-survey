import SwiftUI

/// The adjacent label or the counter supplies the accessible value.
struct LifeHearts: View {
    let remaining: Int
    let total: Int

    var body: some View {
        HStack(spacing: 3) {
            ForEach(0..<total, id: \.self) { index in
                Image(systemName: index < remaining ? "heart.fill" : "heart")
                    .foregroundStyle(index < remaining ? Theme.overprint : Theme.ink3)
            }
        }
        .font(.footnote.weight(.semibold))
        .accessibilityHidden(true)
    }
}
