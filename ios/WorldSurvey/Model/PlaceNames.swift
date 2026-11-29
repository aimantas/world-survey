import Foundation

/// The languages of the game: the site's five, and Lithuanian. The app's language is the one iOS chose
/// for it from the localizations in the bundle (the device's preferred languages, or the app's own
/// language in the Settings app), so the interface text and the place names always agree.
///
/// iOS only offers a language whose `.lproj` is in the bundle, and the build writes one for each
/// language of `Localizable.xcstrings`: Lithuanian shows once the catalog has its column.
nonisolated enum AppLanguage: String, CaseIterable, Sendable {
    case en, de, es, pt, fr, lt

    /// The language the running app shows. A language the app does not have falls back to English.
    static let current: AppLanguage = from(localization: Bundle.main.preferredLocalizations.first ?? "en")

    /// "pt-BR" -> .pt, "de" -> .de, "lt" -> .lt; anything else is English.
    static func from(localization: String) -> AppLanguage {
        let code = localization.split(whereSeparator: { $0 == "-" || $0 == "_" }).first.map(String.init) ?? "en"
        return AppLanguage(rawValue: code.lowercased()) ?? .en
    }

    /// The `.lproj` the bundle holds for it. Portuguese is Brazilian, as on the site.
    var localization: String { self == .pt ? "pt-BR" : rawValue }

    /// The prefix of the site's pages in this language: "" for English, "de/" … "lt/".
    var sitePath: String { self == .en ? "" : "\(rawValue)/" }

    /// The app's pages on the site in this language: `appPage("privacy/")` is
    /// https://geography.aimantas.com/de/app/privacy/ in German and …/app/privacy/ in English. Use it on
    /// `current`, the language the app runs in, so the page matches the interface.
    func appPage(_ path: String = "") -> URL? {
        URL(string: "https://geography.aimantas.com/\(sitePath)app/\(path)")
    }

    /// Languages whose `names-<code>.json` may be missing from the bundle: the app then prints the English
    /// country, capital, region and language names inside the translated interface. Lithuanian until the
    /// site's `data/names.json` has it; `tools/build-names.mjs` skips a language the site does not have yet.
    /// Every other language must ship its file (`LocalizationTests` checks it).
    var namesMayBeMissing: Bool { self == .lt }
}

/// The forms of a country's name that a sentence needs, from the site's grammar modules
/// (`src/i18n/grammar/<code>.js`). The declined name inside each form is marked U+0001 … U+0002 so
/// the answer card can set it in bold. Not every language has every form, and a language without a
/// grammar module (Lithuanian, for now) has none: its sentences are built so the name needs no case.
nonisolated struct NameForms: Codable, Hashable, Sendable {
    /// As subject: "die Schweiz", "la Suisse", "el Reino Unido", "o Brasil".
    let nom: String
    /// German accusative: "den Iran".
    let acc: String?
    /// After "of": "der Schweiz", "de la Suisse", "del Reino Unido", "do Brasil".
    let of: String
    /// "in der Schweiz", "en Suisse", "en el Reino Unido", "no Brasil".
    let `in`: String
    /// French, the second half of a comparison: "que la Suisse", "qu’Israël".
    let than: String?
    /// The verb takes the plural: die USA haben, los Estados Unidos tienen.
    let pl: Bool
    /// Portuguese capital with its article and after "de": "o Cairo", "do Cairo".
    let cnom: String?
    let cof: String?
}

/// `names-<code>.json`: what the app prints in one language other than English. Built by
/// `tools/build-names.mjs` from the site's `data/names.json` and its catalogs.
nonisolated struct PlaceNames: Decodable, Sendable {
    struct Entry: Decodable, Sendable {
        let name: String
        let capital: String?
        let official: String?
        /// Nil where the site has no grammar module for the language.
        let forms: NameForms?
    }

    let locale: String
    let generated: String
    let countries: [String: Entry]
    let regions: [String: String]
    let subregions: [String: String]
    let languages: [String: String]
    let lessons: [String: String]

    /// Nil for English, which needs no file, and for a language whose file is not in the bundle: the
    /// app then prints English names rather than stopping (see `AppLanguage.namesMayBeMissing`). A file
    /// that is there but does not read is still an error.
    static func load(_ language: AppLanguage, bundle: Bundle = .main) throws -> PlaceNames? {
        guard language != .en, let url = url(language, bundle: bundle) else { return nil }
        return try JSONDecoder().decode(PlaceNames.self, from: Data(contentsOf: url))
    }

    /// Where `names-<code>.json` is in the bundle, if it is.
    static func url(_ language: AppLanguage, bundle: Bundle = .main) -> URL? {
        bundle.url(forResource: "names-\(language.rawValue)", withExtension: "json")
    }
}
