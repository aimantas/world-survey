import Foundation
import Testing
@testable import WorldSurvey

/// The app in six languages: every catalog key translated, every country named (or a documented
/// fallback to English names), the sentences that name a country built for every country, and
/// numbers, plurals and lists in the app's language.
@MainActor
struct LocalizationTests {
    /// Every language but English: the site's four and Lithuanian.
    static let others: [AppLanguage] = AppLanguage.allCases.filter { $0 != .en }
    /// The languages whose names file carries grammar forms (the site has a grammar module for them).
    static let withForms: Set<AppLanguage> = [.de, .es, .pt, .fr, .lt]
    /// The languages whose names file is in the bundle.
    static var withNames: [AppLanguage] { others.filter { PlaceNames.url($0) != nil } }

    private static let source = URL(fileURLWithPath: #filePath).deletingLastPathComponent().deletingLastPathComponent()

    /// The catalog itself, read from the source tree (the simulator shares the Mac's file system).
    private func catalog() throws -> [String: Any] {
        let url = Self.source.appending(path: "WorldSurvey/Resources/Localizable.xcstrings")
        let json = try JSONSerialization.jsonObject(with: Data(contentsOf: url)) as? [String: Any]
        return try #require(json?["strings"] as? [String: Any])
    }

    /// `knownRegions` of the generated project: XcodeGen writes one per language of the catalog.
    private func knownRegions() throws -> [String] {
        let pbxproj = try String(contentsOf: Self.source.appending(path: "WorldSurvey.xcodeproj/project.pbxproj"), encoding: .utf8)
        let list = try #require(pbxproj.firstMatch(of: /knownRegions = \(([^)]*)\);/)).1
        return list.split(separator: ",").map { $0.trimmingCharacters(in: .whitespacesAndNewlines).trimmingCharacters(in: CharacterSet(charactersIn: "\"")) }.filter { !$0.isEmpty }
    }

    private func values(_ unit: Any?) -> [String] {
        guard let unit = unit as? [String: Any] else { return [] }
        var out: [String] = []
        if let s = (unit["stringUnit"] as? [String: Any])?["value"] as? String { out.append(s) }
        if let plural = (unit["variations"] as? [String: Any])?["plural"] as? [String: Any] {
            for form in plural.values { out += values(form) }
        }
        if let subs = unit["substitutions"] as? [String: Any] {
            for sub in subs.values {
                if let plural = ((sub as? [String: Any])?["variations"] as? [String: Any])?["plural"] as? [String: Any] {
                    for form in plural.values { out += values(form) }
                }
            }
        }
        return out
    }

    @Test func everyCatalogKeyIsInEveryLanguage() throws {
        let strings = try catalog()
        #expect(strings.count > 300)
        var missing: [String] = []
        for (key, entry) in strings {
            let entry = entry as? [String: Any] ?? [:]
            if entry["shouldTranslate"] as? Bool == false { continue }
            let locs = entry["localizations"] as? [String: Any] ?? [:]
            for code in Self.others.map(\.localization) {
                let texts = values(locs[code])
                if texts.isEmpty || texts.contains(where: \.isEmpty) { missing.append("\(code): \(key)") }
            }
        }
        #expect(missing.isEmpty, "\(missing.sorted())")
    }

    /// The compiled tables in the app answer every key in every language.
    @Test func compiledTablesAnswerEveryKey() throws {
        let strings = try catalog()
        for language in Self.others {
            let path = try #require(Bundle.main.path(forResource: language.localization, ofType: "lproj"))
            let bundle = try #require(Bundle(path: path))
            let unanswered = strings.keys.filter { key in
                (strings[key] as? [String: Any])?["shouldTranslate"] as? Bool != false
                    && bundle.localizedString(forKey: key, value: "\u{1}missing", table: nil) == "\u{1}missing"
            }
            #expect(unanswered.isEmpty, "\(language): \(unanswered.sorted())")
        }
    }

    @Test func everyCountryHasANameInEveryLanguage() throws {
        let english = try WorldData(language: .en)
        #expect(english.names == nil)
        for language in Self.withNames {
            let data = try WorldData(language: language)
            let names = try #require(data.names)
            #expect(names.countries.count == english.countries.count)
            for (en, local) in zip(english.countries, data.countries) {
                #expect(en.iso3 == local.iso3)
                #expect(!local.name.isEmpty, "\(language) \(en.iso3)")
                #expect(local.nameEn == en.name)
                #expect((local.forms != nil) == Self.withForms.contains(language), "\(language) \(en.iso3)")
                if en.capital != nil { #expect(local.capital?.isEmpty == false, "\(language) capital \(en.iso3)") }
                if let sub = en.subregion { #expect(names.subregions[sub] != nil, "\(language) \(sub)") }
                for lang in (en.languages ?? []).prefix(3) { #expect(names.languages[lang] != nil, "\(language) \(lang)") }
            }
            #expect(data.lessons.count == english.lessons.count)
            #expect(data.lessons.allSatisfy { $0.englishName != nil && !$0.name.isEmpty })
            #expect(data.country("DEU")?.name != "Germany")
        }
    }

    /// Lithuanian is a localization of the project and of the built app, and iOS picks it for a phone in
    /// Lithuanian. XcodeGen adds it to `knownRegions` from the catalog's `lt` column (`xcodegen generate`),
    /// and the build writes `lt.lproj` from the same column.
    @Test func lithuanianIsALocalization() throws {
        #expect(try knownRegions().contains("lt"), "run xcodegen generate after the catalog has its lt column")
        #expect(Bundle.main.localizations.contains("lt"), "the catalog has no lt strings yet")
        #expect(Bundle.preferredLocalizations(from: Bundle.main.localizations, forPreferences: ["lt-LT", "en-US"]).first == "lt")
        #expect(AppLanguage.from(localization: "lt") == .lt)
        #expect(AppLanguage.lt.localization == "lt")
    }

    /// Every localization of the project is a language of the app, and each has its names file or prints
    /// English names by the documented fallback (`AppLanguage.namesMayBeMissing`).
    @Test func everyLocaleHasANamesFileOrAFallback() throws {
        for region in try knownRegions() where region != "Base" {
            #expect(AppLanguage.from(localization: region).localization == region, "\(region) is not an AppLanguage")
        }
        for language in Self.others {
            let file = PlaceNames.url(language)
            #expect(file != nil || language.namesMayBeMissing, "names-\(language.rawValue).json is missing and \(language) has no fallback")
            guard file == nil else { continue }
            let data = try WorldData(language: language)
            #expect(data.names == nil)
            #expect(data.country("DEU")?.name == "Germany")
            #expect(data.country("DEU")?.capital == "Berlin")
            #expect(data.subregionName("Western Europe") == "Western Europe")
            #expect(data.lessons.allSatisfy { $0.englishName == nil })
        }
        #expect(AppLanguage.allCases.filter(\.namesMayBeMissing) == [.lt])
    }

    /// The region keys of the catalog print what the site prints (`names-<code>.json`).
    @Test func regionNamesMatchTheSite() throws {
        let strings = try catalog()
        for language in Self.withNames {
            let loaded = try PlaceNames.load(language)
            let names = try #require(loaded)
            for region in WorldData.regions {
                let entry = strings[region] as? [String: Any]
                let locs = entry?["localizations"] as? [String: Any]
                #expect(values(locs?[language.localization]) == [names.regions[region]].compactMap { $0 }, "\(language) \(region)")
            }
        }
    }

    /// Game logic does not depend on the language: the same seed gives the same rounds.
    @Test func roundsAreTheSameInEveryLanguage() throws {
        let english = try WorldData(language: .en)
        for language in Self.others {
            let data = try WorldData(language: language)
            #expect(Daily.script(countries: data.countries, date: "2026-11-14").map(\.iso3) == ["HUN", "JOR", "MNG", "CRI", "ZWE"])
            for iso in ["KEN", "CHE", "BRA", "USA", "FRA"] {
                let a = try #require(english.country(iso)), b = try #require(data.country(iso))
                let ea = Questions.options(for: a, in: english.sovereign, rand: Rand(seedString: "t"), key: \.capitalEn).map(\.iso3)
                let eb = Questions.options(for: b, in: data.sovereign, rand: Rand(seedString: "t"), key: \.capitalEn).map(\.iso3)
                #expect(ea == eb)
                let na = Questions.options(for: a, in: english.sovereign, rand: Rand(seedString: "t")).map(\.iso3)
                let nb = Questions.options(for: b, in: data.sovereign, rand: Rand(seedString: "t")).map(\.iso3)
                #expect(na == nb)
            }
        }
    }

    @Test func sentencesThatNameACountryAreComplete() throws {
        for language in AppLanguage.allCases {
            let data = try WorldData(language: language)
            let list = data.countries
            for (i, c) in list.enumerated() {
                let other = list[(i + 7) % list.count]
                let texts = [
                    Phrases.hlQuestion("X", c, language),
                    Phrases.hlTimes(c, other, ratio: "2", language),
                    Phrases.hlYears(longer: c, than: other, years: "1", language),
                    String(Phrases.pickedOff(other, distance: "9 km", language).characters),
                    String(Phrases.picked(other, answer: c, language).characters),
                    String(Phrases.capitalRight(c, language).characters),
                    String(Phrases.capitalWrong(picked: other, answer: c, language).characters),
                    String(Phrases.pinLanded(c, distance: "9 km", language).characters),
                    Phrases.capitalQuizPrompt(c, language).lede + Phrases.capitalQuizPrompt(c, language).place,
                ]
                for t in texts {
                    #expect(!t.isEmpty && !t.contains("\u{1}") && !t.contains("\u{2}") && !t.contains("  "), "\(language) \(c.iso3): \(t)")
                }
            }
        }
        let de = try WorldData(language: .de)
        let che = try #require(de.country("CHE")), usa = try #require(de.country("USA")), deu = try #require(de.country("DEU"))
        #expect(Phrases.hlQuestion("Fläche", usa, .de) == "Fläche: Haben die USA mehr oder weniger?")
        #expect(Phrases.hlYears(longer: che, than: deu, years: "3,2", .de) == "In der Schweiz leben die Menschen 3,2\u{a0}Jahre länger als in Deutschland.")
        #expect(Phrases.capitalQuizPrompt(che, .de) == ("Die Hauptstadt der", "Schweiz"))
        let fr = try WorldData(language: .fr)
        let bra = try #require(fr.country("BRA"))
        #expect(String(Phrases.capitalRight(bra, .fr).characters) == "Brasilia est la capitale du Brésil.")
        let bold = Phrases.pickedOff(bra, distance: "9 km", .fr).runs.filter { $0.inlinePresentationIntent == .stronglyEmphasized }
        #expect(bold.count == 1)
        // Lithuanian declines the name when names-lt.json gives its forms, and otherwise keeps it in the
        // nominative (English names while the file is missing).
        let lt = try WorldData(language: .lt)
        let ken = try #require(lt.country("KEN")), tza = try #require(lt.country("TZA"))
        #expect(Phrases.capitalQuizPrompt(ken, .lt) == ("Kokia šios šalies sostinė?", ken.name))
        if lt.names == nil {
            #expect(String(Phrases.capitalRight(ken, .lt).characters) == "Kenya: sostinė – Nairobi.")
            #expect(String(Phrases.pickedOff(tza, distance: "240 km", .lt).characters) == "Pasirinkta: Tanzania, 240 km pro šalį.")
        } else {
            let ltu = try #require(lt.country("LTU")), usa = try #require(lt.country("USA"))
            #expect(String(Phrases.capitalRight(ken, .lt).characters) == "Nairobis – Kenijos sostinė.")
            let picked = Phrases.pickedOff(tza, distance: "240 km", .lt)
            #expect(String(picked.characters) == "Pasirinkai Tanzaniją, 240 km pro šalį.")
            #expect(picked.runs.filter { $0.inlinePresentationIntent == .stronglyEmphasized }.map { String(picked[$0.range].characters) } == ["Tanzaniją"])
            #expect(Phrases.hlYears(longer: ltu, than: usa, years: "1,2", .lt) == "Lietuvoje žmonės gyvena 1,2\u{a0}metų ilgiau nei Jungtinėse Amerikos Valstijose.")
            #expect(Phrases.hlQuestion("Plotas", usa, .lt) == "Plotas: Jungtinių Amerikos Valstijų – daugiau ar mažiau?")
        }
    }

    /// Big numbers in words, through the compiled tables of each language.
    @Test func bigNumbersReadLikeTheSite() throws {
        func compact(_ key: String, _ text: String, _ whole: Int, _ language: AppLanguage) throws -> String {
            let path = try #require(Bundle.main.path(forResource: language.localization, ofType: "lproj"))
            let format = try #require(Bundle(path: path)).localizedString(forKey: key, value: nil, table: nil)
            return String(format: format, locale: Locale(identifier: language.rawValue), text, whole)
        }
        #expect(try compact("number.million %@ %lld", "1,43", 1, .fr) == "1,43 million")
        #expect(try compact("number.million %@ %lld", "83,5", 83, .fr) == "83,5 millions")
        #expect(try compact("number.billion %@ %lld", "1,43", 1, .pt) == "1,43 bilhão")
        #expect(try compact("number.trillion %@ %lld", "5,05", 5, .pt) == "5,05 trilhões")
        #expect(try compact("number.billion %@ %lld", "1,43", 1, .de) == "1,43 Milliarden")
        #expect(try compact("number.billion %@ %lld", "83,5", 83, .es) == "83,5 mil millones")
        let frPath = try #require(Bundle.main.path(forResource: "fr", ofType: "lproj"))
        let frBundle = try #require(Bundle(path: frPath))
        let frBorders = frBundle.localizedString(forKey: "Borders %@ %lld", value: nil, table: nil)
        #expect(String(format: frBorders, locale: Locale(identifier: "fr"), "un pays", 1) == "Frontière avec un pays")
        #expect(String(format: frBorders, locale: Locale(identifier: "fr"), "3 pays", 3) == "Frontières avec 3 pays")
    }

    /// Privacy policy and Support open the site's page in the language the app runs in, English for any other.
    @Test func appPagesFollowTheAppLanguage() {
        func page(_ localization: String, _ path: String = "") -> String? {
            AppLanguage.from(localization: localization).appPage(path)?.absoluteString
        }
        #expect(page("en", "privacy/") == "https://geography.aimantas.com/app/privacy/")
        #expect(page("en") == "https://geography.aimantas.com/app/")
        #expect(page("pt-BR", "privacy/") == "https://geography.aimantas.com/pt/app/privacy/")
        #expect(page("pt-BR") == "https://geography.aimantas.com/pt/app/")
        for code in ["de", "es", "fr", "lt"] {
            #expect(page(code, "privacy/") == "https://geography.aimantas.com/\(code)/app/privacy/")
            #expect(page(code) == "https://geography.aimantas.com/\(code)/app/")
        }
        #expect(page("it", "privacy/") == "https://geography.aimantas.com/app/privacy/")
        #expect(AppLanguage.current == AppLanguage.from(localization: Bundle.main.preferredLocalizations.first ?? "en"))
    }

    @Test func portugueseIsBrazilianAndOtherLanguagesFallBackToEnglish() {
        let available = ["en", "de", "es", "pt-BR", "fr"]
        #expect(Bundle.preferredLocalizations(from: available, forPreferences: ["pt-PT"]) == ["pt-BR"])
        #expect(Bundle.preferredLocalizations(from: available, forPreferences: ["de-AT"]) == ["de"])
        #expect(AppLanguage.from(localization: "pt-BR") == .pt)
        #expect(AppLanguage.from(localization: "it") == .en)
        #expect(Set(Bundle.main.localizations).isSuperset(of: available))
    }

    // MARK: - Numbers, plurals and lists in the app's language

    /// Lithuanian has four plural forms (CLDR): one (1, 21, 101), few (2–9, 22), many (fractions) and
    /// other (0, 10–20, 30). Foundation picks them from a `.stringsdict` like the one the build writes from
    /// the catalog; checked here with a table of our own, so it holds before the translation is in.
    @Test func lithuanianPluralFormsArePicked() throws {
        let dir = FileManager.default.temporaryDirectory.appending(path: "lt-plural-\(UUID().uuidString)")
        try FileManager.default.createDirectory(at: dir, withIntermediateDirectories: true)
        defer { try? FileManager.default.removeItem(at: dir) }
        let rule: [String: Any] = ["NSStringFormatSpecTypeKey": "NSStringPluralRuleType", "NSStringFormatValueTypeKey": "lld",
                                   "one": "one %lld", "few": "few %lld", "many": "many %lld", "other": "other %lld"]
        let table: [String: Any] = ["n": ["NSStringLocalizedFormatKey": "%#@n@", "n": rule]]
        try PropertyListSerialization.data(fromPropertyList: table, format: .xml, options: 0).write(to: dir.appending(path: "Localizable.stringsdict"))
        let bundle = try #require(Bundle(path: dir.path))
        let format = bundle.localizedString(forKey: "n", value: nil, table: nil)
        let lt = Locale(identifier: "lt_LT")
        for (n, form) in [(1, "one"), (21, "one"), (101, "one"), (2, "few"), (5, "few"), (9, "few"), (22, "few"),
                          (0, "other"), (10, "other"), (11, "other"), (12, "other"), (19, "other"), (20, "other"), (111, "other")] {
            #expect(String(format: format, locale: lt, n) == "\(form) \(n)", "\(n)")
            #expect(Self.lithuanianPlural(n) == form, "\(n)")
        }
    }

    /// CLDR's Lithuanian rule for whole numbers (`many` is for fractions only).
    static func lithuanianPlural(_ n: Int) -> String {
        let (mod10, mod100) = (n % 10, n % 100)
        if (11...19).contains(mod100) { return "other" }
        if mod10 == 1 { return "one" }
        if (2...9).contains(mod10) { return "few" }
        return "other"
    }

    /// Where the catalog's Lithuanian has plural variations, it has the forms Lithuanian needs for whole
    /// numbers (one, few, other; many only matters for fractions), and the compiled table picks the right
    /// one. Nothing to check until the translation is in.
    @Test func lithuanianPluralsAreComplete() throws {
        let strings = try catalog()
        let path = Bundle.main.path(forResource: "lt", ofType: "lproj")
        let compiled = path.flatMap(Bundle.init(path:))
        let lt = Locale(identifier: "lt_LT")
        for (key, entry) in strings {
            guard let unit = ((entry as? [String: Any])?["localizations"] as? [String: Any])?["lt"] as? [String: Any] else { continue }
            var plurals: [[String: Any]] = []
            if let p = (unit["variations"] as? [String: Any])?["plural"] as? [String: Any] { plurals.append(p) }
            for sub in (unit["substitutions"] as? [String: Any] ?? [:]).values {
                if let p = ((sub as? [String: Any])?["variations"] as? [String: Any])?["plural"] as? [String: Any] { plurals.append(p) }
            }
            for plural in plurals {
                let missing = ["one", "few", "other"].filter { plural[$0] == nil }
                #expect(missing.isEmpty, "lt \(key): no \(missing.joined(separator: ", "))")
            }
            // A key with one whole-number argument and a plain plural: the compiled table gives the form
            // the catalog wrote for each category.
            guard let compiled, key.components(separatedBy: "%").count == 2, key.contains("%lld"),
                  let plural = (unit["variations"] as? [String: Any])?["plural"] as? [String: Any] else { continue }
            let format = compiled.localizedString(forKey: key, value: nil, table: nil)
            for n in [1, 3, 5, 10, 11, 21, 22] {
                let form = Self.lithuanianPlural(n)
                guard let written = ((plural[form] as? [String: Any])?["stringUnit"] as? [String: Any])?["value"] as? String else { continue }
                #expect(String(format: format, locale: lt, n) == String(format: written, locale: lt, n), "lt \(key) \(n)")
            }
        }
    }

    /// Numbers, dates and lists use `Locale.current`, and iOS builds it from the localization it chose for
    /// the app with the device's region: a phone in Lithuanian gets "lt_LT" once the app has Lithuanian,
    /// and English with the Lithuanian region before. So the figures always speak the interface's language.
    /// Run the tests with `-testLanguage de -testRegion DE` (or lt / LT) to check another language.
    @Test func formattingFollowsTheAppLanguage() {
        let language = Locale.current.language.languageCode?.identifier
        #expect(language == (AppLanguage.current == .pt ? "pt" : AppLanguage.current.rawValue), "Locale.current \(Locale.current.identifier), app \(AppLanguage.current)")
        #expect(Locale.preferredLanguages.isEmpty == false)
        // Lithuanian formats as Lithuanian: decimal comma, a space between thousands, "ir" in lists.
        let lt = Locale(identifier: "lt_LT")
        #expect(3.4.formatted(.number.precision(.fractionLength(1)).locale(lt)) == "3,4")
        let grouped = 1_234_567.formatted(.number.locale(lt))
        #expect(grouped.filter(\.isNumber) == "1234567")
        #expect(grouped.unicodeScalars.contains { $0.properties.isWhitespace })
        #expect(["vokiečių", "prancūzų", "italų"].formatted(.list(type: .and).locale(lt)) == "vokiečių, prancūzų ir italų")
    }
}
