import Foundation
import simd

/// The country table, the 1:50m outlines and the field course, loaded once from the bundle, with the
/// names in the app's language.
nonisolated final class WorldData: Sendable {
    let language: AppLanguage
    /// Nil in English.
    let names: PlaceNames?
    let generated: String
    let sources: [DataSource]
    let countries: [Country]
    let sovereign: [Country]
    let byIso: [String: Country]
    let shapes: [String: [CountryPolygon]]
    let arcs: [BorderArc]
    let lessons: [Lesson]
    let lookalikes: [String: [String]]

    private struct Table: Decodable {
        let generated: String
        let sources: [DataSource]
        let countries: [Country]
    }

    private struct Course: Decodable {
        let lessons: [Lesson]
        let lookalikes: [[String]]
    }

    init(bundle: Bundle = .main, language: AppLanguage = .current) throws {
        func data(_ name: String) throws -> Data {
            guard let url = bundle.url(forResource: name, withExtension: "json") else { throw WorldDataError.missing(name) }
            return try Data(contentsOf: url)
        }
        let table = try JSONDecoder().decode(Table.self, from: data("countries"))
        let course = try JSONDecoder().decode(Course.self, from: data("course"))
        let topo = try TopoJSON(data: data("world"))
        let names = try PlaceNames.load(language, bundle: bundle)

        self.language = language
        self.names = names
        generated = table.generated
        sources = table.sources
        let all = table.countries.map { WorldData.localized($0, names) }
        countries = all
        sovereign = all.filter(\.sovereign)
        byIso = Dictionary(uniqueKeysWithValues: all.map { ($0.iso3, $0) })
        shapes = topo.shapes
        arcs = topo.arcs
        lessons = course.lessons.map { lesson in
            var lesson = lesson
            if let name = names?.lessons[lesson.slug] {
                lesson.englishName = lesson.name
                lesson.name = name
            }
            return lesson
        }

        var groups: [String: [String]] = [:]
        for group in course.lookalikes {
            for iso in group {
                var list = groups[iso] ?? []
                for other in group where other != iso && !list.contains(other) { list.append(other) }
                groups[iso] = list
            }
        }
        lookalikes = groups
    }

    func country(_ iso3: String) -> Country? { byIso[iso3] }

    /// A country with its name, capital and official name in the language of `names`. Anything the
    /// file lacks stays English.
    private static func localized(_ country: Country, _ names: PlaceNames?) -> Country {
        guard let entry = names?.countries[country.iso3] else { return country }
        var c = country
        c.englishName = country.name
        c.englishCapital = country.capital
        c.name = entry.name
        if country.capital != nil, let capital = entry.capital { c.capital = capital }
        // The official name is a phrase: where the language has none, the short name reads better than English.
        c.official = entry.official
        c.forms = entry.forms
        return c
    }

    // MARK: - Names of places other than countries

    /// "World", "Europe" … as the app's language writes them; the ids stay English everywhere else.
    /// The names are keys of the string catalog (the same as `names-<code>.json`, which a test checks),
    /// so `Text(LocalizedStringKey(region))` prints the same.
    static func regionName(_ region: String) -> String {
        String(localized: String.LocalizationValue(region))
    }

    func subregionName(_ subregion: String) -> String {
        names?.subregions[subregion] ?? subregion
    }

    func languageName(_ language: String) -> String {
        names?.languages[language] ?? language
    }

    /// Countries whose name in this language or in English contains the text, or whose capital does.
    func search(_ text: String) -> [Country] {
        let query = text.trimmingCharacters(in: .whitespaces)
        guard !query.isEmpty else { return [] }
        func has(_ s: String?) -> Bool { s?.localizedStandardContains(query) ?? false }
        func starts(_ c: Country) -> Bool {
            [c.name, c.nameEn].contains { $0.range(of: query, options: [.caseInsensitive, .diacriticInsensitive, .anchored]) != nil }
        }
        return countries
            .filter { has($0.name) || has($0.englishName) || has($0.capital) || has($0.englishCapital) }
            .sorted { a, b in
                let (sa, sb) = (starts(a), starts(b))
                return sa != sb ? sa : a.name.localizedStandardCompare(b.name) == .orderedAscending
            }
    }

    /// Which country contains this point; nil over sea.
    func country(at point: LatLng) -> Country? {
        for (iso3, polygons) in shapes {
            for polygon in polygons where polygon.contains(lng: point.lng, lat: point.lat) {
                return byIso[iso3]
            }
        }
        return nil
    }

    /// Distance from a point to the nearest outline vertex of a country. Good enough at 1:50m density.
    func distanceKm(from point: LatLng, to country: Country) -> Double {
        guard let polygons = shapes[country.iso3], !polygons.isEmpty else {
            return Geo.distanceKm(point, country.label)
        }
        var best = Double.infinity
        for polygon in polygons {
            for ring in polygon.rings {
                for p in ring {
                    best = min(best, Geo.distanceKm(point, LatLng(lat: p.y, lng: p.x)))
                }
            }
        }
        return best
    }

    func neighbours(of country: Country) -> [Country] {
        country.borders.compactMap { byIso[$0] }
    }

    func lessons(in region: String) -> [Lesson] {
        lessons.filter { $0.region == region }
    }

    static let regions = ["World", "Europe", "Asia", "Africa", "Americas", "Oceania"]
    static let courseRegions = ["Europe", "Asia", "Africa", "Americas", "Oceania"]
}
