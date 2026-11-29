import Foundation

/// The sentences that name a country. Their grammar changes with the country ("in der Schweiz", "au
/// Brésil", "Haben die USA"), so they are written here per language, word for word as the site's
/// catalogs (`src/i18n/<code>.js`) write them, from the name forms in `names-<code>.json`. Every other
/// text of the app is in `Localizable.xcstrings`.
///
/// A sentence is built with marks around the parts printed bold (U+0001 … U+0002); `attributed`
/// turns them into bold runs and `plain` drops them.
///
/// Lithuanian declines a name (Kenija, Kenijos, Kenijoje): its lines follow src/i18n/lt.js and take the
/// cases from `forms` (nom, acc, of = genitive, in = locative), which `names-lt.json` gets from
/// src/i18n/grammar/lt.js. Without forms (or without `names-lt.json`) each line falls back to a wording
/// that keeps the name in the nominative ("Kenija: sostinė – Nairobis"), as the site's i18n contract
/// asks for a language without forms.
nonisolated enum Phrases {
    private static let open: Character = "\u{1}"
    private static let close: Character = "\u{2}"

    // MARK: - Higher or lower

    /// "Population: does Kenya have more or less?"
    static func hlQuestion(_ measure: String, _ c: Country, _ lang: AppLanguage = .current) -> String {
        let f = c.forms
        let text: String
        switch (lang, f) {
        case (.de, let f?): text = "\(measure): \(f.pl ? "Haben" : "Hat") \(f.nom) mehr oder weniger?"
        case (.es, let f?): text = "\(measure): ¿\(f.nom) \(f.pl ? "tienen" : "tiene") más o menos?"
        case (.pt, let f?): text = "\(measure): maior ou menor \(f.in)?"
        case (.fr, let f?): text = "\(measure)\u{a0}: plus ou moins \(f.in)\u{202f}?"
        case (.lt, let f?): text = "\(measure): \(f.of) – daugiau ar mažiau?"
        case (.lt, nil): text = "\(measure): \(c.name) – daugiau ar mažiau?"
        default: text = "\(measure): does \(c.name) have more or less?"
        }
        return plain(text)
    }

    /// "Nigeria is 3.4× Kenya."
    static func hlTimes(_ a: Country, _ b: Country, ratio: String, _ lang: AppLanguage = .current) -> String {
        let text: String
        switch (lang, a.forms, b.forms) {
        case (.de, let fa?, let fb?): text = "\(upper(fa.nom)): \(ratio)-mal \(fb.nom)."
        case (.es, _, let fb?): text = "\(a.name): \(ratio) veces la cifra \(fb.of)."
        case (.pt, let fa?, let fb?): text = "\(upper(fa.in)), o valor é \(ratio)× o \(fb.of)."
        case (.fr, let fa?, let fb?): text = "\(upper(fa.in)), c’est \(ratio)\u{a0}fois plus qu’\(fb.in)."
        case (.lt, _, _): text = "\(a.name): \(ltTimes(ratio)) daugiau nei \(b.name)."
        default: text = "\(a.name) is \(ratio)× \(b.name)."
        }
        return plain(text)
    }

    /// "People in Japan live 4.1 years longer than in Kenya."
    static func hlYears(longer a: Country, than b: Country, years: String, _ lang: AppLanguage = .current) -> String {
        let text: String
        switch (lang, a.forms, b.forms) {
        case (.de, let fa?, let fb?): text = "\(upper(fa.in)) leben die Menschen \(years)\u{a0}Jahre länger als \(fb.in)."
        case (.es, let fa?, let fb?): text = "\(upper(fa.in)) se vive \(years)\u{a0}años más que \(fb.in)."
        case (.pt, let fa?, let fb?): text = "\(upper(fa.in)), vive-se \(years)\u{a0}anos a mais do que \(fb.in)."
        case (.fr, let fa?, let fb?): text = "On vit \(years)\u{a0}ans de plus \(fa.in) qu’\(fb.in)."
        case (.lt, let fa?, let fb?): text = "\(upper(fa.in)) žmonės gyvena \(years)\u{a0}metų ilgiau nei \(fb.in)."
        case (.lt, _, _): text = "Šalyje \(a.name) gyvenama \(years)\u{a0}metų ilgiau nei šalyje \(b.name)."
        default: text = "People in \(a.name) live \(years) years longer than in \(b.name)."
        }
        return plain(text)
    }

    // MARK: - The answer card

    /// "You picked **Tanzania**, 240 km off."
    static func pickedOff(_ picked: Country, distance: String, _ lang: AppLanguage = .current) -> AttributedString {
        let text: String
        switch (lang, picked.forms) {
        case (.de, let f?): text = "Du hast \(f.acc ?? f.nom) gewählt, \(distance) daneben."
        case (.es, _): text = "Tu respuesta: \(bold(picked.name)), a \(distance)."
        case (.pt, let f?): text = "Você escolheu \(f.nom), a \(distance) de distância."
        case (.fr, let f?): text = "Vous avez choisi \(f.nom), à \(distance) de la cible."
        case (.lt, let f?): text = "Pasirinkai \(f.acc ?? f.nom), \(distance) pro šalį."
        case (.lt, nil): text = "Pasirinkta: \(bold(picked.name)), \(distance) pro šalį."
        default: text = "You picked \(bold(picked.name)), \(distance) off."
        }
        return attributed(text)
    }

    /// "You picked **Tanzania**. This is Kenya."
    static func picked(_ picked: Country, answer c: Country, _ lang: AppLanguage = .current) -> AttributedString {
        let text: String
        switch (lang, picked.forms, c.forms) {
        case (.de, let p?, let f?): text = "Du hast \(p.acc ?? p.nom) gewählt. Das hier \(f.pl ? "sind" : "ist") \(plain(f.nom))."
        case (.es, _, _): text = "Tu respuesta: \(bold(picked.name)). La correcta: \(c.name)."
        case (.pt, let p?, let f?): text = "Você escolheu \(p.nom). \(f.pl ? "Eram" : "Era") \(plain(f.nom))."
        case (.fr, let p?, let f?): text = "Vous avez choisi \(p.nom). Il s’agit \(plain(f.of))."
        case (.lt, let p?, let f?): text = "Pasirinkai \(p.acc ?? p.nom). Tai \(plain(f.nom))."
        case (.lt, _, _): text = "Pasirinkta: \(bold(picked.name)). Tai \(c.name)."
        default: text = "You picked \(bold(picked.name)). This is \(c.name)."
        }
        return attributed(text)
    }

    /// "**Nairobi** is the capital of Kenya."
    static func capitalRight(_ c: Country, _ lang: AppLanguage = .current) -> AttributedString {
        let capital = c.capital ?? ""
        let text: String
        switch (lang, c.forms) {
        case (.de, let f?): text = "\(bold(capital)) ist die Hauptstadt \(plain(f.of))\(stop(capital))"
        case (.es, let f?): text = "\(bold(capital)) es la capital \(plain(f.of))."
        case (.pt, let f?): text = "\(upper(f.cnom ?? bold(capital))) é a capital \(plain(f.of))."
        case (.fr, let f?): text = "\(bold(capital)) est la capitale \(plain(f.of))."
        case (.lt, let f?): text = "\(bold(capital)) – \(plain(f.of)) sostinė."
        case (.lt, nil): text = "\(c.name): sostinė – \(bold(capital))."
        default: text = "\(bold(capital)) is the capital of \(c.name)."
        }
        return attributed(text)
    }

    /// "Dodoma is the capital of Tanzania. The capital of Kenya is **Nairobi**."
    static func capitalWrong(picked p: Country, answer c: Country, _ lang: AppLanguage = .current) -> AttributedString {
        let pc = p.capital ?? ""
        let capital = c.capital ?? ""
        let text: String
        switch (lang, p.forms, c.forms) {
        case (.de, let pf?, let f?):
            text = "\(pc) ist die Hauptstadt \(plain(pf.of)). Die Hauptstadt \(plain(f.of)) ist \(bold(capital))\(stop(capital))"
        case (.es, let pf?, let f?):
            text = "\(pc) es la capital \(plain(pf.of)). La capital \(plain(f.of)) es \(bold(capital))."
        case (.pt, let pf?, let f?):
            text = "\(upper(plain(pf.cnom ?? pc))) é a capital \(plain(pf.of)). A capital \(plain(f.of)) é \(f.cnom ?? bold(capital))."
        case (.fr, let pf?, let f?):
            text = "\(pc) est la capitale \(plain(pf.of)). La capitale \(plain(f.of)) est \(bold(capital))."
        case (.lt, let pf?, let f?):
            text = "\(pc) – \(plain(pf.of)) sostinė. \(upper(plain(f.of))) sostinė – \(bold(capital))."
        case (.lt, _, _):
            text = "\(p.name): sostinė – \(pc). \(c.name): sostinė – \(bold(capital))."
        default:
            text = "\(pc) is the capital of \(p.name). The capital of \(c.name) is \(bold(capital))."
        }
        return attributed(text)
    }

    /// "Your pin landed **38 km** from Nairobi."
    static func pinLanded(_ c: Country, distance: String, _ lang: AppLanguage = .current) -> AttributedString {
        let capital = c.capital ?? c.name
        let d = bold(distance)
        let text: String
        switch (lang, c.forms) {
        case (.de, _): text = "Deine Markierung liegt \(d) von \(capital) entfernt."
        case (.es, _): text = "Tu marca está a \(d) de \(capital)."
        case (.pt, let f?): text = "Seu alfinete caiu a \(d) \(plain(f.cof ?? "de \(capital)"))."
        case (.fr, _): text = "Votre épingle est tombée à \(d) de la capitale, \(capital)."
        case (.lt, _): text = "\(capital) – už \(d) nuo tavo smeigtuko."
        default: text = "Your pin landed \(d) from \(capital)."
        }
        return attributed(text)
    }

    // MARK: - The capital quiz prompt

    /// The line over the country in the capital quiz, and the country as it follows it:
    /// ("The capital of", "Kenya"), ("Die Hauptstadt der", "Schweiz"), ("La capitale du", "Brésil").
    /// Lithuanian asks the question and keeps the country in the nominative under it:
    /// ("Kokia šios šalies sostinė?", "Kenija").
    static func capitalQuizPrompt(_ c: Country, _ lang: AppLanguage = .current) -> (lede: String, place: String) {
        if lang == .lt { return ("Kokia šios šalies sostinė?", c.name) }
        guard let f = c.forms, lang != .en else { return ("The capital of", c.name) }
        let (lead, place) = split(f.of)
        let lede: String = switch lang {
        case .de: "Die Hauptstadt \(lead)"
        case .es: "La capital \(lead)"
        case .pt: "A capital \(lead)"
        case .fr: "La capitale \(lead)"
        case .en, .lt: "The capital of"
        }
        return (lede.trimmingCharacters(in: .whitespaces), place)
    }

    // MARK: - Marks

    static func bold(_ s: String) -> String { "\(open)\(s)\(close)" }

    /// The text without its marks.
    static func plain(_ s: String) -> String {
        s.filter { $0 != open && $0 != close }
    }

    /// The marked parts as bold runs.
    static func attributed(_ s: String) -> AttributedString {
        var out = AttributedString()
        var run = ""
        var strong = false
        func flush() {
            guard !run.isEmpty else { return }
            var part = AttributedString(run)
            if strong { part.inlinePresentationIntent = .stronglyEmphasized }
            out += part
            run = ""
        }
        for ch in s {
            if ch == open { flush(); strong = true } else if ch == close { flush(); strong = false } else { run.append(ch) }
        }
        flush()
        return out
    }

    /// The first letter of a sentence in capitals, past any mark: "die Schweiz" -> "Die Schweiz".
    static func upper(_ s: String) -> String {
        guard let i = s.firstIndex(where: { $0 != open && $0 != close }) else { return s }
        return s[..<i] + s[i].uppercased() + s[s.index(after: i)...]
    }

    /// "der \u{1}Schweiz\u{2}" -> ("der", "Schweiz"); a form without marks keeps it all as the place.
    private static func split(_ form: String) -> (String, String) {
        guard let a = form.firstIndex(of: open), let b = form.firstIndex(of: close), a < b else { return ("", plain(form)) }
        return (String(form[..<a]).trimmingCharacters(in: .whitespaces), String(form[form.index(after: a)..<b]))
    }

    /// Lithuanian "how many times", by the number as Higher or lower prints it: a decimal takes "karto"
    /// ("3,4 karto"), a whole number the form its last digits ask for ("21 kartą", "3 kartus", "262 kartus",
    /// "1 530 kartų").
    private static func ltTimes(_ ratio: String) -> String {
        if ratio.contains(",") || ratio.contains(".") { return "\(ratio)\u{a0}karto" }
        let n = Int(ratio.filter(\.isNumber)) ?? 0
        let (last, lastTwo) = (n % 10, n % 100)
        let word = (11...19).contains(lastTwo) || last == 0 ? "kartų" : last == 1 ? "kartą" : "kartus"
        return "\(ratio)\u{a0}\(word)"
    }

    /// German ends a sentence with the name's own full stop when it has one ("Washington, D.C.").
    private static func stop(_ name: String) -> String {
        name.hasSuffix(".") ? "" : "."
    }
}
