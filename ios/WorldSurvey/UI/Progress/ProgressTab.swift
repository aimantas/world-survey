import SwiftUI

/// Your survey so far: the world by region, the week, your records, the numbers and the medals.
struct ProgressTab: View {
    @Environment(AppModel.self) private var model

    private struct Record: Identifiable {
        let id: String
        let name: String
        let value: String
        let order: Int
    }

    private func streakNote(_ streak: DayStreak) -> String {
        if streak.playedToday { return String(localized: "\(streak.current)-day streak") }
        if streak.current > 0 { return String(localized: "\(streak.current)-day streak. Play today to keep it going.") }
        return String(localized: "Play a game today to start a streak.")
    }

    var body: some View {
        let state = model.progress.state
        let sovereign = model.data.sovereign
        let streak = model.progress.streak
        TabPanel(title: String(localized: "Your survey"), detail: String(localized: "\(state.medals.count) / \(Medal.all.count) medals")) {
            VStack(alignment: .leading, spacing: 20) {
                section(String(localized: "World surveyed")) {
                    VStack(spacing: 0) {
                        regionRow("World", done: state.surveyed(in: sovereign), total: sovereign.count)
                        ForEach(WorldData.courseRegions, id: \.self) { region in
                            let members = sovereign.filter { $0.region == region }
                            regionRow(region, done: state.surveyed(in: members), total: members.count)
                        }
                    }
                    // The rows bring their own space for the finger.
                    .padding(.vertical, -5)
                }
                section(String(localized: "This week")) {
                    VStack(alignment: .leading, spacing: 4) {
                        WeekStrip(streak: streak)
                            .padding(.horizontal, -16)
                        Text(streakNote(streak))
                            .font(.note(.footnote))
                            .foregroundStyle(Theme.waterInk)
                    }
                }
                section(String(localized: "Records")) {
                    let records = self.records(state)
                    if records.isEmpty {
                        Text("No records yet. Finish a game to set one.")
                            .font(.note(.subheadline))
                            .foregroundStyle(Theme.waterInk)
                    } else {
                        VStack(spacing: 0) {
                            ForEach(records) { record in
                                HStack {
                                    Text(record.name)
                                        .font(.subheadline)
                                        .foregroundStyle(Theme.ink)
                                        .lineLimit(1)
                                        .minimumScaleFactor(0.8)
                                    Spacer(minLength: 8)
                                    Text(record.value)
                                        .font(.measure(.subheadline))
                                        .foregroundStyle(Theme.surveyed)
                                }
                                .padding(.vertical, 7)
                                .overlay(alignment: .bottom) { Rectangle().fill(Theme.hair).frame(height: 1) }
                                .accessibilityElement(children: .combine)
                            }
                        }
                    }
                }
                section(String(localized: "Field notes")) {
                    LazyVGrid(columns: [GridItem(.flexible(), alignment: .topLeading), GridItem(.flexible(), alignment: .topLeading)], alignment: .leading, spacing: 10) {
                        figure(String(localized: "Games"), state.stats.games.formatted())
                        figure(String(localized: "Answers"), state.stats.answers.formatted())
                        figure(String(localized: "Correct"), state.stats.answers > 0 ? (Double(state.stats.correct) / Double(state.stats.answers)).formatted(.percent.precision(.fractionLength(0))) : "—")
                        figure(String(localized: "Fastest"), state.stats.fastestMs.map { String(localized: "\(Figures.decimal($0 / 1000)) s") } ?? "—")
                        figure(String(localized: "Best run"), state.bestStreak.formatted())
                        figure(String(localized: "Visited in atlas"), state.visited.count.formatted())
                    }
                }
                GameCenterRow()
                RateRow()
                section(String(localized: "Medals · \(state.medals.count) / \(Medal.all.count)")) {
                    VStack(alignment: .leading, spacing: 12) {
                        // Earned first, then the rest in their usual order.
                        ForEach(Medal.all.sorted { (state.medals[$0.id] != nil ? 0 : 1) < (state.medals[$1.id] != nil ? 0 : 1) }) { medal in
                            MedalRow(medal: medal, earned: state.medals[medal.id])
                        }
                    }
                }
            }
            .padding(16)
        }
    }

    private func section<Content: View>(_ title: String, @ViewBuilder content: () -> Content) -> some View {
        VStack(alignment: .leading, spacing: 10) {
            Text(title)
                .font(.system(.footnote, weight: .bold).width(.condensed))
                .textCase(.uppercase)
                .tracking(1.4)
                .foregroundStyle(Theme.ink)
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(.bottom, 6)
                .overlay(alignment: .bottom) { Rectangle().fill(Theme.ink.opacity(0.5)).frame(height: 1) }
                .accessibilityAddTraits(.isHeader)
            content()
        }
    }

    /// A region's share of the survey. A tap lists the countries still missing there.
    private func regionRow(_ region: String, done: Int, total: Int) -> some View {
        let name = WorldData.regionName(region)
        return Button {
            model.showMissing(in: region)
        } label: {
            VStack(alignment: .leading, spacing: 5) {
                HStack(spacing: 8) {
                    Text(name)
                        .font(.system(.subheadline, weight: .bold).width(.expanded))
                        .foregroundStyle(Theme.ink)
                        .layoutPriority(1)
                    Spacer(minLength: 0)
                    Text("\(done) / \(total)")
                        .font(.measure(.subheadline))
                        .foregroundStyle(done == total ? Theme.surveyed : Theme.ink)
                    Image(systemName: "chevron.right")
                        .font(.caption.weight(.bold))
                        .foregroundStyle(Theme.ink3)
                }
                // One line per region at every text size, so more of them fit on the screen.
                .lineLimit(1)
                .minimumScaleFactor(0.6)
                ProgressRule(value: Double(done) / Double(max(1, total)))
                    .frame(height: 6)
            }
            .padding(.vertical, 5)
            .frame(minHeight: 44)
            .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .accessibilityElement(children: .ignore)
        .accessibilityLabel("\(name): \(done) of \(total) surveyed")
        .accessibilityHint(done < total ? Text("Shows the countries still to survey") : Text(""))
        .accessibilityAddTraits(.isButton)
    }

    private func figure(_ label: String, _ value: String) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(label).fieldLabelStyle()
            Text(value)
                .font(.measure(.title3, weight: .bold))
                .foregroundStyle(Theme.ink)
        }
        .accessibilityElement(children: .combine)
    }

    /// Saved records, named the way the Play tab names them: "Find it · Europe · Easy".
    private func records(_ state: ProgressState) -> [Record] {
        let modeOrder = GameMode.allCases
        return state.records.compactMap { key, value -> Record? in
            let parts = key.split(separator: ":").map(String.init)
            switch parts.first {
            case "daily":
                return Record(id: key, name: GameMode.daily.name, value: value.formatted(), order: 0)
            case "streak":
                return Record(id: key, name: GameMode.streak.name, value: value.formatted(), order: 20)
            case "lookalikes":
                return Record(id: key, name: GameMode.lookalikes.name, value: value.formatted(), order: 10)
            case "higherlower":
                let preset = parts.count > 1 ? HigherLowerPreset(rawValue: parts[1])?.name ?? parts[1] : HigherLowerPreset.mixed.name
                return Record(id: key, name: "\(GameMode.higherLower.name) · \(preset)", value: String(localized: "\(value) in a row"), order: 30)
            default:
                guard let raw = parts.first, let mode = GameMode(rawValue: raw) else { return nil }
                let level = parts.count > 2 ? Difficulty(rawValue: parts[2])?.label ?? parts[2] : ""
                let region = parts.count > 1 ? WorldData.regionName(parts[1]) : ""
                let order = (modeOrder.firstIndex(of: mode) ?? 0) + 1
                let display = mode == .survival ? String(localized: "\(value) correct") : value.formatted()
                return Record(id: key, name: [mode.name, region, level].filter { !$0.isEmpty }.joined(separator: " · "), value: display, order: order)
            }
        }
        .sorted { a, b in a.order != b.order ? a.order < b.order : a.name.localizedStandardCompare(b.name) == .orderedAscending }
    }
}

/// Leaderboards and achievements in Game Center. Optional: without it everything stays on the device.
private struct GameCenterRow: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        let signedIn = model.gameCenter.isAuthenticated
        Button {
            model.gameCenter.showDashboard()
        } label: {
            HStack(spacing: 12) {
                Image(systemName: "trophy.fill")
                    .font(.body.weight(.semibold))
                    .foregroundStyle(Theme.overprint)
                    .frame(width: 38, height: 38)
                    .background(Theme.overprintSoft)
                VStack(alignment: .leading, spacing: 2) {
                    Text("Game Center")
                        .font(.system(.subheadline, weight: .bold).width(.expanded))
                        .foregroundStyle(Theme.ink)
                    Text(signedIn ? "Leaderboards and achievements" : "Sign in under Settings › Game Center to compare scores. Your progress stays on this iPhone either way.")
                        .font(.note(.footnote))
                        .foregroundStyle(Theme.waterInk)
                        .multilineTextAlignment(.leading)
                        .fixedSize(horizontal: false, vertical: true)
                }
                Spacer(minLength: 4)
                if signedIn {
                    Image(systemName: "chevron.right")
                        .font(.footnote.weight(.bold))
                        .foregroundStyle(Theme.ink3)
                }
            }
            .padding(12)
        }
        .buttonStyle(TileButtonStyle())
        .disabled(!signedIn)
        .accessibilityHint(signedIn ? Text("Opens the leaderboards") : Text(""))
    }
}

/// A standing button to the App Store's review form, so a rating is always one tap away.
private struct RateRow: View {
    @Environment(\.openURL) private var openURL

    var body: some View {
        Button {
            openURL(ReviewPrompt.writeReviewURL) { opened in
                if opened { ReviewPrompt.openedReviewForm() }
            }
        } label: {
            HStack(spacing: 12) {
                Image(systemName: "star.fill")
                    .font(.body.weight(.semibold))
                    .foregroundStyle(Theme.overprint)
                    .frame(width: 38, height: 38)
                    .background(Theme.overprintSoft)
                VStack(alignment: .leading, spacing: 2) {
                    Text("Rate World Survey")
                        .font(.system(.subheadline, weight: .bold).width(.expanded))
                        .foregroundStyle(Theme.ink)
                    Text("A review on the App Store helps other people find the game.")
                        .font(.note(.footnote))
                        .foregroundStyle(Theme.waterInk)
                        .multilineTextAlignment(.leading)
                        .fixedSize(horizontal: false, vertical: true)
                }
                Spacer(minLength: 4)
                Image(systemName: "arrow.up.right")
                    .font(.footnote.weight(.bold))
                    .foregroundStyle(Theme.ink3)
            }
            .padding(12)
        }
        .buttonStyle(TileButtonStyle())
        .accessibilityHint(Text("Opens the App Store"))
    }
}
