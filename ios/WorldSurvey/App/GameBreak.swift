import Foundation

/// Offer an interstitial at the transition into a completed game's report.
/// Short runs can end seconds apart. A failed or skipped opportunity costs no time.
struct GameBreak {
    private var lastPresentation: Date?

    func allowsAd(mode: GameMode, answers: Int, now: Date) -> Bool {
        guard answers > 0, mode != .lesson, mode != .review, mode != .practice else { return false }
        return lastPresentation.map { now.timeIntervalSince($0) >= 90 } ?? true
    }

    mutating func presented(at date: Date) {
        lastPresentation = date
    }
}
