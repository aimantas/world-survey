import SwiftUI

/// A country's survey card: flag, names, facts, and its neighbours as places to go next.
struct CountryCard: View {
    @Environment(AppModel.self) private var model
    let country: Country
    let select: (Country) -> Void

    var body: some View {
        let neighbours = model.data.neighbours(of: country)
        VStack(alignment: .leading, spacing: 12) {
            if model.progress.state.isSurveyed(country.iso3) {
                // The stamp stays whole: beside a short name, or below a longer one.
                ViewThatFits(in: .horizontal) {
                    HStack(alignment: .top, spacing: 12) {
                        flag
                        VStack(alignment: .leading, spacing: 2) {
                            PlaceName(country.name, style: .title3, lines: 1, minimumScale: 1)
                            longName.frame(idealWidth: 0, maxWidth: .infinity, alignment: .leading)
                        }
                        stamp
                    }
                    VStack(alignment: .leading, spacing: 8) {
                        HStack(spacing: 12) {
                            flag
                            PlaceName(country.name, style: .title3, lines: 3)
                        }
                        HStack(spacing: 12) {
                            longName.frame(maxWidth: .infinity, alignment: .leading)
                            stamp
                        }
                    }
                }
            } else {
                HStack(alignment: .top, spacing: 12) {
                    flag
                    VStack(alignment: .leading, spacing: 2) {
                        PlaceName(country.name, style: .title3)
                        longName
                    }
                }
            }
            FactsGrid(country: country, units: model.progress.units, languageName: model.data.languageName)
            VStack(alignment: .leading, spacing: 6) {
                Text(borderLabel(neighbours)).fieldLabelStyle()
                if neighbours.isEmpty {
                    Text(country.island ? (country.sovereign ? "None. It’s an island nation." : "None. It’s an island.") : "No land borders.")
                        .font(.subheadline)
                        .foregroundStyle(Theme.ink)
                } else {
                    FlowLayout(spacing: 6) {
                        ForEach(neighbours) { neighbour in
                            Button {
                                select(neighbour)
                            } label: {
                                Text(neighbour.name)
                                    .font(.footnote.weight(.semibold))
                                    .foregroundStyle(Theme.ink)
                                    .padding(.horizontal, 12)
                                    .frame(minHeight: 44)
                                    .overlay { Rectangle().strokeBorder(Theme.ink.opacity(0.6), lineWidth: 1) }
                                    .contentShape(.rect)
                            }
                            .buttonStyle(.plain)
                        }
                    }
                }
            }
            if let url = country.pageURL {
                Link(destination: url) {
                    Label("Country page", systemImage: "arrow.up.right")
                        .labelStyle(TrailingIconLabelStyle())
                        .font(.fieldLabel)
                        .textCase(.uppercase)
                        .tracking(1.1)
                        .foregroundStyle(Theme.ink)
                        .frame(minHeight: 44)
                }
            }
        }
    }

    private var flag: some View { FlagView(country: country, height: 48) }

    private var longName: some View {
        Text([country.official, country.subregion.map(model.data.subregionName)].compactMap { $0 }.joined(separator: " · "))
            .font(.note(.footnote))
            .foregroundStyle(Theme.waterInk)
            .fixedSize(horizontal: false, vertical: true)
    }

    private var stamp: some View {
        Stamp(text: String(localized: "Surveyed"), angle: -6)
            .fixedSize()
            .padding(.top, 4)
    }

    /// "Borders 3 countries and one territory", as the site counts them: states and territories apart.
    private func borderLabel(_ neighbours: [Country]) -> String {
        let states = neighbours.count { $0.sovereign }
        let territories = neighbours.count - states
        guard !neighbours.isEmpty else { return String(localized: "Borders") }
        var parts: [String] = []
        if states > 0 { parts.append(String(localized: "\(states) countries")) }
        if territories > 0 { parts.append(String(localized: "\(territories) territories")) }
        // The last argument only picks the word: French writes "Frontière" for one neighbour.
        return String(localized: "Borders \(Figures.list(parts)) \(neighbours.count)")
    }
}
