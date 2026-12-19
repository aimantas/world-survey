import Foundation
import Testing
@testable import WorldSurvey

/// What a player has done must outlive every update, and the review schedule must follow the calendar.
@MainActor
struct SavedProgressTests {
    /// A record as version 1.1.1 wrote it.
    private static let saved = #"""
    {"bestStreak":14,"course":{"baltic-states":{"done":818913600,"right":5,"runs":2,"total":6}},"created":815544000,"daily":{"2026-12-15":{"grades":["perfect","close","far","miss","perfect"],"number":43,"score":4310}},"days":{"2026-12-14":2,"2026-12-15":1},"mastery":{"BRA":2,"KEN":3,"LTU":1,"PER":0},"medals":{"first":815544000,"streak5":819000000},"records":{"find:Europe:easy":10508,"streak":6120,"survival:World:hard":23},"seen":{"BRA":{"last":818222400,"right":3,"wrong":2},"KEN":{"last":819000000,"right":6,"wrong":1},"LTU":{"last":818913600,"right":1,"wrong":0},"PER":{"last":818996400,"right":0,"wrong":2}},"settings":{"autoNext":false,"difficulty":"normal","haptics":true,"region":"Africa","sound":false,"units":"mi"},"stats":{"answers":74,"correct":51,"fastestMs":1240.5,"games":9},"version":1,"visited":["FRA","JPN"]}
    """#
    private static let day: TimeInterval = 86400
    private let start = Date(timeIntervalSince1970: 1_800_000_000)
    private let defaults: UserDefaults

    init() throws {
        defaults = try #require(UserDefaults(suiteName: "saved-\(UUID().uuidString)"))
    }

    private func load(_ data: Data) -> ProgressStore {
        defaults.set(data, forKey: "t")
        return ProgressStore(defaults: defaults, key: "t")
    }

    private var copies: [String] {
        defaults.dictionaryRepresentation().keys.filter { $0.hasPrefix("t:unreadable:") }
    }

    // MARK: - Saves

    @Test func aSaveFromTheLastVersionLoadsInFull() {
        let state = load(Data(Self.saved.utf8)).state
        #expect(state.mastery == ["KEN": 3, "PER": 0, "LTU": 1, "BRA": 2])
        #expect(state.seen["KEN"] == .init(right: 6, wrong: 1, last: Date(timeIntervalSinceReferenceDate: 819_000_000)))
        #expect(state.seen.count == 4)
        #expect(state.surveyedCodes == ["KEN", "LTU", "BRA"])
        #expect(state.records == ["find:Europe:easy": 10508, "survival:World:hard": 23, "streak": 6120])
        #expect(state.bestStreak == 14)
        #expect(state.daily == ["2026-12-15": .init(score: 4310, grades: [.perfect, .close, .far, .miss, .perfect], number: 43)])
        #expect(state.medals.keys.sorted() == ["first", "streak5"])
        #expect(state.visited == ["FRA", "JPN"])
        #expect(state.days == ["2026-12-14": 2, "2026-12-15": 1])
        #expect(state.course["baltic-states"] == .init(done: Date(timeIntervalSinceReferenceDate: 818_913_600), right: 5, total: 6, runs: 2))
        #expect(state.stats == .init(games: 9, answers: 74, correct: 51, fastestMs: 1240.5))
        #expect(state.settings == .init(sound: false, haptics: true, difficulty: .normal, region: "Africa", units: .mi, autoNext: false))
        #expect(state.recall.isEmpty && state.dailyAttempt == nil)
        #expect(copies.isEmpty)
    }

    @Test func aSaveWithoutOneKeyStillLoads() throws {
        let full = try #require(JSONSerialization.jsonObject(with: Data(Self.saved.utf8)) as? [String: Any])
        func check(_ save: [String: Any], without key: String) throws {
            let state = load(try JSONSerialization.data(withJSONObject: save)).state
            #expect(key == "records" ? state.bestStreak == 14 : state.records["streak"] == 6120, "without \(key)")
            #expect(copies.isEmpty, "without \(key)")
        }
        for key in full.keys {
            var save = full
            save[key] = nil
            try check(save, without: key)
        }
        for (group, entry) in [("seen", "KEN"), ("daily", "2026-12-15"), ("course", "baltic-states")] {
            let entries = try #require(full[group] as? [String: [String: Any]])
            for key in try #require(entries[entry]).keys {
                var save = full, changed = entries
                changed[entry]?[key] = nil
                save[group] = changed
                try check(save, without: "\(group).\(key)")
            }
        }
        let stats = try #require(full["stats"] as? [String: Any])
        for key in stats.keys {
            var save = full, changed = stats
            changed[key] = nil
            save["stats"] = changed
            try check(save, without: "stats.\(key)")
        }
    }

    @Test func theStoreScreenshotSaveLoads() throws {
        let url = URL(filePath: #filePath).deletingLastPathComponent().deletingLastPathComponent().appending(path: "AppStore/store-progress.json")
        #expect(load(try Data(contentsOf: url)).state.stats.answers == 60)
        #expect(copies.isEmpty)
    }

    @Test func anUnknownSettingFallsBackOnItsOwn() {
        let state = load(Data(Self.saved.replacing(#""difficulty":"normal""#, with: #""difficulty":"expert""#).utf8)).state
        #expect(state.settings.difficulty == .easy)
        #expect(state.settings.region == "Africa" && state.settings.units == .mi)
        #expect(state.surveyedCount == 3)
    }

    @Test func anUnreadableSaveIsKeptUntilAReset() throws {
        let garbage = Data("{\"version\":1,\"mastery\":".utf8)
        let store = load(garbage)
        #expect(store.state.surveyedCount == 0)
        store.answer(iso3: "KEN", correct: true, ms: 900, kind: .find)
        #expect(defaults.data(forKey: "t") != garbage)
        #expect(copies.count == 1)
        #expect(defaults.data(forKey: try #require(copies.first)) == garbage)
        // A second unreadable record gets a place of its own, even within the same second.
        let other = Data("no JSON at all".utf8)
        _ = load(other)
        #expect(Set(copies.compactMap { defaults.data(forKey: $0) }) == [garbage, other])
        store.reset()
        #expect(copies.isEmpty)
    }

    // MARK: - Review steps

    @Test func stepsFollowTheCalendar() {
        let store = ProgressStore(defaults: defaults, key: "t")
        let kenya = Country.stub("KEN")
        func answer(_ correct: Bool, after seconds: TimeInterval) {
            store.answer(iso3: "KEN", correct: correct, ms: nil, kind: .find, now: start + seconds)
        }
        func isDue(after seconds: TimeInterval) -> Bool { !store.due(in: [kenya], now: start + seconds).isEmpty }

        answer(true, after: 0)
        answer(true, after: 60)
        #expect(store.state.mastery["KEN"] == 1)
        #expect(!isDue(after: Self.day - 1) && isDue(after: Self.day))
        // Practising early neither advances nor postpones the review.
        answer(true, after: 20 * 3600)
        #expect(store.state.mastery["KEN"] == 1 && isDue(after: Self.day))
        answer(true, after: Self.day)
        #expect(store.state.mastery["KEN"] == 2)
        #expect(!isDue(after: 4 * Self.day - 1) && isDue(after: 4 * Self.day))
        answer(true, after: 4 * Self.day)
        #expect(store.state.mastery["KEN"] == 3)
        #expect(!isDue(after: 18 * Self.day - 1) && isDue(after: 18 * Self.day))
        // Forgotten at the top step: back in ten minutes, and still on the map.
        answer(false, after: 18 * Self.day)
        #expect(store.state.mastery["KEN"] == 0 && store.state.isSurveyed("KEN"))
        #expect(!isDue(after: 18 * Self.day + 599) && isDue(after: 18 * Self.day + 600))
    }

    @Test func aReviewKeepsRoomForTwoWeekCountries() {
        func review(weak: Int, known: Int) -> [Int] {
            let store = ProgressStore(defaults: defaults, key: "t-\(weak)-\(known)")
            let weakCodes = (0..<weak).map { "W\($0)" }, knownCodes = (0..<known).map { "K\($0)" }
            for code in weakCodes { store.answer(iso3: code, correct: false, ms: nil, kind: .find, now: start) }
            for (i, code) in knownCodes.enumerated() {
                for back in [40.0, 39, 36] { store.answer(iso3: code, correct: true, ms: nil, kind: .find, now: start - (back + Double(i)) * Self.day) }
            }
            let set = store.reviewSet(in: (weakCodes + knownCodes).map { Country.stub($0) }, now: start + 700)
            let twoWeeks = set.filter { $0.mastery == 3 }
            // The longest overdue come first.
            #expect(twoWeeks.map(\.iso3) == knownCodes.reversed().prefix(twoWeeks.count).map { $0 })
            return [set.count - twoWeeks.count, twoWeeks.count]
        }
        #expect(review(weak: 12, known: 5) == [7, 3])
        #expect(review(weak: 2, known: 2) == [2, 2])
        #expect(review(weak: 4, known: 12) == [4, 6])
        #expect(review(weak: 12, known: 1) == [9, 1])
    }

    // MARK: - Recall after two weeks

    @Test func theFirstAnswerAfterTwoWeeksIsRecorded() throws {
        let store = load(Data(Self.saved.utf8))
        let last = try #require(store.state.seen["KEN"]?.last)
        store.answer(iso3: "FRA", correct: true, ms: nil, kind: .find, now: last)
        store.answer(iso3: "KEN", correct: true, ms: nil, kind: .nameIt, now: last + 13 * Self.day)
        #expect(store.state.recall.isEmpty)
        let again = last + 27 * Self.day
        store.answer(iso3: "KEN", correct: false, ms: nil, kind: .flagQuiz, now: again)
        store.answer(iso3: "KEN", correct: true, ms: nil, kind: .find, now: again + 60)
        let entry = ProgressState.Recall(iso3: "KEN", date: again, gap: 14 * Self.day, correct: false, kind: .flagQuiz)
        #expect(store.state.recall == [entry])
        #expect(ProgressStore(defaults: defaults, key: "t").state.recall == [entry])
        store.reset()
        #expect(store.state.recall.isEmpty)
    }
}
