import Foundation

/// The measures Higher or lower compares. Density is derived; the rest come from the table.
nonisolated enum Stat: String, CaseIterable, Codable, Sendable {
    case population, area, gdp, lifeExpectancy, density

    /// The measure's name, as the site's `stat.<id>.label`.
    var label: String {
        switch self {
        case .population: String(localized: "Population")
        case .area: String(localized: "Area")
        case .gdp: String(localized: "GDP")
        case .lifeExpectancy: String(localized: "Life expectancy")
        case .density: String(localized: "People per km²")
        }
    }

    func value(_ c: Country) -> Double? {
        switch self {
        case .population: c.population
        case .area: c.area
        case .gdp: c.gdp
        case .lifeExpectancy: c.lifeExpectancy
        case .density:
            if let p = c.population, let a = c.area, a > 0 { p / a } else { nil }
        }
    }

    func year(_ c: Country) -> Int? {
        switch self {
        case .population, .density: c.populationYear
        case .area: nil
        case .gdp: c.gdpYear
        case .lifeExpectancy: c.lifeExpectancyYear
        }
    }

    func format(_ v: Double) -> String {
        switch self {
        case .population: Figures.compact(v)
        case .area: String(localized: "\(Figures.compact(v)) km²")
        case .gdp: String(localized: "$\(Figures.compact(v))")
        case .lifeExpectancy: String(localized: "\(Figures.decimal(v)) years")
        case .density:
            String(localized: "\(v < 10 ? Figures.decimal(v) : Int(v.rounded()).formatted()) per km²")
        }
    }
}
