import Foundation

nonisolated enum Difficulty: String, Codable, CaseIterable, Identifiable, Sendable {
    case easy, normal, hard

    var id: String { rawValue }

    var label: String {
        switch self {
        case .easy: String(localized: "Easy")
        case .normal: String(localized: "Normal")
        case .hard: String(localized: "Hard")
        }
    }

    var note: String {
        switch self {
        case .easy: String(localized: "Well-known countries")
        case .normal: String(localized: "Adds the middle tier")
        case .hard: String(localized: "All 195")
        }
    }

    var maxTier: Int {
        switch self {
        case .easy: 1
        case .normal: 2
        case .hard: 3
        }
    }

    var harder: Difficulty? {
        switch self {
        case .easy: .normal
        case .normal: .hard
        case .hard: nil
        }
    }
}
