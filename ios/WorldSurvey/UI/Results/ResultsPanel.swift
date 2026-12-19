import StoreKit
import SwiftUI

/// The survey report: a rank stamp, the score, every round, and what to do next.
struct ResultsPanel: View {
    @Environment(AppModel.self) private var model
    @Environment(\.requestReview) private var requestReview
    @Environment(\.scenePhase) private var scenePhase
    let summary: GameSummary

    private var isSurvival: Bool { summary.config.mode == .survival }

    private var recordLabel: String {
        switch summary.config.mode {
        case .survival: String(localized: "Correct")
        case .higherLower: String(localized: "In a row")
        default: String(localized: "Score")
        }
    }

    var body: some View {
        VStack(spacing: 0) {
            PanelHeader(title: String(localized: "Survey report"), detail: summary.config.title) {
                model.goHome()
            }
            ScrollView {
                VStack(alignment: .leading, spacing: 14) {
                    if let completion = summary.completion {
                        completionBanner(completion)
                    }
                    VStack(alignment: .leading, spacing: 4) {
                        ViewThatFits(in: .horizontal) {
                            headline(rank())
                            headline(rank(stacked: true))
                            // One long word, such as the German "Oberlandvermesser", stays whole below the score.
                            VStack(alignment: .leading, spacing: 8) {
                                score
                                rank()
                            }
                        }
                        recordNote
                    }

                    // With very large text the figures fill the panel, so the next step comes before them.
                    if canPractise, typeSize.isAccessibilitySize { practiceButton }

                    LazyVGrid(columns: figureColumns, alignment: .leading, spacing: 10) {
                        if isSurvival {
                            figure(String(localized: "Score"), summary.score.formatted())
                        } else {
                            figure(String(localized: "Correct"), "\(summary.correctCount)/\(summary.results.count)")
                        }
                        figure(String(localized: "Best run"), "\(summary.bestStreak)")
                        figure(String(localized: "Avg time"), String(localized: "\(Figures.decimal(summary.averageSeconds)) s"))
                        if summary.newlySurveyed > 0 {
                            figure(String(localized: "Surveyed"), "+\(summary.newlySurveyed)")
                        }
                    }
                    .padding(.vertical, 8)
                    .fixedSize(horizontal: false, vertical: true)
                    .overlay(alignment: .top) { Rectangle().fill(Theme.hair).frame(height: 1) }
                    .overlay(alignment: .bottom) { Rectangle().fill(Theme.hair).frame(height: 1) }

                    if canPractise, !practiceIsInActions, !typeSize.isAccessibilitySize { practiceButton }

                    if summary.config.mode == .lesson {
                        Text(summary.lessonFirstTime ? String(localized: "Lesson complete. The next one is open in the field course.") : String(localized: "Lesson repeated. Your best result is kept."))
                            .font(.note(.subheadline))
                            .foregroundStyle(Theme.waterInk)
                    }

                    ForEach(summary.newMedals) { medal in
                        Label {
                            VStack(alignment: .leading, spacing: 1) {
                                Text("Medal earned").fieldLabelStyle()
                                Text(medal.name)
                                    .font(.system(.subheadline, weight: .bold).width(.expanded))
                                    .foregroundStyle(Theme.ink)
                                Text(medal.text)
                                    .font(.note(.footnote))
                                    .foregroundStyle(Theme.ink2)
                            }
                        } icon: {
                            Image(systemName: medal.symbol)
                                .font(.title3)
                                .foregroundStyle(Theme.surveyed)
                                .frame(width: medalWidth)
                        }
                        .padding(10)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .background(Theme.surveyedSoft)
                        .overlay { Rectangle().strokeBorder(Theme.surveyed, lineWidth: 1.2) }
                        .accessibilityElement(children: .combine)
                    }

                    LazyVStack(spacing: 0) {
                        ForEach(summary.results) { result in
                            ResultRow(result: result, units: model.progress.units)
                        }
                    }
                }
                .padding(16)
            }
            .scrollBounceBehavior(.basedOnSize)
            .scrollEndFade()

            actions
                .padding(.horizontal, 12)
                .padding(.vertical, 10)
                .overlay(alignment: .top) { Rectangle().fill(Theme.ink.opacity(0.5)).frame(height: 1) }
        }
        .containerRelativeFrame(.vertical) { height, _ in height * (typeSize.isAccessibilitySize ? 0.70 : 0.58) }
        .sheetCard()
        .task { await askForReviewIfGoodMoment() }
    }

    /// The system rating sheet after a record, a medal or a high rank. It waits until the report is on screen
    /// and any after-game ad has closed; iOS decides whether it actually appears.
    private func askForReviewIfGoodMoment() async {
        let games = model.progress.state.stats.games
        guard ReviewPrompt.shouldAsk(summary, gamesPlayed: games) else { return }
        try? await Task.sleep(for: .seconds(1.5))
        var waited = 0.0
        while model.ads.isShowingAd, waited < 120 {
            try? await Task.sleep(for: .milliseconds(500))
            waited += 0.5
        }
        try? await Task.sleep(for: .seconds(1))
        guard !Task.isCancelled, !model.ads.isShowingAd, model.sheet == nil,
              scenePhase == .active, model.screen == .results,
              ReviewPrompt.shouldAsk(summary, gamesPlayed: games) else { return }
        ReviewPrompt.asked()
        requestReview()
    }

    private func completionBanner(_ completion: SurveyCompletion) -> some View {
        // With very large text the words get the full width below the trophy.
        let layout = typeSize.isAccessibilitySize ? AnyLayout(VStackLayout(alignment: .leading, spacing: 8)) : AnyLayout(HStackLayout(spacing: 12))
        return layout {
            Image(systemName: "trophy.fill")
                .font(.title2)
                .accessibilityHidden(true)
            VStack(alignment: .leading, spacing: 2) {
                Text("Survey complete!")
                    .font(.system(.subheadline, weight: .semibold))
                Text(WorldData.regionName(completion.region))
                    .font(.system(.title3, weight: .bold))
                    .foregroundStyle(Theme.ink)
            }
            .frame(maxWidth: .infinity, alignment: .leading)
            Text(verbatim: "\(completion.total)/\(completion.total)")
                .font(.measure(.headline, weight: .bold))
                .fixedSize()
        }
        .foregroundStyle(Theme.surveyedInk)
        .padding(12)
        .background(Theme.surveyedSoft)
        .overlay { Rectangle().strokeBorder(Theme.surveyed, lineWidth: 1.2) }
        .accessibilityElement(children: .combine)
        .accessibilityAddTraits(.isHeader)
    }

    private var canPractise: Bool {
        !summary.missed.isEmpty && summary.config.mode != .higherLower
    }

    /// The bottom bar has room for two actions, and with very large text for one. When others are more useful
    /// there, Practise moves into the report.
    private var practiceIsInActions: Bool {
        summary.completion == nil && summary.shareText == nil && moreToReview == 0 && !typeSize.isAccessibilitySize
    }

    /// After a review: how many countries the next one would have.
    private var moreToReview: Int {
        summary.config.mode == .review ? min(10, model.dueCount) : 0
    }

    private var practiceButton: some View {
        Button {
            model.startPractice(from: summary)
        } label: {
            // In the report it has the full width and says what it repeats, next to "Review 2 more".
            Group {
                if practiceIsInActions {
                    Text("Practise \(summary.missed.count)")
                } else {
                    Text("Practise misses\u{00A0}·\u{00A0}\(summary.missed.count)")
                }
            }
            .frame(maxWidth: .infinity)
        }
        .buttonStyle(RuledButtonStyle())
    }

    @ViewBuilder private var actions: some View {
        if let completion = summary.completion {
            HStack(spacing: 8) {
                Button("Again", systemImage: "arrow.counterclockwise", action: again)
                    .labelStyle(.iconOnly)
                    .buttonStyle(RuledButtonStyle())
                Button {
                    model.setRegion(completion.next.region)
                    model.setDifficulty(completion.next.difficulty)
                    model.start(completion.next)
                } label: {
                    Label(completion.nextTitle(after: summary.config), systemImage: "arrow.right")
                        .labelStyle(TrailingIconLabelStyle())
                        .frame(maxWidth: .infinity)
                }
                .buttonStyle(InkButtonStyle())
            }
        } else {
            standardActions
        }
    }

    private var standardActions: some View {
        HStack(spacing: 8) {
            if let share = summary.shareText {
                ShareLink(item: share) {
                    Label("Share", systemImage: "square.and.arrow.up")
                        .frame(maxWidth: .infinity)
                }
                .buttonStyle(RuledButtonStyle())
            } else if moreToReview > 0 {
                Button(againTitle, action: again)
                    .buttonStyle(RuledButtonStyle())
                    .fixedSize(horizontal: true, vertical: false)
            } else if canPractise, practiceIsInActions {
                practiceButton
            }
            Button {
                if moreToReview > 0 { model.startReview() } else { again() }
            } label: {
                Label(moreToReview > 0 ? String(localized: "Review \(moreToReview) more") : againTitle, systemImage: "arrow.right")
                    .labelStyle(TrailingIconLabelStyle())
                    .frame(maxWidth: .infinity)
            }
            .buttonStyle(InkButtonStyle())
        }
    }

    private var againTitle: String {
        switch summary.config.mode {
        case .daily, .review, .practice: String(localized: "Done")
        case .lesson: model.nextLesson == nil ? String(localized: "Done") : String(localized: "Next lesson")
        default: String(localized: "Again")
        }
    }

    private func again() {
        switch summary.config.mode {
        case .daily, .review, .practice:
            model.goHome()
        case .lesson:
            if let lesson = model.nextLesson { model.openLesson(lesson) } else { model.goHome() }
        default:
            model.start(summary.config)
        }
    }

    @Environment(\.dynamicTypeSize) private var typeSize
    /// One width for every medal symbol, so their titles start at the same edge.
    @ScaledMetric(relativeTo: .title3) private var medalWidth = 28.0

    private var figureColumns: [GridItem] {
        let count = typeSize >= .xxLarge ? 2 : (summary.newlySurveyed > 0 ? 4 : 3)
        return Array(repeating: GridItem(.flexible(), spacing: 8, alignment: .topLeading), count: count)
    }

    private func headline(_ rank: some View) -> some View {
        HStack(spacing: 12) {
            score.fixedSize()
            Spacer(minLength: 0)
            rank.fixedSize()
        }
    }

    private var score: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text(recordLabel).fieldLabelStyle()
            Text((isSurvival ? summary.correctCount : summary.score).formatted())
                .font(.measure(.largeTitle, weight: .bold))
                .foregroundStyle(Theme.ink)
        }
        .accessibilityElement(children: .combine)
    }

    @ViewBuilder private var recordNote: some View {
        if summary.isRecord {
            Text(summary.previousRecord > 0 ? String(localized: "New record. Was \(summary.previousRecord.formatted()).") : String(localized: "First record on this sheet."))
                .font(.note(.subheadline))
                .foregroundStyle(Theme.surveyed)
        } else if summary.previousRecord > 0 {
            Text("Record \(summary.previousRecord.formatted())")
                .font(.note(.subheadline))
                .foregroundStyle(Theme.ink3)
        }
    }

    private func rank(stacked: Bool = false) -> some View {
        Stamp(text: summary.rank.name, color: summary.rank.rawValue >= 2 ? Theme.surveyed : Theme.ink2, angle: -3, stacked: stacked)
            .padding(.vertical, 6)
            .padding(.horizontal, 3)
    }

    private func figure(_ label: String, _ value: String) -> some View {
        VStack(alignment: .leading, spacing: 2) {
            // Two lines for long labels ("Meilleure série", "Längste Serie") instead of running into the next.
            Text(label).fieldLabelStyle().lineLimit(2).minimumScaleFactor(0.85).fixedSize(horizontal: false, vertical: true)
            Text(value)
                .font(.measure(.callout))
                .foregroundStyle(Theme.ink)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .accessibilityElement(children: .combine)
    }
}
