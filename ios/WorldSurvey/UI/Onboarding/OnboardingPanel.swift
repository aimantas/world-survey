import SwiftUI

/// The first launch, in five quick, playful steps on the same sheet the game uses: a count-up hello,
/// a pick-your-level joke that sets the difficulty, one real find on the globe, a flag trick that fools
/// most people, and a surveyor's licence with a little confetti. The globe above stays live throughout.
struct OnboardingPanel: View {
    @Environment(AppModel.self) private var model
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    /// Skip: to the Play tab.
    let finish: () -> Void
    /// The button on the licence: into a first game with the region and level just chosen.
    let start: () -> Void

    enum Step: Int, CaseIterable { case welcome, level, tryIt, flags, licence }
    @State private var step = Step.welcome

    var body: some View {
        VStack(spacing: 0) {
            header
            Group {
                switch step {
                case .welcome: WelcomeStep { go(.level) }
                case .level: LevelStep { go(.tryIt) }
                case .tryIt: TryItStep { go(.flags) }
                case .flags: FlagStep { go(.licence) }
                case .licence: LicenceStep(start: start)
                }
            }
            .id(step)
            .transition(reduceMotion ? .opacity : .asymmetric(insertion: .move(edge: .trailing).combined(with: .opacity),
                                                              removal: .move(edge: .leading).combined(with: .opacity)))
        }
        .clipped()
        .sheetCard()
        .onAppear {
            #if DEBUG
            // `-wsIntroStep 4` opens the intro on its last step.
            if let first = Step(rawValue: UserDefaults.standard.integer(forKey: "wsIntroStep")) { step = first }
            #endif
            stage(step)
        }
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
            if step != .licence {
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
        case .welcome, .level:
            globe.interactive = true
            globe.onPick = nil
            globe.idleSpin = true
            globe.zoomOut()
        case .tryIt:
            globe.idleSpin = false
            globe.overview(region: "Americas")
        case .flags:
            globe.onPick = nil
            globe.idleSpin = false
            globe.overview(region: "Europe")
        case .licence:
            globe.onPick = nil
            globe.idleSpin = model.region == "World"
            globe.overview(region: model.region)
        }
    }
}

// MARK: - Step 1: hello

private struct WelcomeStep: View {
    let next: () -> Void
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @State private var count = 0
    @State private var shown = false

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            Text("Hello, surveyor").fieldLabelStyle()
            HStack(alignment: .firstTextBaseline, spacing: 10) {
                Text(count, format: .number)
                    .font(.measure(.largeTitle, weight: .bold))
                    .foregroundStyle(Theme.overprint)
                    .contentTransition(.numericText(value: Double(count)))
                    .monospacedDigit()
                Text("countries on one globe.")
                    .font(.place(.title3))
                    .foregroundStyle(Theme.ink)
                    .fixedSize(horizontal: false, vertical: true)
            }
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(Text("195 countries on one globe."))
            Text("How many could you point to without a map? Time to find out.")
                .font(.note(.subheadline))
                .foregroundStyle(Theme.waterInk)
                .fixedSize(horizontal: false, vertical: true)
                .opacity(shown ? 1 : 0)
                .animation(.easeOut(duration: 0.5).delay(0.6), value: shown)
            LazyVGrid(columns: [GridItem(.flexible(), spacing: 8), GridItem(.flexible(), spacing: 8)], spacing: 8) {
                pill("scope", String(localized: "Find"))
                pill("flag", String(localized: "Flags"))
                pill("building.columns", String(localized: "Capitals"))
                pill("calendar", String(localized: "Daily"))
            }
            .opacity(shown ? 1 : 0)
            .offset(y: shown || reduceMotion ? 0 : 10)
            .animation(.spring(duration: 0.5, bounce: 0.3).delay(0.9), value: shown)
            Button(action: next) {
                Label("Let's find out", systemImage: "arrow.right")
                    .labelStyle(TrailingIconLabelStyle())
                    .frame(maxWidth: .infinity)
            }
            .buttonStyle(InkButtonStyle(color: Theme.overprint))
            .padding(.top, 2)
        }
        .padding(16)
        .task {
            shown = true
            if reduceMotion { count = 195; return }
            // Count up fast, then ease into 195.
            var n = 0
            while n < 195, !Task.isCancelled {
                let step = n < 150 ? 9 : (n < 185 ? 3 : 1)
                n = min(195, n + step)
                withAnimation(.snappy(duration: 0.12)) { count = n }
                try? await Task.sleep(for: .milliseconds(n < 185 ? 28 : 70))
            }
        }
    }

    private func pill(_ symbol: String, _ text: String) -> some View {
        Label(text, systemImage: symbol)
            .font(.system(.caption, weight: .bold).width(.condensed))
            .textCase(.uppercase)
            .lineLimit(1)
            .minimumScaleFactor(0.7)
            .foregroundStyle(Theme.ink2)
            .padding(.horizontal, 8)
            .frame(maxWidth: .infinity, minHeight: 30)
            .overlay { Rectangle().strokeBorder(Theme.hair, lineWidth: 1) }
    }
}

// MARK: - Step 2: pick your level (sets the difficulty)

private struct LevelStep: View {
    @Environment(AppModel.self) private var model
    let next: () -> Void
    @State private var picked: Difficulty?

    var body: some View {
        VStack(alignment: .leading, spacing: 10) {
            Text("Be honest").fieldLabelStyle()
            Text("How well do you know the map?")
                .font(.place(.title3))
                .foregroundStyle(Theme.ink)
                .fixedSize(horizontal: false, vertical: true)
            option(.easy, "figure.walk", String(localized: "I get lost on the way to the shop"), String(localized: "Start with the well-known countries"))
            option(.normal, "map", String(localized: "I know my neighbours"), String(localized: "A good mix, with some surprises"))
            option(.hard, "safari", String(localized: "Quiz me on Kyrgyzstan"), String(localized: "All 195, microstates included"))
            Text("You can change this any time on the Play tab.")
                .font(.footnote)
                .foregroundStyle(Theme.ink3)
        }
        .padding(16)
        .sensoryFeedback(.selection, trigger: picked) { _, _ in model.feedback.hapticsOn }
    }

    private func option(_ level: Difficulty, _ symbol: String, _ title: String, _ note: String) -> some View {
        let selected = picked == level
        return Button {
            guard picked == nil else { return }
            picked = level
            model.setDifficulty(level)
            Task {
                try? await Task.sleep(for: .milliseconds(450))
                next()
            }
        } label: {
            HStack(spacing: 12) {
                Image(systemName: symbol)
                    .font(.body.weight(.semibold))
                    .foregroundStyle(selected ? Theme.card : Theme.overprint)
                    .frame(width: 38, height: 38)
                    .background(selected ? Theme.overprint : Theme.overprintSoft)
                VStack(alignment: .leading, spacing: 2) {
                    Text(title)
                        .font(.system(.subheadline, weight: .bold))
                        .foregroundStyle(Theme.ink)
                        .multilineTextAlignment(.leading)
                        .fixedSize(horizontal: false, vertical: true)
                    Text(note)
                        .font(.note(.footnote))
                        .foregroundStyle(Theme.waterInk)
                }
                Spacer(minLength: 4)
                Image(systemName: selected ? "checkmark" : "chevron.right")
                    .font(.footnote.weight(.bold))
                    .foregroundStyle(selected ? Theme.overprint : Theme.ink3)
            }
            .padding(10)
            .frame(maxWidth: .infinity, alignment: .leading)
            .background(Theme.card)
            .overlay { Rectangle().strokeBorder(selected ? Theme.overprint : Theme.ink, lineWidth: selected ? 2 : 1) }
            .scaleEffect(selected ? 1.02 : 1)
            .animation(.spring(duration: 0.3, bounce: 0.4), value: selected)
            .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .accessibilityAddTraits(selected ? [.isButton, .isSelected] : .isButton)
    }
}

// MARK: - Step 3: one real find

/// One real round of Find it: the globe takes the tap, a near miss names what you hit, and a
/// second miss shows the answer.
private struct TryItStep: View {
    @Environment(AppModel.self) private var model
    @Environment(\.accessibilityVoiceOverEnabled) private var voiceOver
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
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
                .transition(.rise(reduceMotion: reduceMotion))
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
            let hit = pick.opened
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

// MARK: - Step 4: the flag trick

/// Chad and Romania: two flags that are nearly the same. A fun first fact, right or wrong.
private struct FlagStep: View {
    @Environment(AppModel.self) private var model
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    let next: () -> Void
    @State private var answer: String?

    private var romania: Country? { model.data.country("ROU") }
    private var chad: Country? { model.data.country("TCD") }

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            Text("Quick one").fieldLabelStyle()
            Text(answer == nil ? "Which one is Romania?" : (answer == "ROU" ? "Sharp eyes." : "Easy to mix up."))
                .font(.place(.title3))
                .foregroundStyle(Theme.ink)
                .fixedSize(horizontal: false, vertical: true)
                .contentTransition(.opacity)
            HStack(spacing: 10) {
                // Chad on the left so a guess is a real guess.
                if let chad { flag(chad) }
                if let romania { flag(romania) }
            }
            if answer != nil {
                Text("Romania and Chad have almost the same flag. Only the shades differ, most of all the blue, which is darker in Chad. The games are full of pairs like this.")
                    .font(.note(.subheadline))
                    .foregroundStyle(Theme.waterInk)
                    .fixedSize(horizontal: false, vertical: true)
                    .transition(.rise(reduceMotion: reduceMotion))
                Button(action: next) {
                    Label("Next", systemImage: "arrow.right")
                        .labelStyle(TrailingIconLabelStyle())
                        .frame(maxWidth: .infinity)
                }
                .buttonStyle(InkButtonStyle(color: Theme.overprint))
                .transition(.rise(reduceMotion: reduceMotion))
            }
        }
        .padding(16)
        .animation(.snappy, value: answer)
    }

    private func flag(_ country: Country) -> some View {
        let isRomania = country.iso3 == "ROU"
        let revealed = answer != nil
        return Button {
            guard answer == nil else { return }
            answer = country.iso3
            model.feedback.play(isRomania ? .stamp : .miss)
            if let romania, let chad {
                model.globe.highlight(romania, style: .correct, label: true)
                model.globe.highlight(chad, style: isRomania ? .focus : .wrong, label: true)
                model.globe.fly(toFit: [romania, chad])
            }
        } label: {
            VStack(spacing: 6) {
                FlagView(country: country, height: 78)
                    .overlay { Rectangle().strokeBorder(Theme.hair, lineWidth: 1) }
                Text(revealed ? country.name : " ")
                    .font(.system(.footnote, weight: .bold))
                    .foregroundStyle(isRomania ? Theme.surveyed : Theme.ink2)
            }
            .padding(8)
            .frame(maxWidth: .infinity)
            .background(Theme.card)
            .overlay {
                Rectangle().strokeBorder(revealed ? (isRomania ? Theme.surveyed : Theme.hair) : Theme.ink,
                                         lineWidth: revealed && isRomania ? 2 : 1)
            }
            .overlay(alignment: .topTrailing) {
                if revealed && answer == country.iso3 {
                    Image(systemName: isRomania ? "checkmark.circle.fill" : "xmark.circle.fill")
                        .font(.title3)
                        .foregroundStyle(isRomania ? Theme.surveyed : Theme.overprint)
                        .padding(4)
                        .transition(reduceMotion ? .opacity : .scale.combined(with: .opacity))
                }
            }
            .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .accessibilityLabel(revealed ? Text(country.name) : Text("Flag \(country.iso3 == "TCD" ? 1 : 2)"))
    }
}

// MARK: - Step 5: the licence

private struct LicenceStep: View {
    @Environment(AppModel.self) private var model
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    let start: () -> Void
    @State private var stamped = false

    private let columns = [GridItem(.flexible(), spacing: 6), GridItem(.flexible(), spacing: 6), GridItem(.flexible(), spacing: 6)]

    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            licence
            Text("Where do you want to start?")
                .font(.system(.subheadline, weight: .bold))
                .foregroundStyle(Theme.ink)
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
            Button(action: start) {
                Label("Start surveying", systemImage: "arrow.right")
                    .labelStyle(TrailingIconLabelStyle())
                    .frame(maxWidth: .infinity)
            }
            .buttonStyle(InkButtonStyle(color: Theme.overprint))
        }
        .padding(16)
        .overlay { if !reduceMotion { Confetti().allowsHitTesting(false) } }
        .sensoryFeedback(.selection, trigger: model.region) { _, _ in model.feedback.hapticsOn }
        .task {
            try? await Task.sleep(for: .milliseconds(350))
            withAnimation(.spring(duration: 0.35, bounce: 0.5)) { stamped = true }
            model.feedback.play(.medal)
        }
    }

    private var licence: some View {
        VStack(alignment: .leading, spacing: 6) {
            HStack {
                Text("Surveyor's licence").fieldLabelStyle()
                Spacer()
                Text(Date.now, format: .dateTime.day().month(.abbreviated).year())
                    .font(.measure(.caption))
                    .foregroundStyle(Theme.ink3)
            }
            HStack(alignment: .center, spacing: 12) {
                GlobeMark().frame(width: 40, height: 40)
                VStack(alignment: .leading, spacing: 2) {
                    Text(Rank.apprentice.name)
                        .font(.place(.title3))
                        .foregroundStyle(Theme.ink)
                        .lineLimit(1)
                        .minimumScaleFactor(0.7)
                    Text("Level: \(model.difficulty.label) · 0 of 195 surveyed")
                        .font(.note(.footnote))
                        .foregroundStyle(Theme.waterInk)
                        .fixedSize(horizontal: false, vertical: true)
                }
                Spacer(minLength: 4)
                Stamp(text: String(localized: "Licensed"), color: Theme.surveyed, angle: -8)
                    .fixedSize()
                    .scaleEffect(stamped ? 1 : 2.2)
                    .opacity(stamped ? 1 : 0)
            }
        }
        .padding(12)
        .background(Theme.paper)
        .overlay { Rectangle().strokeBorder(Theme.ink, lineWidth: 1.2) }
        .overlay { Rectangle().strokeBorder(Theme.overprint, lineWidth: 0.8).padding(3) }
        .accessibilityElement(children: .combine)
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

/// A short burst of paper confetti in the map's inks, drawn once and gone in about two seconds.
private struct Confetti: View {
    private struct Piece {
        let x: Double, drift: Double, delay: Double, speed: Double, spin: Double, size: Double, color: Color
    }
    @State private var start = Date.now
    private let pieces: [Piece] = (0..<70).map { _ in
        Piece(x: .random(in: 0...1), drift: .random(in: -0.15...0.15), delay: .random(in: 0...0.35),
              speed: .random(in: 0.55...1.0), spin: .random(in: -9...9), size: .random(in: 5...9),
              color: [Theme.overprint, Theme.surveyed, Theme.waterInk, Theme.amber, Theme.water].randomElement()!)
    }

    var body: some View {
        TimelineView(.animation) { timeline in
            let t = timeline.date.timeIntervalSince(start)
            Canvas { context, size in
                guard t < 2.6 else { return }
                for p in pieces {
                    let life = t - p.delay
                    guard life > 0 else { continue }
                    let y = -20 + life * p.speed * size.height * 0.9 + 60 * life * life
                    let x = (p.x + p.drift * life) * size.width
                    let fade = max(0, 1 - max(0, life - 1.6) / 0.8)
                    var c = context
                    c.opacity = fade
                    c.translateBy(x: x, y: y)
                    c.rotate(by: .radians(p.spin * life))
                    c.fill(Path(CGRect(x: -p.size / 2, y: -p.size / 4, width: p.size, height: p.size / 2)), with: .color(p.color))
                }
            }
        }
        .accessibilityHidden(true)
    }
}
