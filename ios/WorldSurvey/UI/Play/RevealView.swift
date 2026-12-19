import SwiftUI

/// The answer card: the country, a stamp, what you did, a few facts, the points and the way on.
struct RevealView: View {
    @Environment(AppModel.self) private var model
    let session: GameSession
    let result: RoundResult
    let next: () -> Void

    @Environment(\.dynamicTypeSize) private var typeSize
    @AccessibilityFocusState private var nameFocused: Bool

    private var country: Country { result.round.country }

    private var footerRow: AnyLayout {
        typeSize.isAccessibilitySize ? AnyLayout(VStackLayout(alignment: .leading, spacing: 8)) : AnyLayout(HStackLayout(alignment: .center, spacing: 12))
    }

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            if typeSize.isAccessibilitySize {
                heading(lines: 3)
                stamp
                verdict
                // Before the facts: with very large text they fill the panel, and nothing moves on by itself.
                NextButton(session: session, next: next)
            } else {
                // A short name shares its row with the stamp. A longer one gets the full width instead of
                // shrinking, and the stamp moves down to the verdict.
                ViewThatFits(in: .horizontal) {
                    VStack(alignment: .leading, spacing: 12) {
                        HStack(alignment: .top, spacing: 12) {
                            heading(lines: 1)
                            Spacer(minLength: 4)
                            stamp.fixedSize()
                        }
                        verdict.frame(idealWidth: 0, maxWidth: .infinity, alignment: .leading)
                    }
                    VStack(alignment: .leading, spacing: 10) {
                        heading(lines: 3)
                        HStack(spacing: 12) {
                            verdict.frame(maxWidth: .infinity, alignment: .leading)
                            stamp.fixedSize()
                        }
                    }
                }
            }

            FactsGrid(country: country, units: model.progress.units, compact: true)

            footerRow {
                VStack(alignment: .leading, spacing: 1) {
                    Text("+\(result.points.formatted())")
                        .font(.measure(.title2, weight: .bold))
                        .foregroundStyle(result.correct ? Theme.surveyed : Theme.ink)
                        .fixedSize()
                    Text(pointsNote)
                        .font(.measure(.caption2, weight: .regular))
                        .foregroundStyle(Theme.ink3)
                }
                .accessibilityElement(children: .combine)
                if !typeSize.isAccessibilitySize { Spacer(minLength: 0) }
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
                        .layoutPriority(1)
                }
                if !typeSize.isAccessibilitySize { NextButton(session: session, next: next) }
            }
        }
        .task {
            // VoiceOver goes on from the country's name, once the card has faded in.
            try? await Task.sleep(for: .milliseconds(300))
            nameFocused = true
        }
    }

    private func heading(lines: Int) -> some View {
        // The one word in any language that does not fit beside the flag: "Zentralafrikanische".
        let longestWord = country.name.split { $0 == " " || $0 == "-" }.map(\.count).max() ?? 0
        return HStack(alignment: .top, spacing: 12) {
            FlagView(country: country, height: 44)
            VStack(alignment: .leading, spacing: 2) {
                PlaceName(country.name, style: longestWord > 17 ? .headline : .title3, lines: lines, minimumScale: lines == 1 ? 1 : 0.8)
                    .accessibilityFocused($nameFocused)
                if let subregion = country.subregion {
                    Text(model.data.subregionName(subregion))
                        .font(.note(.subheadline))
                        .foregroundStyle(Theme.waterInk)
                        .fixedSize(horizontal: false, vertical: true)
                }
            }
        }
    }

    private var stamp: some View {
        Stamp(text: result.stampWord, color: stampColor, angle: result.correct ? -6 : 5)
            .padding(.top, 4)
            .dynamicTypeSize(...DynamicTypeSize.accessibility1)
    }

    /// What you did. After a flag quiz miss the flag you took it for stands beside the words.
    private var verdict: some View {
        HStack(spacing: 8) {
            if result.round.kind == .flagQuiz, !result.correct, let picked = result.picked {
                FlagView(country: picked, height: 22)
            }
            Text(result.verdict(units: model.progress.units))
                .font(.subheadline)
                .foregroundStyle(Theme.ink)
                .fixedSize(horizontal: false, vertical: true)
        }
    }

    private var stampColor: Color {
        if result.correct { return Theme.surveyed }
        return result.grade == .close ? Theme.amberInk : Theme.overprint
    }

    private var pointsNote: String {
        if result.correct {
            var parts: [String] = []
            if session.config.mode.isMixedRun, session.streak > 1, Scoring.streakMultiplier(session.streak - 1) > 1 {
                parts.append(String(localized: "×\(Scoring.streakMultiplier(session.streak - 1).formatted()) streak"))
            }
            if result.timeBonus > 0 { parts.append(String(localized: "\(result.timeBonus.formatted()) time bonus")) }
            return parts.isEmpty ? String(localized: "points") : parts.joined(separator: " · ")
        }
        // The stamp gives the verdict; only a "Close" one is a near miss here too.
        if result.grade == .close { return String(localized: "near miss") }
        return result.points > 0 ? String(localized: "points") : String(localized: "no points")
    }
}
