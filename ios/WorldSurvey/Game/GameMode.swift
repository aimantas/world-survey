import Foundation

nonisolated enum GameMode: String, Codable, CaseIterable, Identifiable, Sendable {
    case find, nameIt, flagQuiz, lookalikes, flagHunt, capitalQuiz, capitalPin
    case higherLower, streak, survival, daily, lesson, review, practice

    var id: String { rawValue }

    var name: String {
        switch self {
        case .find: String(localized: "Find it")
        case .nameIt: String(localized: "Name it")
        case .flagQuiz: String(localized: "Flag quiz")
        case .lookalikes: String(localized: "Lookalike flags")
        case .flagHunt: String(localized: "Flag hunt")
        case .capitalQuiz: String(localized: "Capital quiz")
        case .capitalPin: String(localized: "Capital pin")
        case .higherLower: String(localized: "Higher or lower")
        case .streak: String(localized: "Streak")
        case .survival: String(localized: "Survival")
        case .daily: String(localized: "Daily expedition")
        case .lesson: String(localized: "Lesson")
        case .review: String(localized: "Review")
        case .practice: String(localized: "Practice")
        }
    }

    var blurb: String {
        switch self {
        case .find: String(localized: "A country name. Find it on the globe.")
        case .nameIt: String(localized: "The globe marks a country. Say which one.")
        case .flagQuiz: String(localized: "A flag and four names. Pick the right one.")
        case .lookalikes: String(localized: "Every wrong answer is a flag that looks almost the same.")
        case .flagHunt: String(localized: "A flag. Put your finger on its country.")
        case .capitalQuiz: String(localized: "A country and four capitals. Pick the right one.")
        case .capitalPin: String(localized: "A capital city. Drop a pin as close as you can.")
        case .higherLower: String(localized: "Two countries, one number. One wrong guess ends it.")
        case .streak: String(localized: "Mixed rounds, rising multiplier, one life.")
        case .survival: String(localized: "Mixed rounds. Three misses end the run.")
        case .daily: String(localized: "Five rounds, the same for everyone today.")
        case .lesson: String(localized: "Study a few neighbours, then find and name them.")
        case .review: String(localized: "The countries you missed, spaced out so they stick.")
        case .practice: String(localized: "The countries you just missed, once more.")
        }
    }

    /// Games with lives run until the last life is lost.
    var lifeCount: Int? {
        switch self {
        case .higherLower, .streak: 1
        case .survival: 3
        default: nil
        }
    }

    var endless: Bool { lifeCount != nil }
    var isMixedRun: Bool { self == .streak || self == .survival }

    /// Rounds are handed to the game instead of drawn from a pool.
    var scripted: Bool { self == .daily || self == .lesson || self == .review || self == .practice }

    var usesRegion: Bool { !scripted && self != .lookalikes }
    var usesDifficulty: Bool { !scripted && self != .lookalikes }

    var defaultRounds: Int { 10 }

    /// The round kind for pool-drawn modes.
    var kind: RoundKind? {
        switch self {
        case .find: .find
        case .nameIt: .nameIt
        case .flagQuiz, .lookalikes: .flagQuiz
        case .flagHunt: .flagHunt
        case .capitalQuiz: .capitalQuiz
        case .capitalPin: .capitalPin
        case .higherLower: .higherLower
        case .streak, .survival, .daily, .lesson, .review, .practice: nil
        }
    }
}
