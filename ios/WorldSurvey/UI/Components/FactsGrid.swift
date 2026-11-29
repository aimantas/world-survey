import SwiftUI

/// The survey card's fact list. Every number names its year; unknown values print as a dash.
struct FactsGrid: View {
    let country: Country
    var units = DistanceUnit.km
    /// Language names in the app's language; English as they are in the table.
    var languageName: (String) -> String = { $0 }
    /// The short list for the reveal card; the atlas shows everything.
    var compact = false

    private struct Fact: Identifiable {
        let label: String
        let value: String
        var note: String?
        var numeric = true
        var id: String { label }
    }

    /// The site's fact list (src/ui/facts.js): capital, population, area and life expectancy, then GDP and
    /// up to three languages where the table has them. A missing value is a dash, never zero.
    private var facts: [Fact] {
        var list: [Fact] = [
            Fact(label: String(localized: "Capital"), value: country.capital ?? "—", numeric: false),
            Fact(label: String(localized: "Population"), value: country.population.map(Figures.compact) ?? "—", note: worldBank(country.populationYear)),
            Fact(label: String(localized: "Area"), value: country.area.map { Figures.area(km2: $0, units: units) } ?? "—"),
            Fact(label: String(localized: "Life expectancy"), value: country.lifeExpectancy.map { String(localized: "\(Figures.decimal($0)) years") } ?? "—", note: worldBank(country.lifeExpectancyYear)),
        ]
        guard !compact else { return list }
        if let gdp = country.gdp {
            list.append(Fact(label: String(localized: "GDP"), value: String(localized: "$\(Figures.compact(gdp))"), note: worldBank(country.gdpYear)))
        }
        if let languages = country.languages, !languages.isEmpty {
            list.append(Fact(label: String(localized: "Languages"), value: Figures.list(languages.prefix(3).map(languageName)), numeric: false))
        }
        return list
    }

    private func worldBank(_ year: Int?) -> String? {
        year.map(Figures.worldBank)
    }

    @Environment(\.dynamicTypeSize) private var typeSize

    private var columns: [GridItem] {
        // One column at accessibility sizes: two would wrap every value.
        let column = GridItem(.flexible(), spacing: 14, alignment: .topLeading)
        return typeSize.isAccessibilitySize ? [column] : [column, column]
    }

    var body: some View {
        LazyVGrid(columns: columns, alignment: .leading, spacing: 10) {
            ForEach(facts) { fact in
                VStack(alignment: .leading, spacing: 2) {
                    Text(fact.label)
                        .fieldLabelStyle()
                    Text(fact.value)
                        .font(fact.numeric ? .measure(.subheadline) : .subheadline)
                        .foregroundStyle(Theme.ink)
                    if let note = fact.note {
                        Text(note)
                            .font(.note(.caption))
                            .foregroundStyle(Theme.ink3)
                    }
                }
                .frame(maxWidth: .infinity, alignment: .leading)
                .padding(.top, 8)
                .overlay(alignment: .top) { Rectangle().fill(Theme.hair).frame(height: 1) }
                .accessibilityElement(children: .combine)
            }
        }
    }
}
