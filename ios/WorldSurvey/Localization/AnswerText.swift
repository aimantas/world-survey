import Foundation

/// The words of an answer: the card prints them and VoiceOver speaks them.
nonisolated extension RoundResult {
    var stampWord: String {
        if correct { return newlySurveyed ? String(localized: "Surveyed") : String(localized: "Correct") }
        if grade == .close { return String(localized: "stamp.close", defaultValue: "Close", comment: "Stamp on a near miss") }
        return String(localized: "Missed")
    }

    /// Higher or lower has no stamp; its verdict opens with this.
    var higherLowerLead: String {
        correct ? String(localized: "Right.") : String(localized: "Not this time.")
    }

    func verdict(units: DistanceUnit) -> AttributedString {
        let country = round.country
        let seconds = Figures.decimal(ms / 1000)
        switch round.kind {
        case .find, .flagHunt:
            if correct {
                return AttributedString(newlySurveyed ? String(localized: "Found in \(seconds) s. It prints in colour from now on.") : String(localized: "Found in \(seconds) s."))
            }
            if let picked, let km { return Phrases.pickedOff(picked, distance: units.format(km: km)) }
            return AttributedString(String(localized: "Not found."))
        case .capitalPin:
            // No pin after Show answer: the card names the city instead.
            return km.map { Phrases.pinLanded(country, distance: units.format(km: $0)) } ?? Phrases.capitalRight(country)
        case .nameIt, .flagQuiz:
            if correct { return AttributedString(String(localized: "Right in \(seconds) s.")) }
            if let picked { return Phrases.picked(picked, answer: country) }
            return AttributedString(String(localized: "Missed."))
        case .capitalQuiz:
            if correct { return Phrases.capitalRight(country) }
            if let picked, picked.capital != nil { return Phrases.capitalWrong(picked: picked, answer: country) }
            return AttributedString(String(localized: "Missed."))
        case .higherLower:
            return AttributedString(comparison)
        }
    }

    /// "Nigeria is 3.4× Kenya.", or how many years longer people live.
    private var comparison: String {
        guard let stat = round.stat, let other = round.other,
              let a = stat.value(other), let b = stat.value(round.country), a > 0, b > 0 else { return "" }
        let (big, small) = a >= b ? (other, round.country) : (round.country, other)
        if stat == .lifeExpectancy { return Phrases.hlYears(longer: big, than: small, years: Figures.decimal(abs(a - b))) }
        let ratio = max(a, b) / min(a, b)
        return Phrases.hlTimes(big, small, ratio: ratio < 10 ? Figures.decimal(ratio) : Int(ratio.rounded()).formatted())
    }

    /// What VoiceOver says right after the answer: "Missed. You picked Tanzania, 240 km off."
    func spoken(units: DistanceUnit) -> String {
        let lead = round.kind == .higherLower ? higherLowerLead : "\(stampWord)."
        return "\(lead) \(String(verdict(units: units).characters))"
    }
}

nonisolated extension Round {
    /// Name it and the flag quizzes ask about something VoiceOver cannot see, so it hears where the country
    /// is and whom it borders, or its capital. Whatever would say the country's own name is left out.
    func spokenClue(data: WorldData) -> String {
        var parts: [String] = []
        let subregion = country.subregion.map { data.subregionName($0) }
        if kind == .nameIt {
            parts = [String(localized: "Which country is marked on the globe?"), subregion ?? ""]
            let neighbours = data.neighbours(of: country).map(\.name).filter { !givesAway($0) }
            if country.borders.isEmpty {
                parts.append(String(localized: "No land borders."))
            } else if !neighbours.isEmpty {
                parts.append("\(String(localized: "Neighbours")): \(Figures.list(neighbours))")
            }
        } else {
            parts = [String(localized: "A flag"), subregion ?? ""]
            if let capital = country.capital { parts.append("\(String(localized: "Capital")): \(capital)") }
        }
        return parts.filter { !$0.isEmpty && !givesAway($0) }
            .map { $0.hasSuffix(".") || $0.hasSuffix("?") ? $0 : "\($0)." }
            .joined(separator: " ")
    }

    /// The country's own name as a whole word: "Singapore", "Guatemala City", "Guinea-Bissau" for Guinea.
    func givesAway(_ text: String) -> Bool {
        let name = NSRegularExpression.escapedPattern(for: country.name)
        return text.range(of: "\\b\(name)\\b", options: [.regularExpression, .caseInsensitive]) != nil
    }
}
