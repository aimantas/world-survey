import Foundation

/// Higher or lower presets. `neighbours` compares only countries that share a border.
nonisolated enum HigherLowerPreset: String, CaseIterable, Codable, Identifiable, Sendable {
    case mixed, population, area, gdp, lifeExpectancy, density, neighbours

    var id: String { rawValue }

    var name: String {
        switch self {
        case .mixed: String(localized: "Mixed")
        case .population: String(localized: "Population")
        case .area: String(localized: "Area")
        case .gdp: String(localized: "Economy")
        case .lifeExpectancy: String(localized: "Life expectancy")
        case .density: String(localized: "Density")
        case .neighbours: String(localized: "Neighbours")
        }
    }

    var blurb: String {
        switch self {
        case .mixed: String(localized: "A different measure every round.")
        case .population: String(localized: "Who has more people?")
        case .area: String(localized: "Which is bigger on the ground?")
        case .gdp: String(localized: "Which has the larger GDP, in US dollars?")
        case .lifeExpectancy: String(localized: "Where do people live longer?")
        case .density: String(localized: "Where are people packed in tighter?")
        case .neighbours: String(localized: "Only countries that share a border, mixed measures.")
        }
    }

    var stat: Stat? {
        switch self {
        case .mixed, .neighbours: nil
        case .population: .population
        case .area: .area
        case .gdp: .gdp
        case .lifeExpectancy: .lifeExpectancy
        case .density: .density
        }
    }
}
