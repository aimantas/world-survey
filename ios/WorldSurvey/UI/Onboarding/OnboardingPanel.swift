import SwiftUI

/// The first launch, in three short steps on the same sheet the game uses: what this is, one real
/// find on the globe, and where to start. The globe above stays live the whole time.
struct OnboardingPanel: View {
    @Environment(AppModel.self) private var model
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    let finish: () -> Void

    enum Step: Int, CaseIterable { case welcome, tryIt, setup }
    @State private var step = Step.welcome

    var body: some View {
        VStack(spacing: 0) {
            header
            Group {
                switch step {
                case .welcome: WelcomeStep { go(.tryIt) }
                case .tryIt: TryItStep { go(.setup) }
                case .setup: SetupStep(finish: finish)
                }
            }
            .id(step)
            .transition(reduceMotion ? .opacity : .asymmetric(insertion: .move(edge: .trailing).combined(with: .opacity),
                                                              removal: .move(edge: .leading).combined(with: .opacity)))
        }
        .clipped()
        .sheetCard()
        .onAppear { stage(step) }
    }

    private var header: some View {
        HStack(spacing: 10) {
            HStack(spacing: 5) {
                ForEach(Step.allCases, id: \.self) { s in
                    Capsule()
                        .fill(s.rawValue <= step.rawValue ? Theme.overprint : Theme.hair)
                        .frame(width: s == step ? 22 : 8, height: 6)
                }
            }
            .animation(.snappy, value: step)
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(Text("Step \(step.rawValue + 1) of \(Step.allCases.count)"))
            Spacer()
            if step != .setup {
                Button("Skip") { finish() }
                    .font(.system(.footnote, weight: .bold).width(.condensed))
                    .textCase(.uppercase)
                    .tracking(1.4)
                    .foregroundStyle(Theme.ink3)
                    .frame(minHeight: 44)
                    .accessibilityHint("Goes straight to the games")
            }
        }
        .padding(.horizontal, 16)
        .frame(minHeight: 44)
        .overlay(alignment: .bottom) { Rectangle().fill(Theme.ink.opacity(0.5)).frame(height: 1) }
    }

    private func go(_ next: Step) {
        model.feedback.play(.tap)
        withAnimation(reduceMotion ? .easeInOut(duration: 0.2) : .snappy(duration: 0.4)) { step = next }
        stage(next)
    }

    /// Sets the globe for each step.
    private func stage(_ step: Step) {
        let globe = model.globe
        globe.clear()
        switch step {
        case .welcome:
            globe.interactive = true
            globe.onPick = nil
            globe.idleSpin = true
            globe.zoomOut()
        case .tryIt:
            globe.idleSpin = false
            globe.overview(region: "Americas")
        case .setup:
            globe.onPick = nil
            globe.idleSpin = model.region == "World"
            globe.overview(region: model.region)
        }
    }
}

// MARK: - Step 1

private struct WelcomeStep: View {
    let next: () -> Void
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var shown = false

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            VStack(alignment: .leading, spacing: 6) {
                Text("Hello, surveyor")
                    .fieldLabelStyle()
                Text("Learn every country by playing on a real globe.")
                    .font(.place(.title2))
                    .foregroundStyle(Theme.ink)
                    .fixedSize(horizontal: false, vertical: true)
            }
            VStack(alignment: .leading, spacing: 10) {
                feature("scope", Text("Find countries on the relief globe. Close taps still score."), delay: 0.05)
                feature("flag", Text("Flags, capitals and the lookalikes that trip everyone up."), delay: 0.15)
                feature("calendar", Text("A new five-country expedition every day."), delay: 0.25)
                feature("paintbrush.pointed", Text("Every country you get right prints in colour on your map."), delay: 0.35)
            }
            Button(action: next) {
                Label("Let's go", systemImage: "arrow.right")
                    .labelStyle(TrailingIconLabelStyle())
                    .frame(maxWidth: .infinity)
            }
            .buttonStyle(InkButtonStyle(color: Theme.overprint))
            .padding(.top, 4)
        }
        .padding(16)
        .onAppear { shown = true }
    }

    private func feature(_ symbol: String, _ text: Text, delay: Double) -> some View {
        HStack(alignment: .top, spacing: 12) {
            Image(systemName: symbol)
                .font(.body.weight(.semibold))
                .foregroundStyle(Theme.overprint)
                .frame(width: 34, height: 34)
                .background(Theme.overprintSoft)
                .accessibilityHidden(true)
            text
                .font(.subheadline)
                .foregroundStyle(Theme.ink2)
                .fixedSize(horizontal: false, vertical: true)
                .frame(minHeight: 34, alignment: .leading)
        }
        .opacity(shown || reduceMotion ? 1 : 0)
        .offset(x: shown || reduceMotion ? 0 : 24)
        .animation(.spring(duration: 0.5, bounce: 0.25).delay(delay), value: shown)
        .accessibilityElement(children: .combine)
    }
}

// MARK: - Step 2

/// One real round of Find it: the globe takes the tap, a near miss names what you hit, and a
/// second miss shows the answer.
private struct TryItStep: View {
    @Environment(AppModel.self) private var model
    @Environment(\.accessibilityVoiceOverEnabled) private var voiceOver
    let next: () -> Void

    private static let targetIso = "BRA"
    @State private var found = false
    @State private var lastWrong: Country?
    @State private var misses = 0
    @State private var hitSea = false

    private var target: Country? { model.data.country(Self.targetIso) }

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text(found ? "Surveyed" : "Your first find")
                .fieldLabelStyle()
            HStack(alignment: .firstTextBaseline) {
                VStack(alignment: .leading, spacing: 4) {
                    if let target {
                        HStack(spacing: 10) {
                            FlagView(country: target, height: 26)
                            Text(target.name)
                                .font(.place(.title2))
                                .textCase(.uppercase)
                                .foregroundStyle(Theme.ink)
                                .lineLimit(1)
                                .minimumScaleFactor(0.6)
                        }
                    }
                }
                Spacer(minLength: 8)
                if found {
                    Stamp(text: String(localized: "Found"), color: Theme.surveyed)
                }
            }
            Text(message)
                .font(.note(.subheadline))
                .foregroundStyle(found ? Theme.surveyed : Theme.waterInk)
                .fixedSize(horizontal: false, vertical: true)
                .contentTransition(.opacity)
                .animation(.easeInOut(duration: 0.2), value: message)
            if found {
                Button(action: next) {
                    Label("Next", systemImage: "arrow.right")
                        .labelStyle(TrailingIconLabelStyle())
                        .frame(maxWidth: .infinity)
                }
                .buttonStyle(InkButtonStyle(color: Theme.overprint))
                .transition(.opacity.combined(with: .move(edge: .bottom)))
            } else if voiceOver || misses >= 3 {
                Button {
                    if let target { succeed(target) }
                } label: {
                    Text("Show me").frame(maxWidth: .infinity)
                }
                .buttonStyle(RuledButtonStyle())
            }
        }
        .padding(16)
        .animation(.snappy, value: found)
        .onAppear(perform: arm)
        .onDisappear { model.globe.onPick = nil }
    }

    private var message: String {
        if found {
            return String(localized: "That's every game in one move: read, look, tap. The closer you are, the more points you score.")
        }
        if hitSea, let target {
            return String(localized: "That's open sea. \(target.name) is on land, in South America.")
        }
        if let lastWrong, let target {
            if misses >= 2 {
                return String(localized: "That's \(lastWrong.name). \(target.name) is outlined now: tap inside it.")
            }
            return String(localized: "That's \(lastWrong.name). Try again: \(target.name) is the biggest country in South America.")
        }
        return String(localized: "Tap it on the globe above. Drag to turn the globe, pinch to zoom.")
    }

    private func arm() {
        model.globe.interactive = true
        model.globe.onPick = { pick in
            guard !found, let target else { return }
            let hit = pick.nearbyTiny.first ?? pick.country
            if hit?.iso3 == target.iso3 {
                succeed(target)
            } else if let hit {
                hitSea = false
                misses += 1
                lastWrong = hit
                model.globe.clearHighlights()
                model.globe.highlight(hit, style: .wrong, label: true)
                model.feedback.play(.miss)
                if misses >= 2 {
                    model.globe.highlight(target, style: .focus)
                    model.globe.fly(to: target)
                }
            } else {
                hitSea = true
                model.feedback.play(.near)
            }
        }
    }

    private func succeed(_ target: Country) {
        found = true
        model.globe.clearHighlights()
        model.globe.highlight(target, style: .correct, label: true)
        model.globe.fly(to: target)
        model.feedback.play(.stamp)
    }
}

// MARK: - Step 3

private struct SetupStep: View {
    @Environment(AppModel.self) private var model
    let finish: () -> Void

    private let columns = [GridItem(.flexible(), spacing: 6), GridItem(.flexible(), spacing: 6), GridItem(.flexible(), spacing: 6)]

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("Where do you want to start?")
                .font(.place(.title3))
                .foregroundStyle(Theme.ink)
                .fixedSize(horizontal: false, vertical: true)
            LazyVGrid(columns: columns, spacing: 6) {
                ForEach(WorldData.regions, id: \.self) { region in
                    chip(selected: model.region == region) {
                        Text(LocalizedStringKey(region))
                    } action: {
                        model.setRegion(region)
                        model.globe.idleSpin = region == "World"
                        model.globe.overview(region: region)
                    }
                }
            }
            Text("Level").fieldLabelStyle().padding(.top, 2)
            HStack(spacing: 6) {
                ForEach(Difficulty.allCases) { level in
                    chip(selected: model.difficulty == level) {
                        Text(level.label)
                    } action: {
                        model.setDifficulty(level)
                    }
                }
            }
            Text(model.difficulty.note)
                .font(.note(.footnote))
                .foregroundStyle(Theme.waterInk)
            Text("You can change both any time on the Play tab.")
                .font(.footnote)
                .foregroundStyle(Theme.ink3)
                .fixedSize(horizontal: false, vertical: true)
            Button(action: finish) {
                Label("Start surveying", systemImage: "arrow.right")
                    .labelStyle(TrailingIconLabelStyle())
                    .frame(maxWidth: .infinity)
            }
            .buttonStyle(InkButtonStyle(color: Theme.overprint))
        }
        .padding(16)
        .sensoryFeedback(.selection, trigger: model.region) { _, _ in model.feedback.hapticsOn }
        .sensoryFeedback(.selection, trigger: model.difficulty) { _, _ in model.feedback.hapticsOn }
    }

    private func chip(selected: Bool, @ViewBuilder label: () -> Text, action: @escaping () -> Void) -> some View {
        Button(action: action) {
            label()
                .font(.system(.subheadline, weight: .semibold))
                .lineLimit(1)
                .minimumScaleFactor(0.75)
                .foregroundStyle(selected ? Theme.card : Theme.ink)
                .padding(.horizontal, 8)
                .frame(maxWidth: .infinity, minHeight: 42)
                .background(selected ? Theme.ink : Theme.card)
                .overlay { Rectangle().strokeBorder(Theme.ink, lineWidth: selected ? 0 : 1) }
                .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(selected ? [.isButton, .isSelected] : .isButton)
    }
}
