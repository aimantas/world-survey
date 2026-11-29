import SwiftUI

/// The answer card: the country, a stamp, what you did, a few facts, the points and the way on.
struct RevealView: View {
    @Environment(AppModel.self) private var model
    let session: GameSession
    let result: RoundResult
    let next: () -> Void

    @Environment(\.dynamicTypeSize) private var typeSize

    private var country: Country { result.round.country }

    /// Side by side normally; stacked at accessibility sizes, where a row cannot hold both.
    private var row: AnyLayout {
        typeSize.isAccessibilitySize ? AnyLayout(VStackLayout(alignment: .leading, spacing: 10)) : AnyLayout(HStackLayout(alignment: .top, spacing: 12))
    }

    private var footerRow: AnyLayout {
        typeSize.isAccessibilitySize ? AnyLayout(VStackLayout(alignment: .leading, spacing: 8)) : AnyLayout(HStackLayout(alignment: .center, spacing: 12))
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            row {
                HStack(alignment: .top, spacing: 12) {
                    FlagView(country: country, height: 44)
                    VStack(alignment: .leading, spacing: 2) {
                        PlaceName(country.name, style: .title3)
                        if let subregion = country.subregion {
                            Text(model.data.subregionName(subregion))
                                .font(.note(.subheadline))
                                .foregroundStyle(Theme.waterInk)
                                .fixedSize(horizontal: false, vertical: true)
                        }
                    }
                    Spacer(minLength: 4)
                }
                Stamp(text: stamp.text, color: stamp.color, angle: result.correct ? -6 : 5)
                    .padding(.top, 4)
                    .dynamicTypeSize(...DynamicTypeSize.accessibility1)
            }

            Text(verdict)
                .font(.subheadline)
                .foregroundStyle(Theme.ink)
                .fixedSize(horizontal: false, vertical: true)

            FactsGrid(country: country, units: model.progress.units, compact: true)

            footerRow {
                VStack(alignment: .leading, spacing: 1) {
                    Text("+\(result.points.formatted())")
                        .font(.measure(.title2, weight: .bold))
                        .foregroundStyle(result.correct ? Theme.surveyed : Theme.ink)
                    Text(pointsNote)
                        .font(.measure(.caption2, weight: .regular))
                        .foregroundStyle(Theme.ink3)
                }
                .accessibilityElement(children: .combine)
                if !typeSize.isAccessibilitySize { Spacer(minLength: 4) }
                if let url = country.pageURL {
                    Link("Country page", destination: url)
                        .font(.fieldLabel)
                        .textCase(.uppercase)
                        .tracking(1.1)
                        .foregroundStyle(Theme.ink)
                        .underline()
                        .lineLimit(2)
                        .multilineTextAlignment(.trailing)
                        .frame(minHeight: 44)
                }
                Button(action: next) {
                    Label(session.isLastRound ? String(localized: "Results") : String(localized: "Next"), systemImage: "arrow.right")
                        .labelStyle(TrailingIconLabelStyle())
                        .lineLimit(1)
                        .fixedSize()
                }
                .buttonStyle(InkButtonStyle())
                .overlay(alignment: .bottom) {
                    if let deadline = session.autoNextAt {
                        CountdownRule(deadline: deadline, total: GameSession.autoNextDelay)
                            .foregroundStyle(Theme.card.opacity(0.7))
                    }
                }
            }
        }
    }

    private var stamp: (text: String, color: Color) {
        if result.correct { return (result.newlySurveyed ? String(localized: "Surveyed") : String(localized: "Correct"), Theme.surveyed) }
        if result.grade == .close { return (String(localized: "stamp.close", defaultValue: "Close", comment: "Stamp on a near miss"), Theme.amber) }
        return (String(localized: "Missed"), Theme.overprint)
    }

    private var verdict: AttributedString {
        let units = model.progress.units
        let seconds = Figures.decimal(result.ms / 1000)
        var text: AttributedString
        switch result.round.kind {
        case .find, .flagHunt:
            if result.correct {
                text = AttributedString(result.newlySurveyed ? String(localized: "Found in \(seconds) s. It prints in colour from now on.") : String(localized: "Found in \(seconds) s."))
            } else if let picked = result.picked, let km = result.km {
                text = Phrases.pickedOff(picked, distance: units.format(km: km))
            } else {
                text = AttributedString(String(localized: "Not found."))
            }
        case .capitalPin:
            text = Phrases.pinLanded(country, distance: units.format(km: result.km ?? 0))
        case .nameIt, .flagQuiz:
            if result.correct {
                text = AttributedString(String(localized: "Right in \(seconds) s."))
            } else if let picked = result.picked {
                text = Phrases.picked(picked, answer: country)
            } else {
                text = AttributedString(String(localized: "Missed."))
            }
        case .capitalQuiz:
            if result.correct {
                text = Phrases.capitalRight(country)
            } else if let picked = result.picked, picked.capital != nil {
                text = Phrases.capitalWrong(picked: picked, answer: country)
            } else {
                text = AttributedString(String(localized: "Missed."))
            }
        case .higherLower:
            text = AttributedString("")
        }
        return text
    }

    private var pointsNote: String {
        if result.correct {
            var parts: [String] = []
            if session.config.mode == .streak, session.streak > 1, Scoring.streakMultiplier(session.streak - 1) > 1 {
                parts.append(String(localized: "×\(Scoring.streakMultiplier(session.streak - 1).formatted()) streak"))
            }
            if result.timeBonus > 0 { parts.append(String(localized: "\(result.timeBonus.formatted()) time bonus")) }
            return parts.isEmpty ? String(localized: "points") : parts.joined(separator: " · ")
        }
        return result.points > 0 ? String(localized: "near miss") : String(localized: "no points")
    }
}
