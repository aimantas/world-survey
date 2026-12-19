import Foundation
import SceneKit
import SwiftUI
import Testing
@testable import WorldSurvey

/// Leaving, pausing, ending and continuing games, and what a touch on the globe counts for.
@MainActor
struct GameFlowTests {
    private let data: WorldData
    private let defaults: UserDefaults

    init() throws {
        data = try WorldData()
        defaults = try #require(UserDefaults(suiteName: "flow-\(UUID().uuidString)"))
    }

    /// The app as a launch would build it: a second call reads what the first one saved.
    private func launch() -> AppModel {
        let progress = ProgressStore(defaults: defaults)
        progress.settings.sound = false
        progress.settings.haptics = false
        return AppModel(data: data, progress: progress)
    }

    private func answer(_ game: GameSession, correctly: Bool) throws {
        let round = try #require(game.round)
        if round.kind == .capitalPin {
            let capital = try #require(round.country.capitalPoint)
            let point = correctly ? capital : LatLng(lat: -capital.lat, lng: capital.lng + 90)
            game.tapGlobe(GlobePick(point: point, country: nil, nearbyTiny: []))
        } else if round.kind.answersOnGlobe {
            let picked = try #require(data.sovereign.first { ($0 == round.country) == correctly })
            game.tapGlobe(GlobePick(point: picked.label, country: picked, nearbyTiny: []))
        } else {
            game.choose(try #require(round.options.first { ($0 == round.country) == correctly }))
        }
    }

    private func quit(_ model: AppModel) {
        model.goHome()
        model.confirmGameExit(to: .play)
    }

    // MARK: - The daily expedition

    @Test func aDailyIsContinuedAndCountsOnce() throws {
        let model = launch()
        model.startDaily()
        let game = try #require(model.session)
        try answer(game, correctly: true)
        game.advance()
        try answer(game, correctly: false)
        quit(model)
        #expect(model.todaysDaily == nil)

        let next = launch()
        #expect(next.dailyAttempt?.answers.count == 2)
        next.startDaily()
        let continued = try #require(next.session)
        #expect(continued.roundNumber == 3 && continued.phase == .asking)
        #expect(continued.score == game.score && continued.misses == 1 && continued.bestStreak == 1)
        for (a, b) in zip(continued.results, game.results) {
            #expect(a.round.country == b.round.country && a.round.kind == b.round.kind)
            #expect(a.correct == b.correct && a.points == b.points && a.grade == b.grade && a.ms == b.ms && a.km == b.km)
            #expect(a.picked == b.picked && a.guess == b.guess && a.timeBonus == b.timeBonus && a.newlySurveyed == b.newlySurveyed)
        }
        try answer(continued, correctly: true)
        continued.advance()
        // The fourth round has options: the seed gives the same four in the same order.
        let item = continued.config.script[3]
        let options = Questions.options(for: try #require(data.country(item.iso3)), in: data.sovereign, rand: Rand(seed: try #require(item.seed)))
        #expect(continued.round?.options == options)
        for _ in 4...5 {
            try answer(continued, correctly: true)
            if !continued.isLastRound { continued.advance() }
        }
        // Left on the last answer: only the report is open.
        quit(next)
        let last = launch()
        #expect(last.todaysDaily == nil && last.dailyAttempt?.answers.count == 5)
        last.startDaily()
        #expect(last.screen == .results)
        #expect(last.session?.summary?.correctCount == 4)
        #expect(last.session?.summary?.newlySurveyed == 4)
        #expect(last.todaysDaily?.score == continued.score && last.todaysDaily?.grades.count == 5)
        #expect(last.progress.state.dailyAttempt == nil)
        #expect(last.progress.state.stats.games == 1)
        last.goHome()
        last.startDaily()
        #expect(last.screen == .home && last.session == nil)
    }

    @Test func yesterdaysAttemptIsDropped() throws {
        let model = launch()
        let yesterday = Daily.today(.now.addingTimeInterval(-86400))
        model.progress.saveDailyAttempt(.init(date: yesterday, answers: [.init(correct: true, points: 1000, grade: .perfect, ms: 900, timeBonus: 0, newlySurveyed: true)]))
        #expect(model.dailyAttempt == nil)
        model.startDaily()
        #expect(model.session?.roundNumber == 1 && model.session?.score == 0)
    }

    @Test func expeditionsBeginAtMidnightUTC() throws {
        let midnight = try Date("2026-12-20T00:00:00Z", strategy: .iso8601)
        #expect(Daily.nextStart(after: midnight - 1) == midnight)
        #expect(Daily.nextStart(after: midnight) == midnight + 86400)
        #expect(Daily.nextStart(after: midnight + 1) == midnight + 86400)
        #expect(Daily.today(midnight - 1) == "2026-12-19" && Daily.today(midnight) == "2026-12-20")
    }

    // MARK: - Pausing and ending

    @Test func theClockStandsStillForEveryReason() throws {
        let model = launch()
        model.startMode(.find)
        let game = try #require(model.session)
        let start = game.askedAt
        game.pause(.sheet, at: start + 2)
        game.pause(.away, at: start + 3)
        #expect(game.elapsed(at: start + 10) == 2)
        game.resume(.sheet, at: start + 10)
        #expect(game.elapsed(at: start + 12) == 2)
        game.resume(.away, at: start + 20)
        #expect(game.elapsed(at: start + 21) == 3)
        // On a reveal the card stays up.
        model.progress.settings.autoNext = true
        try answer(game, correctly: true)
        game.pause(.away)
        game.resume(.away)
        #expect(game.phase == .revealed && game.autoNextAt == nil)
    }

    @Test(arguments: [true, false]) func aRunEndedEarlyKeepsItsResult(alertClearsFirst: Bool) throws {
        let model = launch()
        model.startMode(.survival)
        let game = try #require(model.session)
        #expect(!model.canEndRun)
        for i in 1...4 {
            try answer(game, correctly: true)
            if i < 4 { game.advance() }
        }
        model.goHome()
        #expect(model.canEndRun)
        if alertClearsFirst { model.cancelGameExit() }
        model.endRun()
        model.cancelGameExit()
        #expect(model.screen == .results && model.pendingGameExit == nil)
        #expect(game.summary?.correctCount == 4)
        #expect(model.progress.state.records["survival:World:easy"] == 4)
        #expect(model.progress.state.stats.games == 1 && model.progress.streak.current == 1)
    }

    @Test func anEarlyEndIsNoCleanSheetAndQuittingSavesNoRecord() throws {
        let model = launch()
        model.startMode(.survival)
        let game = try #require(model.session)
        for _ in 1...12 {
            try answer(game, correctly: true)
            game.advance()
        }
        model.endRun()
        #expect(model.screen == .results && game.summary?.correctCount == 12)
        #expect(model.progress.state.medals["streak10"] != nil && model.progress.state.medals["perfect"] == nil)

        model.startMode(.streak)
        try answer(try #require(model.session), correctly: true)
        quit(model)
        #expect(model.progress.state.records["streak"] == nil && model.progress.state.stats.games == 1)
        model.startMode(.find)
        try answer(try #require(model.session), correctly: true)
        #expect(!model.canEndRun)
    }

    @Test func aReviewEndsWithTheCountriesStillDue() throws {
        let model = launch()
        let due = data.sovereign.prefix(12)
        // A miss long ago: due since the ten minutes after it.
        for country in due { _ = model.progress.answer(iso3: country.iso3, correct: false, ms: nil, kind: .find, now: .now - 3600) }
        model.refreshClock()
        #expect(model.dueCount == 12)
        model.startReview()
        let game = try #require(model.session)
        for i in 0..<10 {
            try answer(game, correctly: i != 4)
            game.advance()
        }
        #expect(model.screen == .results && game.summary?.missed.count == 1)
        #expect(model.dueCount == 2)
    }

    // MARK: - The Atlas list

    @Test func theAtlasListsWhatIsMissingOrDue() throws {
        let model = launch()
        let europe = data.sovereign.filter { $0.region == "Europe" }
        for country in europe.prefix(28) { _ = model.progress.answer(iso3: country.iso3, correct: true, ms: 900, kind: .find) }
        for country in europe.suffix(3) { _ = model.progress.answer(iso3: country.iso3, correct: false, ms: nil, kind: .find, now: .now - 3600) }
        #expect(model.atlasCountries.count == data.sovereign.count)

        model.showMissing(in: "Europe")
        #expect(model.tab == .atlas && model.atlasSelection == nil && model.atlasFilter == .missing)
        #expect(europe.count == 45 && Set(model.atlasCountries) == Set(europe.dropFirst(28)))
        model.atlasFilter = .due
        #expect(Set(model.atlasCountries.map(\.iso3)) == Set(model.progress.due(in: europe, now: model.clock).map(\.iso3)))
        #expect(model.atlasCountries.count == 3)
        model.setAtlasRegion("Asia")
        #expect(model.atlasCountries.isEmpty)
        // A search looks past the region and the filter.
        model.atlasQuery = "ken"
        #expect(model.atlasCountries.contains { $0.iso3 == "KEN" })

        // A finished region has nothing missing, so it opens whole.
        for country in europe { _ = model.progress.answer(iso3: country.iso3, correct: true, ms: 900, kind: .find) }
        model.showMissing(in: "Europe")
        #expect(model.atlasFilter == .all && model.atlasQuery.isEmpty && model.atlasCountries.count == 45)
    }

    @Test func theAtlasTabLeadsFromACardBackToTheSameList() throws {
        let model = launch()
        model.select(.atlas)
        model.setAtlasRegion("Africa")
        model.atlasQuery = "ken"
        model.showInAtlas(try #require(data.country("KEN")))
        #expect(model.atlasSelection?.iso3 == "KEN")
        model.select(.atlas)
        #expect(model.atlasSelection == nil && model.atlasQuery == "ken" && model.atlasRegion == "Africa" && model.atlasLastOpened?.iso3 == "KEN")
        // From another tab the open card is still there.
        model.showInAtlas(try #require(data.country("KEN")))
        model.select(.progress)
        model.select(.atlas)
        #expect(model.atlasSelection?.iso3 == "KEN")
    }

    // MARK: - Show answer, and the words of an answer

    @Test(arguments: [RoundKind.find, .flagHunt, .capitalPin]) func showAnswerCountsAsAMiss(kind: RoundKind) throws {
        let model = launch()
        var config = GameConfig(mode: .review)
        config.script = [ScriptItem(kind: kind, iso3: "HUN"), ScriptItem(kind: .nameIt, iso3: "KEN")]
        model.start(config)
        let game = try #require(model.session)
        game.giveUp()
        let result = try #require(game.lastResult)
        #expect(game.phase == .revealed && game.misses == 1 && game.score == 0)
        #expect(result.grade == .miss && result.km == nil && result.guess == nil)
        #expect(model.progress.due(in: data.sovereign, now: .now + 601).map(\.iso3) == ["HUN"])
        let words = String(result.verdict(units: .km).characters)
        #expect(!words.contains("0") && (kind != .capitalPin || words.contains("Budapest")), "\(words)")
        // Only the map games have it.
        game.advance()
        game.giveUp()
        #expect(game.phase == .asking)
    }

    @Test func spokenCluesNeverNameTheCountry() throws {
        for language in AppLanguage.allCases {
            let data = try WorldData(language: language)
            for country in data.sovereign {
                for kind in [RoundKind.nameIt, .flagQuiz] {
                    let round = Round(id: 1, kind: kind, country: country)
                    let clue = round.spokenClue(data: data)
                    #expect(clue.count > 20 || kind == .flagQuiz, "\(language) \(country.iso3): \(clue)")
                    #expect(!clue.isEmpty && !round.givesAway(clue), "\(language) \(country.iso3): \(clue)")
                }
            }
        }
        let kenya = Round(id: 1, kind: .nameIt, country: try #require(data.country("KEN")))
        #expect(kenya.spokenClue(data: data).contains(try #require(data.country("UGA")).name))
        let singapore = Round(id: 1, kind: .flagQuiz, country: try #require(data.country("SGP")))
        #expect(singapore.givesAway("Singapore"))
    }

    // MARK: - Touches on the globe

    @Test func aTapOpensTheCountryUnderTheFinger() throws {
        let italy = try #require(data.country("ITA")), sanMarino = try #require(data.country("SMR")), malta = try #require(data.country("MLT"))
        #expect(GlobePick(point: italy.label, country: italy, nearbyTiny: [sanMarino]).opened == italy)
        #expect(GlobePick(point: italy.label, country: italy, nearbyTiny: [sanMarino], isCloseUp: true).opened == sanMarino)
        #expect(GlobePick(point: malta.label, country: nil, nearbyTiny: [malta]).opened == malta)
        #expect(GlobePick(point: italy.label, country: italy, nearbyTiny: [], isCloseUp: true).opened == italy)
    }

    @Test func aTapCountsForWhatTheFingerCameDownOn() async throws {
        let globe = GlobeController(data: data)
        let view = SCNView(frame: CGRect(x: 0, y: 0, width: 390, height: 844))
        globe.attach(view)
        func settle() async { try? await Task.sleep(for: .milliseconds(250)) }
        var picks: [Country?] = []
        globe.onPick = { picks.append($0.opened) }

        // From afar a small state nearby no longer takes the tap.
        for iso3 in ["ITA", "CHE"] {
            let country = try #require(data.country(iso3))
            globe.fly(to: country.label, distance: globe.maxDistance, duration: 0)
            await settle()
            globe.touchDown(at: try #require(globe.screenPoint(of: country.label)))
            globe.tap()
            #expect(picks.last??.iso3 == iso3)
        }
        // The camera moves on before the tap is certain.
        let brazil = try #require(data.country("BRA")), india = try #require(data.country("IND"))
        globe.fly(to: brazil.label, duration: 0)
        await settle()
        let finger = try #require(globe.screenPoint(of: brazil.label))
        globe.touchDown(at: finger)
        globe.fly(to: india.label, duration: 0)
        await settle()
        globe.tap()
        #expect(picks.last??.iso3 == "BRA" && picks.count == 3)
        // One touch, one answer; and none for a drag, or for a question that has gone.
        globe.tap()
        globe.touchDown(at: finger)
        globe.panBegan()
        globe.panEnded(velocity: .zero)
        globe.tap()
        globe.touchDown(at: finger)
        globe.clear()
        globe.tap()
        #expect(picks.count == 3)
        // A touch on a spinning globe only stops it.
        globe.panBegan()
        globe.panEnded(velocity: CGPoint(x: 900, y: 0))
        globe.touchDown(at: finger)
        let stopped = globe.center
        await settle()
        globe.tap()
        #expect(picks.count == 3 && globe.center == stopped)
        globe.touchDown(at: finger)
        globe.tap()
        #expect(picks.count == 4)
        // Once it has come to rest the first tap counts, also close up, where the last of a flick looks fast.
        globe.panBegan()
        globe.panEnded(velocity: CGPoint(x: 900, y: 0))
        var before = globe.center
        repeat {
            before = globe.center
            await settle()
        } while globe.center != before
        globe.pinch(scale: 1000)
        await settle()
        globe.touchDown(at: finger)
        globe.tap()
        #expect(picks.count == 5)
    }

    /// A real touch passes through the view: a thumb resting on the card below must not stop it.
    @Test func aFingerElsewhereDoesNotStopATap() async throws {
        let globe = GlobeController(data: data)
        let host = UIHostingController(rootView: GlobeView(controller: globe))
        let window = UIWindow(frame: CGRect(x: 0, y: 0, width: 390, height: 844))
        window.rootViewController = host
        window.isHidden = false
        host.view.layoutIfNeeded()
        func sceneView(in view: UIView) -> SCNView? { view as? SCNView ?? view.subviews.lazy.compactMap(sceneView).first }
        let view = try #require(sceneView(in: host.view))
        var picks: [String?] = []
        globe.onPick = { picks.append($0.opened?.iso3) }
        let brazil = try #require(data.country("BRA"))
        globe.fly(to: brazil.label, duration: 0)
        try await Task.sleep(for: .milliseconds(250))
        let point = try #require(globe.screenPoint(of: brazil.label))

        let finger = Finger(on: view, at: point), thumb = Finger(on: host.view, at: CGPoint(x: 200, y: 800))
        view.touchesBegan([finger], with: Hand([finger, thumb]))
        globe.tap()
        #expect(picks == ["BRA"])
        // A second finger on the globe itself is no tap, and leaves nothing behind for the next one.
        view.touchesBegan([finger], with: Hand([finger]))
        let second = Finger(on: view, at: point)
        view.touchesBegan([second], with: Hand([finger, second]))
        globe.tap()
        #expect(picks == ["BRA"])
    }

    @Test func labelsMakeRoomForEachOther() {
        let name = CGRect(x: 100, y: 100, width: 80, height: 16), band: ClosedRange<CGFloat> = 60...400
        func shift(_ label: CGRect, _ others: [CGRect]) -> CGFloat { LabelRoom.shift(for: label, avoiding: others, gap: 4, within: band) }
        #expect(shift(name, []) == 0 && shift(name, [name.offsetBy(dx: 0, dy: 17)]) == 0)
        // A pin right on the name: down, as both ways are equally far.
        let pin = CGRect(x: 128, y: 96, width: 24, height: 24)
        #expect(shift(name, [pin]) == 24)
        // With a second name below, up is the shorter way that touches neither.
        #expect(shift(name, [pin, name.offsetBy(dx: 20, dy: 26)]) == -24)
        // No room above: below the lowest one.
        let high = name.offsetBy(dx: 0, dy: -38)
        #expect(shift(high, [high.offsetBy(dx: 30, dy: 4)]) == 24)
    }

    @Test func theGlobeRestsBehindASheetAndWhileTheAppIsAway() async throws {
        let globe = GlobeController(data: data)
        let view = SCNView(frame: CGRect(x: 0, y: 0, width: 390, height: 844))
        globe.attach(view)
        globe.idleSpin = true
        func turns() async -> Bool {
            let before = globe.center
            try? await Task.sleep(for: .milliseconds(300))
            return globe.center != before
        }
        try await Task.sleep(for: .milliseconds(300))
        #expect(await turns())
        globe.isCovered = true
        #expect(await !turns())
        globe.isCovered = false
        globe.isActive = false
        #expect(await !turns())
        globe.isActive = true
        #expect(await turns())
        globe.isActive = false
    }

    /// Lesotho is a hole in South Africa's outline.
    @Test func aSurveyedEnclavePrintsInColour() throws {
        let lesotho = try #require(data.country("LSO")).label
        func alpha(surveyed: Set<String>) throws -> UInt8 {
            let image = try #require(GlobeArt.wash(shapes: data.shapes, surveyed: surveyed).cgImage)
            let x = Int((lesotho.lng + 180) / 360 * Double(image.width)), y = Int((90 - lesotho.lat) / 180 * Double(image.height))
            let pixel = try #require(image.cropping(to: CGRect(x: x, y: y, width: 1, height: 1)))
            var rgba = [UInt8](repeating: 0, count: 4)
            let context = try #require(CGContext(data: &rgba, width: 1, height: 1, bitsPerComponent: 8, bytesPerRow: 4,
                                                 space: CGColorSpaceCreateDeviceRGB(), bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue))
            context.draw(pixel, in: CGRect(x: 0, y: 0, width: 1, height: 1))
            return rgba[3]
        }
        #expect(try alpha(surveyed: ["LSO"]) == 0)
        #expect(try alpha(surveyed: []) > 150)
        #expect(try alpha(surveyed: ["ZAF"]) > 150)
    }
}

private final class Finger: UITouch {
    private let target: UIView
    private let point: CGPoint

    init(on target: UIView, at point: CGPoint) {
        self.target = target
        self.point = point
        super.init()
    }

    override var view: UIView? { target }
    override func location(in view: UIView?) -> CGPoint { point }
}

private final class Hand: UIEvent {
    private let fingers: Set<UITouch>

    init(_ fingers: Set<UITouch>) {
        self.fingers = fingers
        super.init()
    }

    override var allTouches: Set<UITouch>? { fingers }
    override func touches(for view: UIView) -> Set<UITouch>? { fingers.filter { $0.view === view } }
}
