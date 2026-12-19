import Foundation

/// When to ask for an App Store rating, and where the "Rate" buttons go.
/// The system sheet (`requestReview`) is asked for at a good moment only: a record, a medal or a high rank,
/// from the third finished game on, at most once per app version and 60 days apart. iOS decides whether it
/// actually shows (at most three times a year). The buttons open the App Store's own review form.
enum ReviewPrompt {
    static let writeReviewURL = URL(string: "https://apps.apple.com/app/id0?action=write-review")!

    private static let askedVersionKey = "wsReviewAskedVersion"
    private static let askedAtKey = "wsReviewAskedAt"
    private static let ratedKey = "wsReviewOpened"
    private static var minimumGames: Int {
        #if DEBUG
        // -wsReviewMinGames 0 shows the ask on the first report, for checking it in the simulator.
        if let n = UserDefaults.standard.string(forKey: "wsReviewMinGames").flatMap(Int.init) { return n }
        #endif
        return 3
    }
    private static let spacing: TimeInterval = 60 * 24 * 60 * 60

    private static var version: String {
        Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? ""
    }

    /// Whether this finished game is a good moment for the system rating sheet.
    static func shouldAsk(_ summary: GameSummary, gamesPlayed: Int, defaults: UserDefaults = .standard, now: Date = .now) -> Bool {
        guard !defaults.bool(forKey: ratedKey), gamesPlayed >= minimumGames, !summary.results.isEmpty else { return false }
        guard summary.config.mode != .practice, summary.config.mode != .review else { return false }
        let goodMoment = summary.isRecord || !summary.newMedals.isEmpty || summary.rank.rawValue >= 2
        guard goodMoment else { return false }
        if defaults.string(forKey: askedVersionKey) == version { return false }
        let last = defaults.double(forKey: askedAtKey)
        if last > 0, now.timeIntervalSince1970 - last < spacing { return false }
        return true
    }

    static func asked(defaults: UserDefaults = .standard, now: Date = .now) {
        defaults.set(version, forKey: askedVersionKey)
        defaults.set(now.timeIntervalSince1970, forKey: askedAtKey)
    }

    static func openedReviewForm(defaults: UserDefaults = .standard) {
        defaults.set(true, forKey: ratedKey)
    }
}
