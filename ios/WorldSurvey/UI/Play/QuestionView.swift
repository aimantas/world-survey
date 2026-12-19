import SwiftUI

/// The question for one round, with its four options where the round has them.
struct QuestionView: View {
    @Environment(AppModel.self) private var model
    let session: GameSession
    let round: Round
    @Environment(\.dynamicTypeSize) private var typeSize

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            prompt
            if !round.options.isEmpty {
                LazyVGrid(columns: columns, spacing: 8) {
                    ForEach(round.options) { option in
                        Button {
                            session.choose(option)
                        } label: {
                            Text(round.kind == .capitalQuiz ? option.capital ?? option.name : option.name)
                                .font(.system(.subheadline, weight: .semibold))
                                .multilineTextAlignment(.center)
                                .fixedSize(horizontal: false, vertical: true)
                                .frame(minHeight: 38)
                        }
                        .buttonStyle(OptionButtonStyle())
                    }
                }
            }
            if let nudge = session.nudge {
                Text(nudge)
                    .font(.note(.subheadline))
                    .foregroundStyle(Theme.overprint)
                    .transition(.opacity)
            }
        }
    }

    private var columns: [GridItem] {
        let count = typeSize.isAccessibilitySize ? 1 : 2
        return Array(repeating: GridItem(.flexible(), spacing: 8), count: count)
    }

    @ViewBuilder
    private var prompt: some View {
        switch round.kind {
        case .find:
            VStack(alignment: .leading, spacing: 4) {
                Text(round.isRetry ? String(localized: "Once more: find") : String(localized: "Find")).fieldLabelStyle()
                PlaceName(round.country.name)
                instruction("Tap the country on the globe. Pinch to zoom in.")
            }
        case .flagHunt:
            HStack(alignment: .center, spacing: 14) {
                FlagView(country: round.country, height: 66)
                    .accessibilityHidden(false)
                    .accessibilityLabel("A flag")
                VStack(alignment: .leading, spacing: 4) {
                    Text("Flag hunt").fieldLabelStyle()
                    instruction("Whose flag is this? Tap its country on the globe.")
                }
            }
        case .capitalPin:
            VStack(alignment: .leading, spacing: 4) {
                Text("Drop a pin on").fieldLabelStyle()
                PlaceName(round.country.capital ?? round.country.name)
                instruction("Tap the globe where the city is. Closer scores more.")
            }
        case .nameIt:
            VStack(alignment: .leading, spacing: 4) {
                Text(round.isRetry ? String(localized: "Once more") : String(localized: "Name it")).fieldLabelStyle()
                Text("Which country is marked on the globe?")
                    .font(.note(.body))
                    .foregroundStyle(Theme.waterInk)
                    .fixedSize(horizontal: false, vertical: true)
                    .accessibilityLabel(round.spokenClue(data: model.data))
            }
        case .flagQuiz:
            // The flag is the question, so it gets the room: large and centred above the four names.
            VStack(spacing: 8) {
                Text("Whose flag is this?")
                    .font(.note(.title3))
                    .foregroundStyle(Theme.waterInk)
                    .multilineTextAlignment(.center)
                    .accessibilityAddTraits(.isHeader)
                FlagView(country: round.country, height: typeSize.isAccessibilitySize ? 90 : 118)
                    .shadow(color: Theme.ink.opacity(0.18), radius: 6, y: 3)
                    .accessibilityHidden(false)
                    .accessibilityLabel(round.spokenClue(data: model.data))
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 4)
            }
        case .capitalQuiz:
            let prompt = Phrases.capitalQuizPrompt(round.country)
            VStack(alignment: .leading, spacing: 4) {
                Text(prompt.lede).fieldLabelStyle()
                PlaceName(prompt.place)
            }
        case .higherLower:
            EmptyView()
        }
    }

    /// What to do on the globe, and a quiet way on for anyone who does not know the place.
    private func instruction(_ text: LocalizedStringKey) -> some View {
        let layout = typeSize.isAccessibilitySize
            ? AnyLayout(VStackLayout(alignment: .leading, spacing: 0))
            : AnyLayout(HStackLayout(spacing: 12))
        return layout {
            Text(text)
                .font(.note(.subheadline))
                .foregroundStyle(Theme.waterInk)
                .fixedSize(horizontal: false, vertical: true)
                .frame(maxWidth: .infinity, alignment: .leading)
            Button {
                session.giveUp()
            } label: {
                Text("Show answer")
                    .font(.fieldLabel)
                    .textCase(.uppercase)
                    .tracking(1.1)
                    .foregroundStyle(Theme.ink)
                    .underline()
                    .multilineTextAlignment(.leading)
                    .fixedSize(horizontal: false, vertical: true)
                    .frame(minHeight: 44)
                    .contentShape(.rect)
            }
            .accessibilityHint("Counts as a miss")
        }
    }
}
