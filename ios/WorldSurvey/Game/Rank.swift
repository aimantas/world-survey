import Foundation

nonisolated enum Rank: Int, CaseIterable, Sendable {
    case apprentice, fieldAssistant, surveyor, seniorSurveyor, chiefCartographer

    var name: String {
        switch self {
        case .apprentice: String(localized: "Apprentice")
        case .fieldAssistant: String(localized: "Field assistant")
        case .surveyor: String(localized: "Surveyor")
        case .seniorSurveyor: String(localized: "Senior surveyor")
        case .chiefCartographer: String(localized: "Chief cartographer")
        }
    }

    /// Endless modes rank by correct answers before running out of lives.
    static func forRun(_ correctCount: Int) -> Rank {
        Rank(rawValue: [3, 8, 15, 25].count { correctCount >= $0 }) ?? .apprentice
    }

    static func forAccuracy(_ accuracy: Double) -> Rank {
        Rank(rawValue: [0.4, 0.6, 0.8, 1.0].count { accuracy >= $0 }) ?? .apprentice
    }
}
