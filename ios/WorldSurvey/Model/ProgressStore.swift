import Foundation
import Observation

/// Owns the saved progress. No account and no server: the record lives in UserDefaults.
@Observable
final class ProgressStore {
    struct AnswerOutcome {
        let newlySurveyed: Bool
        let before: Int
        let after: Int
    }

    struct DueCountry: Sendable {
        let iso3: String
        let mastery: Int
        let overdue: TimeInterval
    }

    private(set) var state: ProgressState

    @ObservationIgnored private let defaults: UserDefaults
    @ObservationIgnored private let key: String

    init(defaults: UserDefaults = .standard, key: String = "world-survey:v1") {
        self.defaults = defaults
        self.key = key
        let data = defaults.data(forKey: key)
        if let data, let saved = try? JSONDecoder().decode(ProgressState.self, from: data) {
            state = saved
        } else {
            state = ProgressState()
            if let data { keepUnreadable(data) }
        }
    }

    /// The next save replaces the record, so one that cannot be read is put aside first.
    private func keepUnreadable(_ data: Data) {
        guard !unreadableKeys.contains(where: { defaults.data(forKey: $0) == data }) else { return }
        var copy = "\(key):unreadable:\(Date.now.formatted(.iso8601))"
        while defaults.object(forKey: copy) != nil { copy += "+" }
        defaults.set(data, forKey: copy)
    }

    private var unreadableKeys: [String] {
        defaults.dictionaryRepresentation().keys.filter { $0.hasPrefix("\(key):unreadable:") }
    }

    private func save() {
        guard let data = try? JSONEncoder().encode(state) else { return }
        defaults.set(data, forKey: key)
    }

    var settings: ProgressState.Settings {
        get { state.settings }
        set {
            state.settings = newValue
            save()
        }
    }

    var units: DistanceUnit { state.settings.units ?? .deviceDefault }

    private static let day: TimeInterval = 86400
    /// How long each review step lasts: ten minutes after a miss, then one day, three days, two weeks.
    private static let stepWaits: [TimeInterval] = [600, day, 3 * day, 14 * day]
    /// An answer after a gap this long says whether the country was remembered.
    private static let recallGap = 14 * day

    /// Record one answer. A miss starts the review steps over. A right answer moves one step up once the
    /// current step's wait has passed; practising earlier neither advances nor postpones the review.
    @discardableResult
    func answer(iso3: String, correct: Bool, ms: Double?, kind: RoundKind, now: Date = .now) -> AnswerOutcome {
        let newlySurveyed = correct && !state.isSurveyed(iso3)
        let before = min(3, max(0, state.mastery[iso3] ?? 0))
        if let last = state.seen[iso3]?.last, last > .distantPast {
            let gap = now.timeIntervalSince(last)
            if gap >= Self.recallGap {
                state.recall.append(.init(iso3: iso3, date: now, gap: gap, correct: correct, kind: kind))
            }
        }
        // A mastery-only save still proves at least one previous correct answer.
        var seen = state.seen[iso3] ?? ProgressState.Seen(right: before > 0 ? 1 : 0)
        // A step cannot have begun in the future: the phone's clock was moved back.
        let began = min(seen.stepBegan, now)
        let waited = now.timeIntervalSince(began) >= Self.stepWaits[before]
        let after = !correct ? 0 : before == 0 ? 1 : waited ? min(3, before + 1) : before
        seen.stepAt = !correct || before == 0 || waited ? now : began
        if correct { seen.right += 1 } else { seen.wrong += 1 }
        seen.last = now
        state.seen[iso3] = seen
        state.mastery[iso3] = after
        state.stats.answers += 1
        if correct {
            state.stats.correct += 1
            if let ms, state.stats.fastestMs.map({ ms < $0 }) ?? true { state.stats.fastestMs = ms }
        }
        save()
        return AnswerOutcome(newlySurveyed: newlySurveyed, before: before, after: after)
    }

    /// `recordKey` nil: a lesson or review, which counts as a game played but keeps no high score.
    @discardableResult
    func finishGame(recordKey: String?, score: Int, bestStreak: Int, now: Date = .now) -> (isRecord: Bool, previous: Int) {
        state.stats.games += 1
        state.days[DayStreak.key(now), default: 0] += 1
        let previous = recordKey.flatMap { state.records[$0] } ?? 0
        let isRecord = recordKey != nil && score > previous
        if isRecord, let recordKey { state.records[recordKey] = score }
        state.bestStreak = max(state.bestStreak, bestStreak)
        save()
        return (isRecord, previous)
    }

    func saveDaily(date: String, entry: ProgressState.DailyEntry) {
        state.daily[date] = entry
        state.dailyAttempt = nil
        save()
    }

    /// Kept after every answer of the daily, so it can be continued.
    func saveDailyAttempt(_ attempt: ProgressState.DailyAttempt) {
        state.dailyAttempt = attempt
        save()
    }

    /// Keeps the better of the two results for a lesson. Returns true on the first completion.
    @discardableResult
    func finishLesson(slug: String, right: Int, total: Int, now: Date = .now) -> Bool {
        let previous = state.course[slug]
        let ratio = total > 0 ? Double(right) / Double(total) : 0
        let previousRatio = previous.map { $0.total > 0 ? Double($0.right) / Double($0.total) : 0 } ?? -1
        let better = ratio >= previousRatio
        state.course[slug] = ProgressState.LessonRecord(
            done: previous?.done ?? now,
            right: better ? right : previous?.right ?? right,
            total: better ? total : previous?.total ?? total,
            runs: (previous?.runs ?? 0) + 1
        )
        save()
        return previous == nil
    }

    var streak: DayStreak { DayStreak(days: state.days) }

    /// Review schedule: a country comes back sooner the less you know it, counted from when its step began.
    func due(in countries: [Country], now: Date = .now) -> [DueCountry] {
        var out: [DueCountry] = []
        for c in countries {
            guard let seen = state.seen[c.iso3] else { continue }
            let mastery = min(3, max(0, state.mastery[c.iso3] ?? 0))
            let overdue = now.timeIntervalSince(seen.stepBegan) - Self.stepWaits[mastery]
            if overdue >= 0 { out.append(DueCountry(iso3: c.iso3, mastery: mastery, overdue: overdue)) }
        }
        return out.sorted { a, b in a.mastery != b.mastery ? a.mastery < b.mastery : a.overdue > b.overdue }
    }

    /// The countries of one review: least known first, with up to three places kept for the two-week
    /// ones, which a long list of weak countries would otherwise crowd out.
    func reviewSet(in countries: [Country], limit: Int = 10, now: Date = .now) -> [DueCountry] {
        let due = due(in: countries, now: now)
        let weak = due.filter { $0.mastery < 3 }
        let known = due.filter { $0.mastery == 3 }
        let places = min(known.count, max(min(3, limit), limit - weak.count))
        return Array(weak.prefix(limit - places) + known.prefix(places))
    }

    func visit(_ iso3: String) {
        guard !state.visited.contains(iso3) else { return }
        state.visited.insert(iso3)
        save()
    }

    /// Returns true when the medal is newly unlocked.
    func unlock(_ id: String, now: Date = .now) -> Bool {
        guard state.medals[id] == nil else { return false }
        state.medals[id] = now
        save()
        return true
    }

    /// Erases everything but the settings, unreadable saves included.
    func reset() {
        for copy in unreadableKeys { defaults.removeObject(forKey: copy) }
        let settings = state.settings
        state = ProgressState()
        state.settings = settings
        save()
    }
}
