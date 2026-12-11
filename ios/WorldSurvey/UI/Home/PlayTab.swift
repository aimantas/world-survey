import SwiftUI

/// The first thing the app shows, kept to one decision: a big card with the best thing to play
/// right now, then every game as one row. Region and level sit in one menu; the survey totals
/// live on the Progress tab and in the masthead.
struct PlayTab: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        let streak = model.progress.streak
        TabPanel(title: String(localized: "Play"),
                 detail: streak.current > 0 ? String(localized: "\(streak.current)-day streak") : "") {
            VStack(alignment: .leading, spacing: 14) {
                HeroCard()
                if model.dueCount > 0 {
                    ReviewStrip(count: model.dueCount)
                }
                HStack(alignment: .firstTextBaseline) {
                    Text("Games").fieldLabelStyle()
                    Spacer()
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
                .background(Theme.card)
                .overlay { Rectangle().strokeBorder(Theme.ink, lineWidth: 1.2) }
            }
            .padding(14)
        }
    }
}

/// Today's expedition while it is unplayed; once it is done, its score and a quick Find it.
private struct HeroCard: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        let date = Daily.today()
        let number = Daily.number(for: date)
        if let entry = model.todaysDaily {
            VStack(alignment: .leading, spacing: 10) {
                HStack(alignment: .center, spacing: 12) {
                    VStack(alignment: .leading, spacing: 4) {
                        Text("Expedition \(number) done")
                            .fieldLabelStyle()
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
            .padding(14)
            .background(Theme.overprintSoft)
            .overlay { Rectangle().strokeBorder(Theme.overprint, lineWidth: 1.4) }
        } else {
            VStack(alignment: .leading, spacing: 7) {
                Label("Daily expedition · No. \(number)", systemImage: "calendar")
                    .fieldLabelStyle()
                Text("Five countries. Same for everyone today.")
                    .font(.place(.headline))
                    .foregroundStyle(Theme.ink)
                    .fixedSize(horizontal: false, vertical: true)
                Button {
                    model.startDaily()
                } label: {
                    Label("Play today's expedition", systemImage: "play.fill")
                        .frame(maxWidth: .infinity)
                }
                .buttonStyle(InkButtonStyle(color: Theme.overprint))
                .padding(.top, 2)
            }
            .padding(12)
            .background(Theme.overprintSoft)
            .overlay { Rectangle().strokeBorder(Theme.overprint, lineWidth: 1.4) }
        }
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
                    .font(.footnote.weight(.bold))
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
            .background(Theme.card)
            .overlay { Rectangle().strokeBorder(Theme.ink, lineWidth: 1) }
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
            HStack(spacing: 12) {
                Image(systemName: group.symbol)
                    .font(.body.weight(.semibold))
                    .foregroundStyle(Theme.overprint)
                    .frame(width: 38, height: 38)
                    .background(Theme.overprintSoft)
                VStack(alignment: .leading, spacing: 2) {
                    Text(group.name)
                        .font(.system(.subheadline, weight: .bold).width(.expanded))
                        .foregroundStyle(Theme.ink)
                        .lineLimit(1)
                        .minimumScaleFactor(0.7)
                    Text(group.tileBlurb)
                        .font(.note(.footnote))
                        .foregroundStyle(Theme.waterInk)
                        .lineLimit(2)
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
                Image(systemName: group.choices > 1 ? "ellipsis" : "chevron.right")
                    .font(.footnote.weight(.bold))
                    .foregroundStyle(Theme.ink3)
                    .frame(width: 14)
            }
            .padding(.horizontal, 12)
            .padding(.vertical, 9)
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
