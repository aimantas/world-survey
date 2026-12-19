import SwiftUI

/// The way on from an answer card. While the next country is on its way, a rule drains along the bottom of
/// Next in place of its arrow, and a pause button beside it keeps the card up. Once the card is held the row
/// keeps its shape, so a second tap on pause does not land on Next.
struct NextButton: View {
    let session: GameSession
    let next: () -> Void
    @State private var hadCountdown = false

    var body: some View {
        let isCounting = session.autoNextAt != nil
        let hasPause = isCounting || hadCountdown
        HStack(spacing: 8) {
            if hasPause {
                Button {
                    session.cancelAutoNext()
                } label: {
                    Label("Stay on this card", systemImage: "pause.fill")
                        .labelStyle(.iconOnly)
                        .font(.footnote.weight(.bold))
                        .foregroundStyle(Theme.ink)
                        .frame(width: 44, height: 52)
                        .overlay { Rectangle().strokeBorder(Theme.ink, lineWidth: 1.5) }
                        .contentShape(.rect)
                }
                .buttonStyle(.plain)
                .opacity(isCounting ? 1 : 0)
                .allowsHitTesting(isCounting)
                .accessibilityHidden(!isCounting)
            }
            Button(action: next) {
                HStack(spacing: 10) {
                    Text(session.isLastRound ? "Results" : "Next")
                    if !hasPause { Image(systemName: "arrow.right").accessibilityHidden(true) }
                }
                .lineLimit(1)
                .fixedSize()
            }
            .buttonStyle(InkButtonStyle(inset: hasPause ? 14 : 20))
            .overlay(alignment: .bottom) {
                if let deadline = session.autoNextAt {
                    CountdownRule(deadline: deadline, total: session.autoNextLength)
                        .foregroundStyle(Theme.card.opacity(0.7))
                }
            }
        }
        .onChange(of: isCounting, initial: true) {
            if isCounting { hadCountdown = true }
        }
    }
}
