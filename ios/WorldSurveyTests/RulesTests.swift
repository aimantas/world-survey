import Foundation
import Testing
@testable import WorldSurvey

@MainActor
struct RulesTests {
    @Test func scoringMatchesTheWebGame() {
        #expect(Scoring.timeBonus(ms: 1500) == 200)
        #expect(Scoring.timeBonus(ms: 7000) == 100)
        #expect(Scoring.timeBonus(ms: 13000) == 0)
        #expect(Scoring.nearMissPoints(km: 0) == 600)
        #expect(Scoring.nearMissPoints(km: 4000) == 0)
        #expect(Scoring.pinPoints(km: 20) == 1000)
        #expect(Scoring.pinPoints(km: 250) == 500)
        #expect(Scoring.pinPoints(km: 2500) == 0)
        #expect(Scoring.streakMultiplier(0) == 1)
        #expect(Scoring.streakMultiplier(6) == 2)
        #expect(Scoring.streakMultiplier(60) == 5)
        #expect(Scoring.grade(points: 950) == .perfect)
        #expect(Scoring.grade(points: 0) == .miss)
    }

    @Test func liveGameExitProtectsBothRoutesAndTheFinalReveal() throws {
        let suite = "game-exit-\(UUID().uuidString)"
        let defaults = try #require(UserDefaults(suiteName: suite))
        defer { defaults.removePersistentDomain(forName: suite) }
        let progress = ProgressStore(defaults: defaults)
        progress.settings.sound = false
        progress.settings.haptics = false
        let model = AppModel(data: try WorldData(), progress: progress)
        model.select(.learn)
        var config = GameConfig(mode: .review)
        config.script = [ScriptItem(kind: .nameIt, iso3: "BRA"), ScriptItem(kind: .nameIt, iso3: "KEN")]
        model.start(config)
        let game = try #require(model.session)
        let target = try #require(game.round?.country)

        model.goHome()
        #expect(model.pendingGameExit == .learn)
        #expect(model.screen == .play)
        game.choose(target)
        #expect(game.results.isEmpty)
        model.cancelGameExit()
        game.choose(target)
        model.select(.progress)
        #expect(model.pendingGameExit == .progress)
        #expect(game.autoNextAt == nil)
        game.advance()
        #expect(game.phase == .revealed && game.roundNumber == 1)
        model.cancelGameExit()
        #expect(game.autoNextAt == nil)
        game.advance()
        game.choose(try #require(game.round?.country))
        #expect(game.isLastRound)
        model.goHome()
        #expect(model.pendingGameExit == .learn)
        model.cancelGameExit()
        game.advance()
        #expect(model.screen == .results)
        #expect(game.summary?.correctCount == 2)
        model.goHome()
        #expect(model.screen == .home && model.tab == .learn)

        model.start(config)
        let next = try #require(model.session)
        let start = next.askedAt
        next.pauseForExit(at: start + 3)
        #expect(next.elapsed(at: start + 15) == 3)
        next.resumeAfterExit(at: start + 15)
        #expect(next.elapsed(at: start + 16) == 4)
        model.select(.progress)
        model.confirmGameExit(to: try #require(model.pendingGameExit))
        #expect(model.screen == .home && model.tab == .progress)
        #expect(model.session == nil && model.pendingGameExit == nil)
        #expect(progress.state.stats.games == 1)
    }

    @Test func survivalCountsCorrectAnswersAcrossThreeLives() throws {
        let suite = "survival-\(UUID().uuidString)"
        let defaults = try #require(UserDefaults(suiteName: suite))
        defer { defaults.removePersistentDomain(forName: suite) }
        let progress = ProgressStore(defaults: defaults)
        let data = try WorldData()
        let globe = GlobeController(data: data)
        let feedback = Feedback()
        feedback.soundOn = false
        feedback.hapticsOn = false

        func start(_ mode: GameMode) -> GameSession {
            let config = GameConfig(mode: mode, region: "Oceania", difficulty: .hard)
            let game = GameSession(config: config, data: data, progress: progress, globe: globe, feedback: feedback)
            game.start()
            return game
        }

        func answer(_ game: GameSession, correctly: Bool) throws {
            let round = try #require(game.round)
            if round.kind == .find {
                let picked = try #require(data.sovereign.first { ($0 == round.country) == correctly })
                game.tapGlobe(GlobePick(point: picked.label, country: picked, nearbyTiny: []))
            } else {
                let option = try #require(round.options.first { ($0 == round.country) == correctly })
                game.choose(option)
            }
        }

        let game = start(.survival)
        #expect(game.total == nil)
        #expect(game.livesRemaining == 3)
        // Eighteen questions take us beyond both the standard ten and Oceania's fourteen countries.
        for life in [3, 2, 1] {
            for _ in 0..<5 {
                try answer(game, correctly: true)
                #expect(game.livesRemaining == life)
                game.advance()
            }
            #expect(game.multiplier == 1.5)
            try answer(game, correctly: false)
            #expect(game.phase == .revealed)
            #expect(game.livesRemaining == life - 1)
            #expect(game.multiplier == 1)
            #expect(game.isLastRound == (life == 1))
            if life == 1 { #expect(game.autoNextAt == nil) }
            game.advance()
        }
        let summary = try #require(game.summary)
        #expect(summary.correctCount == 15)
        #expect(summary.bestStreak == 5)
        #expect(summary.rank == .forRun(15))
        #expect(progress.state.records["survival:Oceania:hard"] == 15)
        #expect(progress.state.records["streak"] == nil)

        let streak = start(.streak)
        try answer(streak, correctly: true)
        streak.advance()
        try answer(streak, correctly: false)
        #expect(streak.isLastRound)
        streak.advance()
        #expect(progress.state.records["streak"] == streak.score)
        #expect(GameMode.higherLower.lifeCount == 1)
        #expect(GameMode.daily.lifeCount == nil)
    }

    /// Values printed by the web game's rng.js for the same inputs.
    @Test func seededRandomMatchesTheWebGame() {
        #expect(Rand.hash("geo-daily:2026-11-14") == 3_023_753_143)
        let rand = Rand(seedString: "geo-daily:2026-11-14")
        let first = [rand.unit(), rand.unit(), rand.unit()]
        #expect(abs(first[0] - 0.019338357727974653) < 1e-12)
        #expect(abs(first[1] - 0.8439377786125988) < 1e-12)
        #expect(abs(first[2] - 0.2077164906077087) < 1e-12)
    }

    @Test func dataLoadsAndIndexes() throws {
        let data = try WorldData()
        #expect(data.sovereign.count == 195)
        #expect(data.lessons.count == 39)
        #expect(Set(data.lessons.flatMap(\.iso3)).count == 195)
        #expect(data.country(at: LatLng(lat: 54.69, lng: 25.28))?.iso3 == "LTU")
        #expect(data.country(at: LatLng(lat: -1.29, lng: 36.82))?.iso3 == "KEN")
        #expect(data.country(at: LatLng(lat: 30, lng: -40)) == nil)
        // Russia's outline crosses the antimeridian: both sides, and the latitudes where it crosses.
        #expect(data.country(at: LatLng(lat: 66.5, lng: -173))?.iso3 == "RUS")
        #expect(data.country(at: LatLng(lat: 66.5, lng: 100))?.iso3 == "RUS")
        #expect(data.country(at: LatLng(lat: 67, lng: 178))?.iso3 == "RUS")
        #expect(data.country(at: LatLng(lat: 66.5, lng: -160))?.iso3 == "USA")
        #expect(data.country(at: LatLng(lat: 75, lng: -175)) == nil)
        #expect(data.country(at: LatLng(lat: -17.8, lng: 178))?.iso3 == "FJI")
        #expect(data.arcs.contains { $0.shared })
        #expect(data.arcs.contains { !$0.shared })
    }

    /// The same five countries the site asks on this date.
    @Test func dailyExpeditionMatchesTheWebGame() throws {
        let data = try WorldData()
        let script = Daily.script(countries: data.countries, date: "2026-11-14")
        #expect(script.map(\.kind) == Daily.plan)
        #expect(script.map(\.iso3) == ["HUN", "JOR", "MNG", "CRI", "ZWE"])
        #expect(script.map(\.seed) == [159_610_993, 260_707_658, 498_442_700, 147_065_426, 279_640_429])
        #expect(Daily.number(for: "2026-11-03") == 1)
        #expect(Daily.number(for: "2026-11-14") == 12)
    }

    @Test func europeEasyReachesEveryCountryAcrossGames() throws {
        let data = try WorldData()
        let list = Questions.pool(data.sovereign, region: "Europe")
        #expect(list.count == 45)
        let suite = "coverage-\(UUID().uuidString)"
        let defaults = try #require(UserDefaults(suiteName: suite))
        defer { defaults.removePersistentDomain(forName: suite) }
        let globe = GlobeController(data: data)
        let feedback = Feedback()
        feedback.soundOn = false
        feedback.hapticsOn = false
        let config = GameConfig(mode: .find, region: "Europe", difficulty: .easy)
        for gameIndex in 0..<5 {
            let store = ProgressStore(defaults: defaults)
            let game = GameSession(config: config, data: data, progress: store, globe: globe, feedback: feedback)
            game.start()
            var used: Set<String> = []
            for question in 0..<10 {
                let country = try #require(game.round?.country)
                #expect(country.region == "Europe")
                #expect(!used.contains(country.iso3))
                used.insert(country.iso3)
                let index = gameIndex * 10 + question
                if index < list.count {
                    #expect(country.tier == (index < 20 ? 1 : index < 31 ? 2 : 3))
                }
                game.tapGlobe(GlobePick(point: country.label, country: country, nearbyTiny: []))
                #expect(game.lastResult?.newlySurveyed == (index < list.count))
                game.advance()
            }
            #expect(game.summary?.newlySurveyed == (gameIndex < 4 ? 10 : 5))
            #expect(game.summary?.completion?.next.region == (gameIndex < 4 ? nil : "Asia"))
            #expect(game.summary?.completion?.total == (gameIndex < 4 ? nil : list.count))
        }
        #expect(ProgressStore(defaults: defaults).state.surveyedCodes == Set(list.map(\.iso3)))
    }

    @Test func missingHistoryDoesNotEraseAnEarnedCountry() throws {
        let suite = "saved-survey-\(UUID().uuidString)"
        let defaults = try #require(UserDefaults(suiteName: suite))
        defer { defaults.removePersistentDomain(forName: suite) }
        var state = ProgressState()
        state.mastery["LTU"] = 1
        defaults.set(try JSONEncoder().encode(state), forKey: "t")
        let store = ProgressStore(defaults: defaults, key: "t")
        store.answer(iso3: "LTU", correct: false, ms: nil, kind: .find)
        #expect(store.state.mastery["LTU"] == 0)
        #expect(store.state.isSurveyed("LTU"))
    }

    @Test func completionUsesSavedCoverageAndWrapsPastFinishedRegions() throws {
        let data = try WorldData()
        var state = ProgressState()
        // Earlier saves can have positive answer history even where mastery dropped to zero.
        for country in data.sovereign where ["Europe", "Asia", "Oceania"].contains(country.region) {
            state.seen[country.iso3] = .init(right: 1, wrong: 1)
        }
        for mode in [GameMode.find, .nameIt, .flagQuiz, .flagHunt, .capitalQuiz, .capitalPin, .survival, .streak] {
            let config = GameConfig(mode: mode, region: "Oceania", difficulty: .normal)
            let result = try #require(SurveyCompletion(config: config, progress: state, data: data))
            #expect(result.total == 14)
            #expect(result.next.region == "Africa")
            #expect(result.next.difficulty == .normal)
            #expect(result.next.mode == mode)
        }
        for region in ["Africa", "World", "Unknown"] {
            let config = GameConfig(mode: .find, region: region)
            #expect(SurveyCompletion(config: config, progress: state, data: data) == nil)
        }
    }

    @Test func completedWorldOffersAnotherLevelOrANewChallenge() throws {
        let data = try WorldData()
        var state = ProgressState()
        for country in data.sovereign { state.mastery[country.iso3] = 1 }
        for mode in [GameMode.lesson, .daily, .review, .practice, .lookalikes, .higherLower] {
            #expect(SurveyCompletion(config: GameConfig(mode: mode), progress: state, data: data) == nil)
        }
        for region in ["World", "Americas"] {
            for level in Difficulty.allCases {
                let config = GameConfig(mode: .find, region: region, difficulty: level)
                let result = try #require(SurveyCompletion(config: config, progress: state, data: data))
                #expect(result.region == "World")
                #expect(result.total == data.sovereign.count)
                #expect(result.next.region == "World")
                #expect(result.next.difficulty == (level == .easy ? .normal : .hard))
                #expect(result.next.mode == (level == .hard ? .streak : .find))
            }
        }
        let streak = GameConfig(mode: .streak, difficulty: .hard)
        #expect(SurveyCompletion(config: streak, progress: state, data: data)?.next.mode == .nameIt)
    }

    @Test func missedCountriesGetPracticeWithoutBlockingDiscovery() throws {
        let list = Questions.pool(try WorldData().sovereign, region: "Europe", need: [.flag])
        var state = ProgressState()
        for c in list where c.tier == 1 {
            state.seen[c.iso3] = .init(wrong: 1)
        }
        var used: Set<String> = []
        let rand = Rand(seed: 42)
        for index in 1...10 {
            let country = try #require(Questions.nextCountry(list, progress: state, used: used, difficulty: .easy, rand: rand))
            #expect(country.tier == (index.isMultiple(of: 4) ? 1 : 2))
            used.insert(country.iso3)
        }
        #expect(used.count == 10)
    }

    @Test func progressTracksMasteryAndReview() {
        let defaults = UserDefaults(suiteName: "tests-\(UUID().uuidString)")!
        let store = ProgressStore(defaults: defaults, key: "t")
        let start = Date(timeIntervalSince1970: 1_800_000_000)
        #expect(store.answer(iso3: "KEN", correct: true, ms: 1500, kind: .find, now: start).newlySurveyed)
        #expect(!store.answer(iso3: "KEN", correct: true, ms: 1500, kind: .find, now: start).newlySurveyed)
        // Twice in a moment is one step: the next one waits a day.
        #expect(store.state.mastery["KEN"] == 1)
        store.answer(iso3: "PER", correct: false, ms: nil, kind: .find, now: start)
        #expect(store.state.mastery["PER"] == 0)
        let kenya = Country.stub("KEN"), peru = Country.stub("PER")
        // A fresh miss waits ten minutes; the first step waits a day.
        #expect(store.due(in: [kenya, peru], now: start.addingTimeInterval(60)).isEmpty)
        #expect(store.due(in: [kenya, peru], now: start.addingTimeInterval(700)).map(\.iso3) == ["PER"])
        #expect(store.due(in: [kenya, peru], now: start.addingTimeInterval(86400)).map(\.iso3) == ["PER", "KEN"])
        // Saved and read back.
        #expect(ProgressStore(defaults: defaults, key: "t").state.mastery["KEN"] == 1)
        store.answer(iso3: "PER", correct: true, ms: nil, kind: .find)
        store.answer(iso3: "PER", correct: false, ms: nil, kind: .find)
        let reloaded = ProgressStore(defaults: defaults, key: "t")
        #expect(reloaded.state.mastery["PER"] == 0)
        #expect(reloaded.state.isSurveyed("PER"))
        #expect(reloaded.state.surveyedCount == 2)
        #expect(!reloaded.answer(iso3: "PER", correct: true, ms: nil, kind: .find).newlySurveyed)
    }

    /// A record saved before a setting existed must still load, with the new setting at its default.
    @Test func olderSettingsStillLoad() throws {
        let old = #"{"sound":false,"haptics":true,"difficulty":"hard","region":"Asia","units":"mi"}"#
        let settings = try JSONDecoder().decode(ProgressState.Settings.self, from: Data(old.utf8))
        #expect(settings.sound == false)
        #expect(settings.difficulty == .hard)
        #expect(settings.region == "Asia")
        #expect(settings.units == .mi)
        #expect(settings.autoNext == true)
        var changed = settings
        changed.autoNext = false
        let roundTrip = try JSONDecoder().decode(ProgressState.Settings.self, from: JSONEncoder().encode(changed))
        #expect(roundTrip == changed)
    }

    @Test func dayStreakCountsBackFromToday() {
        let calendar = Calendar.current
        let now = Date.now
        func key(_ back: Int) -> String { DayStreak.key(calendar.date(byAdding: .day, value: -back, to: now)!) }
        #expect(DayStreak(days: [key(0): 1, key(1): 2, key(2): 1], now: now).current == 3)
        #expect(DayStreak(days: [key(1): 1, key(2): 1], now: now).current == 2)
        #expect(DayStreak(days: [key(2): 1], now: now).current == 0)
    }

    @Test func distractorsPreferTheSameSubregion() throws {
        let data = try WorldData()
        let kenya = try #require(data.country("KEN"))
        let options = Questions.options(for: kenya, in: data.sovereign, rand: Rand(seed: 7))
        #expect(options.count == 4)
        #expect(options.contains(kenya))
        #expect(options.filter { $0.subregion == kenya.subregion }.count >= 3)
        let capitals = Questions.options(for: kenya, in: data.sovereign, rand: Rand(seed: 7), key: \.capital)
        #expect(Set(capitals.compactMap(\.capital)).count == 4)
    }

    @Test func aMissLeavesTimeToReadTheCard() {
        func delay(correct: Bool = true, last: Bool = false, on: Bool = true, voiceOver: Bool = false, largeText: Bool = false) -> TimeInterval? {
            GameSession.autoNextDelay(correct: correct, isLastRound: last, isOn: on, voiceOver: voiceOver, veryLargeText: largeText)
        }
        #expect(delay() == 3 && delay(correct: false) == 8)
        for correct in [true, false] {
            #expect(delay(correct: correct, last: true) == nil && delay(correct: correct, on: false) == nil)
            #expect(delay(correct: correct, voiceOver: true) == nil && delay(correct: correct, largeText: true) == nil)
        }
    }
}

extension Country {
    static func stub(_ iso3: String) -> Country {
        Country(iso3: iso3, iso2: nil, name: iso3, official: nil, sovereign: true, region: "World", subregion: nil, capital: nil, capitalLatLng: nil, labelLatLng: [0, 0], bbox: nil, area: nil, population: nil, populationYear: nil, gdp: nil, gdpYear: nil, lifeExpectancy: nil, lifeExpectancyYear: nil, borders: [], languages: nil, currencies: nil, landlocked: nil, island: false, tier: 1, tiny: false, inMap: true, flag: nil, slug: nil)
    }
}

@MainActor
struct GameAdTests {
    @Test func adsWaitForTheThirdGameFiveAnswersAndACooldown() {
        var policy = GameBreak()
        let date = Date.now
        for mode in [GameMode.lesson, .practice, .review] {
            #expect(!policy.allowsAd(mode: mode, answers: 10, games: 10, now: date))
        }
        #expect(!policy.allowsAd(mode: .find, answers: 10, games: 1, now: date))
        #expect(!policy.allowsAd(mode: .find, answers: 10, games: 2, now: date))
        #expect(policy.allowsAd(mode: .find, answers: 5, games: 3, now: date))
        #expect(!policy.allowsAd(mode: .higherLower, answers: 4, games: 10, now: date))
        policy.closed(at: date)
        #expect(!policy.allowsAd(mode: .survival, answers: 8, games: 4, now: date.addingTimeInterval(89)))
        #expect(policy.allowsAd(mode: .daily, answers: 5, games: 4, now: date.addingTimeInterval(90)))
    }

    @Test func bothIdentifiersMustMatchTheSamePublisher() {
        let app = "ca-app-pub-3940256099942544~1458002511"
        let unit = "ca-app-pub-3940256099942544/4411468910"
        #expect(GameAds.configured(app: app, unit: unit))
        #expect(!GameAds.configured(app: "", unit: unit))
        #expect(!GameAds.configured(app: app, unit: ""))
        #expect(!GameAds.configured(app: app, unit: app))
        #expect(!GameAds.configured(app: app, unit: "ca-app-pub-1111111111111111/4411468910"))
    }
}
