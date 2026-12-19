import Foundation

/// Offer an interstitial at the transition into a completed game's report.
/// New players and very short runs never see one. A failed or skipped opportunity costs no time.
struct GameBreak {
    private var lastClosed: Date?

    /// `games` counts the finished games, this one included.
    func allowsAd(mode: GameMode, answers: Int, games: Int, now: Date) -> Bool {
        guard games >= 3, answers >= 5, mode != .lesson, mode != .review, mode != .practice else { return false }
        return lastClosed.map { now.timeIntervalSince($0) >= 90 } ?? true
    }

    mutating func closed(at date: Date) {
        lastClosed = date
    }
}
