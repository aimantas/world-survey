import Foundation
import Observation

/// The game tiles on the Play tab. Survival, Flags, Capitals and Higher or lower hold several games and open a picker.
enum ModeGroup: String, CaseIterable, Identifiable {
    case survival, find, nameIt, capitals, flags, higherLower

    var id: String { rawValue }

    var symbol: String {
        switch self {
        case .find: "scope"
        case .nameIt: "questionmark.bubble"
        case .capitals: "building.columns"
        case .flags: "flag"
        case .higherLower: "arrow.up.arrow.down"
        case .survival: "heart.fill"
        }
    }

    /// Two short lines for a half-width tile.
    var tileBlurb: String {
        switch self {
        case .find: String(localized: "Tap the named country on the globe.")
        case .nameIt: String(localized: "The globe marks a country. Name it.")
        case .capitals: String(localized: "Pick the capital, or pin it on the map.")
        case .flags: String(localized: "Name the flag, beat lookalikes, find its home.")
        case .higherLower: String(localized: "Which has more people, land or money?")
        case .survival: String(localized: "Mixed rounds with 1 or 3 lives.")
        }
    }

    /// How many games the tile holds, when it opens a picker.
    var choices: Int {
        self == .higherLower ? HigherLowerPreset.allCases.count : modes.count
    }

    var name: String {
        switch self {
        case .find: String(localized: "Find it")
        case .nameIt: String(localized: "Name it")
        case .capitals: String(localized: "Capitals")
        case .flags: String(localized: "Flags")
        case .higherLower: String(localized: "Higher or lower")
        case .survival: GameMode.survival.name
        }
    }

    var blurb: String {
        switch self {
        case .find: GameMode.find.blurb
        case .nameIt: GameMode.nameIt.blurb
        case .capitals: String(localized: "Pick the capital from four, or drop a pin on it.")
        case .flags: String(localized: "Flag quiz, lookalikes, or find the flag on the globe.")
        case .higherLower: String(localized: "Population, area, GDP, life expectancy, density or neighbours.")
        case .survival: tileBlurb
        }
    }

    var modes: [GameMode] {
        switch self {
        case .find: [.find]
        case .nameIt: [.nameIt]
        case .capitals: [.capitalQuiz, .capitalPin]
        case .flags: [.flagQuiz, .lookalikes, .flagHunt]
        case .higherLower: [.higherLower]
        case .survival: [.survival, .streak]
        }
    }
}
