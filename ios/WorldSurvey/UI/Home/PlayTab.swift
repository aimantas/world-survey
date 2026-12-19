import SwiftUI

/// The first thing the app shows, kept to one decision: a big card with the best thing to play
/// right now, then every game as one row. Region and level sit in one menu; the survey totals
/// live on the Progress tab and in the masthead.
struct PlayTab: View {
    @Environment(StoreUpdate.self) private var update
    @Environment(AppModel.self) private var model
    @Environment(\.dynamicTypeSize) private var typeSize

    var body: some View {
        TabPanel {
            VStack(alignment: .leading, spacing: 4) {
                if let version = update.availableVersion {
                    HStack(spacing: 0) {
                        Link(destination: update.storeURL) {
                            Label("Update to \(version)", systemImage: "arrow.down.circle.fill")
                                .font(.subheadline.bold())
                                .frame(maxWidth: .infinity, minHeight: 44, alignment: .leading)
                                .contentShape(Rectangle())
                        }
                        Button("Close", systemImage: "xmark", action: update.dismiss)
                            .labelStyle(.iconOnly)
                            .frame(width: 44, height: 44)
                            .contentShape(Rectangle())
                    }
                    .buttonStyle(.plain)
                    .padding(.leading, 12)
                    .foregroundStyle(Theme.ink)
                    .background(Theme.overprintSoft)
                    .padding(.bottom, 4)
                }
                HeroCard().padding(.bottom, 6)
                if model.dueCount > 0 {
                    ReviewStrip(count: model.dueCount)
                }
                let layout = typeSize.isAccessibilitySize
                    ? AnyLayout(VStackLayout(alignment: .leading, spacing: 6))
                    : AnyLayout(HStackLayout(spacing: 8))
                layout {
                    Text("Games")
                        .font(.place(.headline))
                        .foregroundStyle(Theme.ink)
                        .accessibilityAddTraits(.isHeader)
                    if !typeSize.isAccessibilitySize { Spacer(minLength: 0) }
                    ScopeMenu()
                }
                VStack(spacing: 0) {
                    ForEach(ModeGroup.allCases) { group in
                        GameRow(group: group, best: model.best(for: group)) {
                            model.open(group)
                        }
                        if group != ModeGroup.allCases.last {
                            Rectangle().fill(Theme.hair).frame(height: 1)
                        }
                    }
                }
                .overlay(alignment: .top) { Rectangle().fill(Theme.ink).frame(height: 1) }
            }
            .padding(16)
        }
    }
}

/// Today's expedition while it is unplayed; once it is done, its score and a quick Find it.
private struct HeroCard: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        let date = Daily.today()
        let number = Daily.number(for: date)
        let streak = model.progress.streak.current
        if let entry = model.todaysDaily {
            VStack(alignment: .leading, spacing: 10) {
                HStack(alignment: .center, spacing: 12) {
                    VStack(alignment: .leading, spacing: 4) {
                        Text("Expedition \(number) done")
                            .fieldLabelStyle()
                        if streak > 0 { streakLabel(streak) }
                        Text(entry.score.formatted())
                            .font(.measure(.title2, weight: .bold))
                            .foregroundStyle(Theme.ink)
                        HStack(spacing: 3) {
                            ForEach(Array(entry.grades.enumerated()), id: \.offset) { _, grade in
                                Rectangle().fill(Theme.grade(grade)).frame(width: 13, height: 13)
                            }
                        }
                        .accessibilityHidden(true)
                    }
                    Spacer(minLength: 0)
                    ShareLink(item: Daily.shareText(date: date, score: entry.score, grades: entry.grades)) {
                        Label("Share", systemImage: "square.and.arrow.up")
                            .labelStyle(.iconOnly)
                            .font(.title3.weight(.semibold))
                            .frame(width: 48, height: 48)
                    }
                    .foregroundStyle(Theme.ink)
                    .overlay { Rectangle().strokeBorder(Theme.ink, lineWidth: 1.2) }
                    .accessibilityLabel("Share today's result")
                }
                Text("A new expedition comes at midnight UTC. Until then:")
                    .font(.note(.footnote))
                    .foregroundStyle(Theme.waterInk)
                    .fixedSize(horizontal: false, vertical: true)
                Button {
                    model.startMode(.find)
                } label: {
                    Label("Quick game · Find it", systemImage: "scope")
                        .frame(maxWidth: .infinity)
                }
                .buttonStyle(InkButtonStyle(color: Theme.overprint))
            }
            .padding(.top, 4)
        } else {
            VStack(alignment: .leading, spacing: 12) {
                HStack(spacing: 8) {
                    VStack(alignment: .leading, spacing: 6) {
                        Text("Daily expedition · No. \(number)")
                            .font(.fieldLabel)
                            .tracking(1.2)
                            .textCase(.uppercase)
                            .foregroundStyle(Theme.overprint)
                            .accessibilityAddTraits(.isHeader)
                        Text("Five countries. Same for everyone today.")
                            .font(.place(.headline))
                            .foregroundStyle(Theme.ink)
                        if streak > 0 { streakLabel(streak) }
                    }
                    .fixedSize(horizontal: false, vertical: true)
                    Spacer(minLength: 0)
                    if typeSize <= .xLarge {
                        ExpeditionRoute().frame(width: 86, height: 74)
                    }
                }
                Button {
                    model.startDaily()
                } label: {
                    Label("Play today's expedition", systemImage: "play.fill")
                        .frame(maxWidth: .infinity)
                }
                .buttonStyle(InkButtonStyle(color: Theme.overprint))
            }
        }
    }

    @Environment(\.dynamicTypeSize) private var typeSize

    private func streakLabel(_ count: Int) -> some View {
        Label("\(count)-day streak", systemImage: "flame.fill")
            .font(.footnote.weight(.semibold))
            .foregroundStyle(Theme.surveyed)
    }
}

/// A tiny field sketch of the five stops, using the same flag ink as the globe mark.
private struct ExpeditionRoute: View {
    var body: some View {
        Canvas { context, size in
            context.scaleBy(x: size.width / 86, y: size.height / 74)
            for i in 0..<8 {
                let r = CGFloat(i) * 5 + 6
                var contour = Path()
                for j in 0...64 {
                    let t = CGFloat(j) * .pi / 32
                    let radius = r * (1 + 0.13 * cos(3 * t + r * 0.04) + 0.08 * sin(5 * t))
                    let point = CGPoint(x: 49 + radius * cos(t), y: 36 + radius * sin(t) * 0.78)
                    if j == 0 { contour.move(to: point) } else { contour.addLine(to: point) }
                }
                context.stroke(contour, with: .color(Theme.waterInk.opacity(0.26)), lineWidth: 0.8)
            }
            let stops = [CGPoint(x: 9, y: 58), CGPoint(x: 37, y: 58), CGPoint(x: 49, y: 43),
                         CGPoint(x: 28, y: 27), CGPoint(x: 61, y: 23)]
            var route = Path()
            route.move(to: stops[0])
            route.addQuadCurve(to: stops[1], control: CGPoint(x: 19, y: 46))
            route.addCurve(to: stops[2], control1: CGPoint(x: 51, y: 67), control2: CGPoint(x: 64, y: 52))
            route.addCurve(to: stops[3], control1: CGPoint(x: 43, y: 39), control2: CGPoint(x: 27, y: 41))
            route.addQuadCurve(to: stops[4], control: CGPoint(x: 32, y: 9))
            context.stroke(route, with: .color(Theme.overprint),
                           style: StrokeStyle(lineWidth: 1.7, lineCap: .round, dash: [3, 3]))
            for stop in stops {
                let dot = Path(ellipseIn: CGRect(x: stop.x - 3, y: stop.y - 3, width: 6, height: 6))
                context.fill(dot, with: .color(Theme.card))
                context.stroke(dot, with: .color(Theme.overprint), lineWidth: 1.7)
            }
            var flag = Path()
            flag.addLines([CGPoint(x: 61, y: 20), CGPoint(x: 61, y: 3)])
            context.stroke(flag, with: .color(Theme.ink), lineWidth: 1.8)
            flag = Path()
            flag.addLines([CGPoint(x: 62, y: 3), CGPoint(x: 78, y: 8), CGPoint(x: 62, y: 14)])
            context.fill(flag, with: .color(Theme.overprint))
        }
        .clipped()
        .accessibilityHidden(true)
    }
}

/// One slim line when misses are due again.
private struct ReviewStrip: View {
    @Environment(AppModel.self) private var model
    let count: Int

    var body: some View {
        Button {
            model.startReview()
        } label: {
            HStack(spacing: 10) {
                Image(systemName: "arrow.counterclockwise")
                    .font(.body.weight(.semibold))
                    .foregroundStyle(Theme.overprint)
                Text("^[\(count) country](inflect: true) to review")
                    .font(.system(.subheadline, weight: .semibold))
                    .foregroundStyle(Theme.ink)
                Spacer(minLength: 4)
                Image(systemName: "chevron.right")
                    .font(.caption.weight(.bold))
                    .foregroundStyle(Theme.ink3)
            }
            .padding(.horizontal, 14)
            .frame(minHeight: 48)
        }
        .buttonStyle(TileButtonStyle())
        .accessibilityHint("Starts a review of the countries you missed")
    }
}

/// Region and level in one control. Choosing a region turns the globe to it.
private struct ScopeMenu: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        Menu {
            Picker("Region", selection: Binding(get: { model.region }, set: { model.setRegion($0) })) {
                ForEach(WorldData.regions, id: \.self) { region in
                    Text(LocalizedStringKey(region)).tag(region)
                }
            }
            Picker("Level", selection: Binding(get: { model.difficulty }, set: { model.setDifficulty($0) })) {
                ForEach(Difficulty.allCases) { level in
                    Text(level.label).tag(level)
                }
            }
        } label: {
            HStack(spacing: 5) {
                Text(LocalizedStringKey(model.region))
                Text("·").foregroundStyle(Theme.ink3)
                Text(model.difficulty.label)
                Image(systemName: "chevron.up.chevron.down")
                    .font(.caption2.weight(.bold))
            }
            .font(.system(.footnote, weight: .semibold))
            .foregroundStyle(Theme.ink)
            .padding(.horizontal, 10)
            .frame(minHeight: 34)
            .background(Theme.paperDeep)
            .frame(minHeight: 44)
            .contentShape(.rect)
        }
        .accessibilityLabel("Region and level")
        .accessibilityValue("\(WorldData.regionName(model.region)), \(model.difficulty.label)")
        .sensoryFeedback(.selection, trigger: model.region) { _, _ in model.feedback.hapticsOn }
        .sensoryFeedback(.selection, trigger: model.difficulty) { _, _ in model.feedback.hapticsOn }
    }
}

/// A game as one line: its mark, its name and what you do, and your best.
private struct GameRow: View {
    let group: ModeGroup
    let best: Int?
    let action: () -> Void

    var body: some View {
        Button(action: action) {
            HStack(spacing: 10) {
                Image(systemName: group.symbol)
                    .font(.body.weight(.semibold))
                    .foregroundStyle(Theme.overprint)
                    .frame(width: 28, height: 36)
                VStack(alignment: .leading, spacing: 2) {
                    Text(group.name)
                        .font(.system(.subheadline, weight: .bold).width(.expanded))
                        .foregroundStyle(Theme.ink)
                        .lineLimit(2)
                        .multilineTextAlignment(.leading)
                        .minimumScaleFactor(0.85)
                    Text(group.tileBlurb)
                        .font(.note(.footnote))
                        .foregroundStyle(Theme.waterInk)
                        .fixedSize(horizontal: false, vertical: true)
                        .multilineTextAlignment(.leading)
                }
                Spacer(minLength: 4)
                if let best {
                    Text(best.formatted())
                        .font(.measure(.footnote))
                        .foregroundStyle(Theme.surveyed)
                        .lineLimit(1)
                        .fixedSize()
                }
                Image(systemName: group.choices > 1 ? "chevron.right" : "play.fill")
                    .font(.caption.weight(.bold))
                    .foregroundStyle(Theme.ink3)
                    .frame(width: 14)
            }
            .padding(.vertical, 10)
            .contentShape(.rect)
        }
        .buttonStyle(RowButtonStyle())
        .accessibilityElement(children: .ignore)
        .accessibilityLabel(Text("\(group.name). \(group.tileBlurb)"))
        .accessibilityValue(group == .survival ? "" : best.map { String(localized: "Best \($0.formatted())") } ?? String(localized: "Not played yet"))
        .accessibilityHint(group.choices > 1 ? String(localized: "Shows \(group.choices) games") : String(localized: "Starts a game"))
        .accessibilityAddTraits(.isButton)
    }
}

private struct RowButtonStyle: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .background(configuration.isPressed ? Theme.paperDeep : Color.clear)
    }
}
