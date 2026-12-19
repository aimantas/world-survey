import SwiftUI

/// Higher or lower: one country's number is printed, the other's is the question.
struct HigherLowerView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.dynamicTypeSize) private var typeSize
    let session: GameSession
    let round: Round
    let next: () -> Void

    private var result: RoundResult? { session.phase == .revealed ? session.lastResult : nil }

    var body: some View {
        if let stat = round.stat, let other = round.other {
            VStack(alignment: .leading, spacing: 12) {
                if let result, typeSize.isAccessibilitySize {
                    // With very large text the answer and the way on take the question's place.
                    verdictText(result)
                    NextButton(session: session, next: next)
                } else {
                    Text(Phrases.hlQuestion(stat.label, round.country))
                        .font(.note(.body))
                        .foregroundStyle(Theme.waterInk)
                        .fixedSize(horizontal: false, vertical: true)
                }

                comparison(stat: stat, other: other)
                    .padding(12)
                    .overlay { Rectangle().strokeBorder(Theme.ink, lineWidth: 1.2) }

                if let result {
                    if !typeSize.isAccessibilitySize { verdictText(result) }
                    HStack {
                        VStack(alignment: .leading, spacing: 1) {
                            Text("\(session.score)")
                                .font(.measure(.title2, weight: .bold))
                                .foregroundStyle(Theme.ink)
                            Text("in a row")
                                .font(.measure(.caption2, weight: .regular))
                                .foregroundStyle(Theme.ink3)
                        }
                        .accessibilityElement(children: .combine)
                        Spacer()
                        if !typeSize.isAccessibilitySize { NextButton(session: session, next: next) }
                    }
                } else {
                    HStack(spacing: 8) {
                        Button {
                            session.answerHigherLower(higher: false)
                        } label: {
                            Label("Less", systemImage: "arrow.down")
                                .frame(maxWidth: .infinity)
                        }
                        .buttonStyle(RuledButtonStyle())
                        Button {
                            session.answerHigherLower(higher: true)
                        } label: {
                            Label("More", systemImage: "arrow.up")
                                .frame(maxWidth: .infinity)
                        }
                        .buttonStyle(RuledButtonStyle())
                    }
                }
            }
        }
    }

    @ViewBuilder private func comparison(stat: Stat, other: Country) -> some View {
        let given = side(other, stat: stat, value: stat.value(other), asked: false)
        let asked = side(round.country, stat: stat, value: result == nil ? nil : stat.value(round.country), asked: true)
        if typeSize.isAccessibilitySize {
            // Very large text: one country below the other, so names and numbers stay whole.
            VStack(alignment: .leading, spacing: 10) {
                given
                Rectangle().fill(Theme.hair).frame(height: 1)
                asked
            }
        } else {
            // Aligned on the first line of the two names, with equal room on both sides of the rule.
            HStack(alignment: .firstTextBaseline, spacing: 0) {
                given
                Text("vs")
                    .font(.note(.subheadline))
                    .foregroundStyle(Theme.waterInk)
                    .fixedSize()
                    .padding(.vertical, 6)
                    .background(Theme.card)
                    .padding(.horizontal, 10)
                asked
            }
            .background { Rectangle().fill(Theme.hair).frame(width: 1) }
        }
    }

    private func side(_ country: Country, stat: Stat, value: Double?, asked: Bool) -> some View {
        let heading = typeSize.isAccessibilitySize ? AnyLayout(HStackLayout(spacing: 10)) : AnyLayout(VStackLayout(alignment: .leading, spacing: 5))
        return VStack(alignment: .leading, spacing: 5) {
            heading {
                FlagView(country: country, height: 30)
                Text(country.name)
                    .font(.system(.footnote, weight: .bold).width(.expanded))
                    .textCase(.uppercase)
                    .tracking(1.2)
                    .foregroundStyle(Theme.ink)
                    .lineLimit(3)
                    .minimumScaleFactor(0.7)
            }
            Text(value.map(stat.format) ?? "?")
                .font(.measure(.headline, weight: .bold))
                .foregroundStyle(asked ? Theme.overprint : Theme.ink)
                .contentTransition(.numericText())
            if let year = stat.year(country), value != nil {
                Text(Figures.worldBank(year))
                    .font(.note(.caption))
                    .foregroundStyle(Theme.ink3)
            }
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityElement(children: .combine)
    }

    private func verdictText(_ result: RoundResult) -> some View {
        Text(verdict(result))
            .font(.subheadline)
            .foregroundStyle(Theme.ink)
            .fixedSize(horizontal: false, vertical: true)
    }

    private func verdict(_ result: RoundResult) -> AttributedString {
        var lead = AttributedString(result.higherLowerLead)
        lead.font = .subheadline.weight(.bold)
        lead.foregroundColor = result.correct ? Theme.surveyed : Theme.overprint
        return lead + AttributedString(" ") + result.verdict(units: model.progress.units)
    }
}
