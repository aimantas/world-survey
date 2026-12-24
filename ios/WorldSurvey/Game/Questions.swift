import Foundation

/// Picking countries and wrong answers. Ported from the web game so both teach the same way.
nonisolated enum Questions {
    enum Need: Sendable { case flag, capital, capitalPoint }

    /// Difficulty determines discovery order. Every eligible country remains reachable.
    static func pool(_ countries: [Country], region: String, need: [Need] = []) -> [Country] {
        var list = countries.filter { c in
            c.sovereign && (region == "World" || c.region == region)
        }
        for n in need {
            list = list.filter { c in
                switch n {
                case .flag: c.flagAsset != nil
                case .capital: c.capital != nil
                case .capitalPoint: c.capitalPoint != nil && c.capital != nil
                }
            }
        }
        return list
    }

    /// Higher or Lower compares statistics without surveying either country.
    static func comparisonPool(_ countries: [Country], region: String, difficulty: Difficulty) -> [Country] {
        let list = pool(countries, region: region)
        for tier in difficulty.startTier..<3 {
            let band = list.filter { ($0.tier ?? 3) <= tier }
            if band.count >= 12 { return band }
        }
        return list
    }

    private static let masteryWeight = [3.0, 2.0, 1.2, 0.6]

    static func nextCountry(_ list: [Country], progress: ProgressState, used: Set<String>, difficulty: Difficulty, rand: Rand) -> Country? {
        let fresh = list.filter { !used.contains($0.iso3) }
        let candidates = fresh.isEmpty ? list : fresh
        let pending = candidates.filter { !progress.isSurveyed($0.iso3) }
        func last(_ country: Country) -> Date { progress.seen[country.iso3]?.last ?? .distantPast }
        if !pending.isEmpty {
            let unseen = pending.filter { progress.seen[$0.iso3] == nil }
            // Space prior misses between discoveries. No perfect score needed to move on.
            if unseen.isEmpty || (used.count % 4 == 3 && unseen.count < pending.count) {
                return pending.filter { progress.seen[$0.iso3] != nil }.min { last($0) < last($1) }
            }
            let tier = max(difficulty.startTier, unseen.map { $0.tier ?? 3 }.min() ?? 3)
            return rand.pick(unseen.filter { ($0.tier ?? 3) <= tier })
        }
        // Fill remaining slots from the least recently played third, favoring weak answers.
        let review = Array(candidates.sorted { last($0) < last($1) }.prefix((candidates.count + 2) / 3))
        let weights = review.map { masteryWeight[min(3, max(0, progress.mastery[$0.iso3] ?? 0))] }
        return rand.pickWeighted(review, weights: weights)
    }

    /// Three wrong options, preferring neighbours in the same subregion so the choice teaches.
    static func distractors(for answer: Country, in all: [Country], count: Int = 3, rand: Rand, key: KeyPath<Country, String?> = \.optionalName) -> [Country] {
        let answerKey = answer[keyPath: key]
        let others = all.filter { c in
            c.sovereign && c.iso3 != answer.iso3 && c[keyPath: key] != nil && c[keyPath: key] != answerKey
        }
        let sameSub = rand.shuffled(others.filter { $0.subregion == answer.subregion })
        let sameRegion = rand.shuffled(others.filter { $0.region == answer.region && $0.subregion != answer.subregion })
        let rest = rand.shuffled(others.filter { $0.region != answer.region })
        var out: [Country] = []
        for group in [Array(sameSub.prefix(2)), sameRegion, Array(sameSub.dropFirst(2)), rest] {
            for c in group {
                if out.count >= count { break }
                if !out.contains(where: { $0[keyPath: key] == c[keyPath: key] }) { out.append(c) }
            }
        }
        return out
    }

    /// The answer and three wrong options in random order.
    static func options(for answer: Country, in all: [Country], rand: Rand, key: KeyPath<Country, String?> = \.optionalName) -> [Country] {
        rand.shuffled([answer] + distractors(for: answer, in: all, rand: rand, key: key))
    }

    /// Lookalike flags: wrong answers come from the hand-picked group first.
    static func lookalikeOptions(for answer: Country, data: WorldData, rand: Rand) -> [Country] {
        var wrong = rand.shuffled((data.lookalikes[answer.iso3] ?? []).compactMap { data.country($0) }).prefix(3).map { $0 }
        if wrong.count < 3 {
            let fill = distractors(for: answer, in: data.sovereign, rand: rand).filter { c in !wrong.contains(c) }
            wrong.append(contentsOf: fill.prefix(3 - wrong.count))
        }
        return rand.shuffled([answer] + wrong)
    }
}

nonisolated extension Country {
    /// The English name as an optional, so distractors can key on name or capital with one key path.
    /// English on purpose: the choice of wrong answers must not depend on the language.
    var optionalName: String? { nameEn }
}
