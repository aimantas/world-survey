import Foundation
import Observation

/// App-wide state: which screen is up, the running game, and the long-lived services.
@Observable
final class AppModel {
    enum Screen: Equatable {
        /// The tabs: Play, Learn, Atlas and Progress.
        case home
        case play
        case results
        case lesson(Lesson)
    }

    enum Sheet: Identifiable, Equatable {
        /// The games inside a tile that holds several.
        case modes(ModeGroup)
        case settings

        var id: String {
            switch self {
            case .modes(let group): "modes-\(group.rawValue)"
            case .settings: "settings"
            }
        }
    }

    let data: WorldData
    let progress: ProgressStore
    let globe: GlobeController
    let feedback = Feedback()
    let gameCenter = GameCenter()
    let ads = GameAds()

    var screen = Screen.home
    private(set) var tab = HomeTab.play
    private(set) var pendingGameExit: HomeTab?
    var sheet: Sheet?
    /// The country open in the Atlas tab.
    private(set) var atlasSelection: Country?
    /// What the Atlas lists, kept while a survey card is open so Back finds the same list at the same place.
    var atlasQuery = ""
    private(set) var atlasRegion = "World"
    var atlasFilter = AtlasFilter.all
    private(set) var atlasLastOpened: Country?
    private(set) var session: GameSession?
    /// The time the tabs go by: which expedition is on and what is due. It moves on when the app becomes
    /// active, when a tab opens and when the next expedition begins.
    private(set) var clock = Date.now

    init(data: WorldData, progress: ProgressStore) {
        self.data = data
        self.progress = progress
        globe = GlobeController(data: data)
        applySettings()
        refreshSurvey()
        stageHome()
    }

    func applySettings() {
        feedback.soundOn = progress.settings.sound
        feedback.hapticsOn = progress.settings.haptics
    }

    /// Each time Home is free: signs in the first time, then shows Game Center's sheet if one is waiting.
    func startGameCenter() {
        gameCenter.start(progress: progress) { [weak self] in self?.screen == .home && self?.sheet == nil }
    }

    func refreshSurvey() {
        globe.setSurveyed(progress.state.surveyedCodes)
    }

    // MARK: - Starting games

    func start(_ config: GameConfig) {
        session?.quit()
        sheet = nil
        let session = GameSession(config: config, data: data, progress: progress, globe: globe, feedback: feedback)
        session.onFinish = { [weak self] in self?.showResults() }
        self.session = session
        screen = .play
        ads.preload()
        session.start()
    }

    /// Today's expedition, once: a finished one stays finished, and one under way goes on where it was left.
    func startDaily(now: Date = .now) {
        clock = now
        guard todaysDaily == nil else { return }
        var config = GameConfig(mode: .daily)
        config.dailyDate = today
        config.script = Daily.script(countries: data.countries, date: today)
        config.answered = dailyAttempt?.answers ?? []
        start(config)
    }

    /// The quiz half of a lesson: find each country, then name it, its flag or its capital.
    func startLessonQuiz(_ lesson: Lesson) {
        let rand = Rand()
        let countries = lesson.iso3.compactMap { data.country($0) }
        var script = rand.shuffled(countries).map { ScriptItem(kind: .find, iso3: $0.iso3) }
        let seconds: [RoundKind] = [.nameIt, .flagQuiz, .capitalQuiz]
        for (i, country) in rand.shuffled(countries).enumerated() {
            var kind = seconds[i % seconds.count]
            if kind == .flagQuiz, country.flagAsset == nil { kind = .nameIt }
            if kind == .capitalQuiz, country.capital == nil { kind = .nameIt }
            script.append(ScriptItem(kind: kind, iso3: country.iso3))
        }
        var config = GameConfig(mode: .lesson)
        config.lesson = lesson
        config.script = script
        config.retryMisses = true
        start(config)
    }

    /// Up to ten countries that are due again, least known first.
    func startReview() {
        let due = progress.reviewSet(in: data.sovereign)
        guard !due.isEmpty else { return }
        let kinds: [RoundKind] = [.find, .nameIt, .flagQuiz, .capitalQuiz]
        let rand = Rand()
        var config = GameConfig(mode: .review)
        config.script = due.enumerated().map { i, item in
            ScriptItem(kind: item.mastery == 0 ? .find : kinds[(i + rand.int(below: kinds.count)) % kinds.count], iso3: item.iso3)
        }
        start(config)
    }

    /// The countries just missed, asked the same way.
    func startPractice(from summary: GameSummary) {
        var seen: Set<String> = []
        let items = summary.results.filter { !$0.correct && $0.round.kind != .higherLower && seen.insert($0.round.country.iso3).inserted }
        guard !items.isEmpty else { return }
        var config = GameConfig(mode: .practice)
        config.script = items.map { ScriptItem(kind: $0.round.kind, iso3: $0.round.country.iso3) }
        start(config)
    }

    private func showResults() {
        guard screen == .play, let summary = session?.summary else { return }
        screen = .results
        refreshClock()
        // The daily leaderboard starts over with each expedition: one finished after midnight UTC is too late for it.
        let counts = summary.config.mode != .daily || summary.config.dailyDate == Daily.today()
        gameCenter.gameFinished(mode: counts ? summary.config.mode : nil, score: summary.score, run: summary.bestStreak,
                                surveyed: progress.state.surveyedCount, newMedals: summary.newMedals.map(\.id))
        if sheet == nil { ads.gameFinished(summary, games: progress.state.stats.games) }
    }

    func openLesson(_ lesson: Lesson) {
        session?.quit()
        session = nil
        sheet = nil
        globe.idleSpin = false
        screen = .lesson(lesson)
    }

    /// Back to the tabs from a game, its results or a lesson, on the tab it was started from.
    func goHome() {
        select(tab)
    }

    // MARK: - Tabs

    func select(_ tab: HomeTab) {
        // Back and the survey counter both discard a live game, including its last reveal.
        if screen == .play, let session {
            guard pendingGameExit == nil else { return }
            session.pauseForExit()
            pendingGameExit = tab
            return
        }
        // The Atlas tab itself also leads from a survey card back to the list.
        if screen == .home, self.tab == .atlas, tab == .atlas, atlasSelection != nil {
            closeAtlasCard()
            return
        }
        showTab(tab)
    }

    func cancelGameExit() {
        guard pendingGameExit != nil else { return }
        pendingGameExit = nil
        session?.resumeAfterExit()
    }

    func confirmGameExit(to destination: HomeTab) {
        guard screen == .play else { return }
        pendingGameExit = nil
        showTab(destination)
    }

    /// Ends a run with lives from the exit prompt and shows its report. The prompt may have cleared itself already.
    func endRun() {
        guard screen == .play else { return }
        pendingGameExit = nil
        session?.endRun()
    }

    /// A run with lives can stop here and keep its result once it has an answer.
    var canEndRun: Bool {
        session.map { $0.isEndless && !$0.results.isEmpty } ?? false
    }

    /// Today's expedition keeps its answers when it is left.
    var exitKeepsDaily: Bool {
        session.map { $0.config.mode == .daily && $0.config.dailyDate == Daily.today() } ?? false
    }

    private func showTab(_ tab: HomeTab) {
        if screen != .home {
            session?.quit()
            session = nil
            refreshSurvey()
            screen = .home
        }
        self.tab = tab
        refreshClock()
        stageHome()
    }

    func refreshClock() {
        clock = .now
    }

    /// Keeps the clock right while the app is active: now, and again whenever an expedition begins.
    func followClock() async {
        while !Task.isCancelled {
            refreshClock()
            let wait = Daily.nextStart(after: clock).timeIntervalSince(clock)
            // A little past midnight, so the new date is certain.
            try? await Task.sleep(for: .seconds(wait + 0.5))
        }
    }

    /// Opens a country in the Atlas tab, from a search, a tap on the globe or a neighbour chip.
    func showInAtlas(_ country: Country) {
        guard screen == .home else { return }
        tab = .atlas
        atlasSelection = country
        atlasLastOpened = country
        stageAtlas(country)
        if country.sovereign { progress.visit(country.iso3) }
        feedback.play(.tap)
    }

    /// Back from a survey card to the list it was opened from.
    func closeAtlasCard() {
        atlasSelection = nil
        globe.clear()
        globe.overview(region: atlasRegion)
    }

    func setAtlasRegion(_ region: String) {
        atlasRegion = region
        globe.overview(region: region)
    }

    /// The Atlas list: the countries of the region that pass the filter, A to Z. A search looks through all of them.
    var atlasCountries: [Country] {
        if isSearchingAtlas { return data.search(atlasQuery).filter(\.sovereign) }
        let due = atlasFilter == .due ? Set(progress.due(in: data.sovereign, now: clock).map(\.iso3)) : []
        return data.sovereign
            .filter { country in
                guard atlasRegion == "World" || country.region == atlasRegion else { return false }
                return switch atlasFilter {
                case .all: true
                case .missing: !progress.state.isSurveyed(country.iso3)
                case .due: due.contains(country.iso3)
                }
            }
            .sorted { $0.name.localizedStandardCompare($1.name) == .orderedAscending }
    }

    var isSearchingAtlas: Bool { !atlasQuery.trimmingCharacters(in: .whitespaces).isEmpty }

    /// From a region on the Progress tab: the countries still to survey there, or all of them once it is complete.
    func showMissing(in region: String) {
        guard screen == .home else { return }
        let members = data.sovereign.filter { region == "World" || $0.region == region }
        atlasSelection = nil
        atlasLastOpened = nil
        atlasQuery = ""
        atlasRegion = region
        atlasFilter = progress.state.surveyed(in: members) < members.count ? .missing : .all
        showTab(.atlas)
    }

    /// Sets the globe up for the current tab. On every tab a tap on a country opens it in the Atlas.
    private func stageHome() {
        globe.clear()
        globe.interactive = true
        globe.onPick = { [weak self] pick in
            guard let self, let country = pick.opened else { return }
            self.showInAtlas(country)
        }
        switch tab {
        case .play:
            let region = progress.settings.region
            globe.idleSpin = region == "World"
            globe.overview(region: region)
        case .learn:
            globe.idleSpin = false
            if let lesson = nextLesson {
                let countries = lesson.iso3.compactMap { data.country($0) }
                for country in countries { globe.highlight(country, style: .focus, label: true) }
                globe.fly(toFit: countries, minRadius: 0.12, margin: 1.3)
            } else {
                globe.zoomOut()
            }
        case .atlas:
            globe.idleSpin = false
            if let atlasSelection { stageAtlas(atlasSelection) } else { globe.overview(region: atlasRegion) }
        case .progress:
            globe.idleSpin = true
            globe.zoomOut()
        }
    }

    private func stageAtlas(_ country: Country) {
        globe.idleSpin = false
        globe.clear()
        for neighbour in data.neighbours(of: country) {
            globe.highlight(neighbour, style: .neighbour)
        }
        globe.highlight(country, style: .focus, label: true)
        if let capital = country.capitalPoint {
            globe.dropPin(at: capital, style: .capital)
        }
        globe.fly(to: country)
    }

    // MARK: - Choosing a game

    /// The region and level every game on the Play tab uses, kept between launches.
    var region: String { progress.settings.region }
    var difficulty: Difficulty { progress.settings.difficulty }

    func setRegion(_ region: String) {
        guard region != progress.settings.region else { return }
        var settings = progress.settings
        settings.region = region
        progress.settings = settings
        if screen == .home, tab == .play {
            globe.idleSpin = region == "World"
            globe.overview(region: region)
        }
    }

    func setDifficulty(_ difficulty: Difficulty) {
        var settings = progress.settings
        settings.difficulty = difficulty
        progress.settings = settings
    }

    /// Starts a game with the region and level chosen on the Play tab.
    func startMode(_ mode: GameMode, preset: HigherLowerPreset = .mixed) {
        var config = GameConfig(mode: mode)
        config.region = mode.usesRegion ? region : "World"
        config.difficulty = mode.usesDifficulty ? difficulty : .hard
        config.preset = preset
        start(config)
    }

    /// A tile either starts its game or, when it holds several, opens the picker.
    func open(_ group: ModeGroup) {
        switch group {
        case .find: startMode(.find)
        case .nameIt: startMode(.nameIt)
        case .survival, .flags, .capitals, .higherLower: sheet = .modes(group)
        }
    }

    /// The best saved score for a game at the current region and level.
    func best(for mode: GameMode, preset: HigherLowerPreset? = nil) -> Int? {
        var config = GameConfig(mode: mode)
        config.region = mode.usesRegion ? region : "World"
        config.difficulty = mode.usesDifficulty ? difficulty : .hard
        if let preset { config.preset = preset }
        return config.recordKey.flatMap { progress.state.records[$0] }
    }

    /// The best score across the games a tile holds.
    func best(for group: ModeGroup) -> Int? {
        // The two Survival rules use different units. Show each record in its own row.
        if group == .survival { return nil }
        if group == .higherLower {
            return HigherLowerPreset.allCases.compactMap { best(for: .higherLower, preset: $0) }.max()
        }
        return group.modes.compactMap { best(for: $0) }.max()
    }

    // MARK: - Home summaries

    var nextLesson: Lesson? {
        data.lessons.first { progress.state.course[$0.slug] == nil }
    }

    var lessonsDone: Int {
        data.lessons.count { progress.state.course[$0.slug] != nil }
    }

    var dueCount: Int {
        progress.due(in: data.sovereign, now: clock).count
    }

    /// The UTC date of the expedition that is on.
    var today: String { Daily.today(clock) }

    var todaysDaily: ProgressState.DailyEntry? {
        progress.state.daily[today]
    }

    /// Today's expedition when it has been started and not finished.
    var dailyAttempt: ProgressState.DailyAttempt? {
        progress.state.dailyAttempt.flatMap { $0.date == today && !$0.answers.isEmpty ? $0 : nil }
    }
}
