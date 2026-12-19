import Foundation

/// Everything the player has done, saved as one versioned record on the device.
nonisolated struct ProgressState: Codable, Sendable, Equatable {
    struct Seen: Codable, Sendable, Equatable {
        var right = 0
        var wrong = 0
        var last = Date.distantPast
        /// When the current review step began; saves from before it existed count from `last`.
        var stepAt: Date?
        var stepBegan: Date { stepAt ?? last }
    }

    struct DailyEntry: Codable, Sendable, Equatable {
        var score: Int
        var grades: [Grade]
        var number: Int
    }

    /// Today's expedition while it is under way, so leaving it loses no answer.
    struct DailyAttempt: Codable, Sendable, Equatable {
        struct Answer: Codable, Sendable, Equatable {
            var correct: Bool
            var points: Int
            var grade: Grade
            var ms: Double
            var km: Double?
            /// iso3 of the country picked
            var picked: String?
            var guess: LatLng?
            var timeBonus: Int
            var newlySurveyed: Bool
        }

        /// UTC "YYYY-MM-DD"
        var date: String
        var answers: [Answer]
    }

    /// One answer to a country not asked for two weeks or more.
    struct Recall: Codable, Sendable, Equatable {
        var iso3: String
        var date: Date
        /// Seconds since the answer before it
        var gap: TimeInterval
        var correct: Bool
        var kind: RoundKind
    }

    struct LessonRecord: Codable, Sendable, Equatable {
        var done: Date
        var right: Int
        var total: Int
        var runs: Int
    }

    struct Stats: Codable, Sendable, Equatable {
        var games = 0
        var answers = 0
        var correct = 0
        var fastestMs: Double?
    }

    struct Settings: Codable, Sendable, Equatable {
        var sound = true
        var haptics = true
        var difficulty = Difficulty.easy
        var region = "World"
        var units: DistanceUnit?
        /// After an answer, move on to the next country by itself.
        var autoNext = true
    }

    var version = 1
    var created = Date.now
    /// iso3 -> 0...3
    var mastery: [String: Int] = [:]
    var seen: [String: Seen] = [:]
    /// record key -> best score
    var records: [String: Int] = [:]
    var bestStreak = 0
    /// UTC "YYYY-MM-DD" -> result
    var daily: [String: DailyEntry] = [:]
    var dailyAttempt: DailyAttempt?
    /// medal id -> date unlocked
    var medals: [String: Date] = [:]
    /// Countries opened in the atlas.
    var visited: Set<String> = []
    /// Local "YYYY-MM-DD" -> games finished that day
    var days: [String: Int] = [:]
    /// lesson slug -> record
    var course: [String: LessonRecord] = [:]
    /// What was still known after a long gap, oldest first. Kept on the device for a later recall score.
    var recall: [Recall] = []
    var stats = Stats()
    var settings = Settings()

    // Mastery can fall to zero, but a first correct answer earns a permanent map color.
    // Read the history already present in v1 saves, including earlier lost colors.
    var surveyedCodes: Set<String> {
        Set(mastery.filter { $0.value > 0 }.keys).union(seen.filter { $0.value.right > 0 }.keys)
    }

    var surveyedCount: Int { surveyedCodes.count }

    func isSurveyed(_ iso3: String) -> Bool {
        (mastery[iso3] ?? 0) > 0 || (seen[iso3]?.right ?? 0) > 0
    }

    func surveyed(in countries: [Country]) -> Int {
        countries.count { isSurveyed($0.iso3) }
    }
}

// MARK: - Reading saves of any version

// A save made by another version can miss keys. Each takes its default instead of failing the whole
// record, so a new saved field needs a line here too.

private nonisolated extension KeyedDecodingContainer {
    func value<T: Decodable>(_ key: Key, _ fallback: T) throws -> T {
        try decodeIfPresent(T.self, forKey: key) ?? fallback
    }
}

nonisolated extension ProgressState {
    init(from decoder: Decoder) throws {
        self.init()
        let c = try decoder.container(keyedBy: CodingKeys.self)
        version = try c.value(.version, version)
        created = try c.value(.created, created)
        mastery = try c.value(.mastery, mastery)
        seen = try c.value(.seen, seen)
        records = try c.value(.records, records)
        bestStreak = try c.value(.bestStreak, bestStreak)
        daily = try c.value(.daily, daily)
        // Five answers of one day are not worth the rest of the record.
        dailyAttempt = try? c.decodeIfPresent(DailyAttempt.self, forKey: .dailyAttempt)
        medals = try c.value(.medals, medals)
        visited = try c.value(.visited, visited)
        days = try c.value(.days, days)
        course = try c.value(.course, course)
        recall = try c.value(.recall, recall)
        stats = try c.value(.stats, stats)
        settings = try c.value(.settings, settings)
    }
}

nonisolated extension ProgressState.Seen {
    init(from decoder: Decoder) throws {
        self.init()
        let c = try decoder.container(keyedBy: CodingKeys.self)
        right = try c.value(.right, right)
        wrong = try c.value(.wrong, wrong)
        last = try c.value(.last, last)
        stepAt = try c.decodeIfPresent(Date.self, forKey: .stepAt)
    }
}

nonisolated extension ProgressState.DailyEntry {
    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        self.init(score: try c.value(.score, 0), grades: try c.value(.grades, []), number: try c.value(.number, 0))
    }
}

nonisolated extension ProgressState.LessonRecord {
    init(from decoder: Decoder) throws {
        let c = try decoder.container(keyedBy: CodingKeys.self)
        self.init(done: try c.value(.done, .distantPast), right: try c.value(.right, 0), total: try c.value(.total, 0), runs: try c.value(.runs, 1))
    }
}

nonisolated extension ProgressState.Stats {
    init(from decoder: Decoder) throws {
        self.init()
        let c = try decoder.container(keyedBy: CodingKeys.self)
        games = try c.value(.games, games)
        answers = try c.value(.answers, answers)
        correct = try c.value(.correct, correct)
        fastestMs = try c.decodeIfPresent(Double.self, forKey: .fastestMs)
    }
}

nonisolated extension ProgressState.Settings {
    /// One setting this version does not know (a new level, say) falls back on its own.
    init(from decoder: Decoder) throws {
        self.init()
        let c = try decoder.container(keyedBy: CodingKeys.self)
        func value<T: Decodable>(_ key: CodingKeys, _ fallback: T) -> T {
            (try? c.decodeIfPresent(T.self, forKey: key)) ?? fallback
        }
        sound = value(.sound, sound)
        haptics = value(.haptics, haptics)
        difficulty = value(.difficulty, difficulty)
        region = value(.region, region)
        units = try? c.decodeIfPresent(DistanceUnit.self, forKey: .units)
        autoNext = value(.autoNext, autoNext)
    }
}
