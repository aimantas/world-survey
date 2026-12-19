import GameKit
import Observation
import UIKit

/// Game Center, kept optional: the app signs the player in quietly at launch, and everything works
/// the same when they are signed out or decline. Scores and medals are always saved on the device
/// first; Game Center only receives copies.
///
/// Identifiers must match App Store Connect (Game Center section of the app):
/// four leaderboards, and one achievement per medal named `ws.medal.<medal id>`.
@MainActor
@Observable
final class GameCenter {
    enum Board: String, CaseIterable {
        /// Recurring, one day long from 00:00 UTC, like the expedition itself. Higher is better.
        case daily = "ws.daily"
        /// Best Streak game score. Higher is better.
        case streak = "ws.streak"
        /// Longest Higher or lower run, any measure. Higher is better.
        case higherLower = "ws.higherlower"
        /// Countries surveyed, out of 195. Higher is better.
        case surveyed = "ws.surveyed"
    }

    static func achievementID(_ medalID: String) -> String { "ws.medal.\(medalID)" }

    private(set) var isAuthenticated = false
    private var presentedSignIn = false
    /// Game Center's own sheet, until Home is free to show it.
    private var signIn: UIViewController?
    private var homeIsFree: () -> Bool = { false }
    private weak var progress: ProgressStore?

    /// Starts the quiet sign-in. Game Center shows its own sheet at most once per launch, and only over
    /// Home: one that arrives during a game waits for the next call.
    /// Call once the first-launch intro is done, so the Game Center sheet never covers it.
    func start(progress: ProgressStore, homeIsFree: @escaping () -> Bool) {
        guard self.progress == nil else {
            presentSignIn()
            return
        }
        self.progress = progress
        self.homeIsFree = homeIsFree
        #if DEBUG
        if ProcessInfo.processInfo.arguments.contains("-wsDemo") { return }
        #endif
        GKLocalPlayer.local.authenticateHandler = { [weak self] controller, _ in
            Task { @MainActor in
                guard let self else { return }
                if let controller, !self.presentedSignIn {
                    self.signIn = controller
                    self.presentSignIn()
                    return
                }
                self.signIn = nil
                self.isAuthenticated = GKLocalPlayer.local.isAuthenticated
                GKAccessPoint.shared.isActive = false
                if self.isAuthenticated { self.syncAll() }
            }
        }
    }

    private func presentSignIn() {
        guard let signIn, !presentedSignIn, homeIsFree() else { return }
        presentedSignIn = true
        self.signIn = nil
        Self.topController()?.present(signIn, animated: true)
    }

    /// Copies what this device already holds: medals earned before sign-in and the standing totals.
    func syncAll() {
        guard isAuthenticated, let state = progress?.state else { return }
        report(medals: Array(state.medals.keys))
        submit(state.surveyedCount, to: .surveyed)
        if let streak = state.records["streak"] { submit(streak, to: .streak) }
        let higherLower = state.records.filter { $0.key.hasPrefix("higherlower:") }.map(\.value).max()
        if let higherLower { submit(higherLower, to: .higherLower) }
        if let today = state.daily[Daily.today()] { submit(today.score, to: .daily) }
    }

    /// After a finished game. `mode` nil: a score that is too late for its board.
    func gameFinished(mode: GameMode?, score: Int, run: Int, surveyed: Int, newMedals: [String]) {
        guard isAuthenticated else { return }
        switch mode {
        case .daily: submit(score, to: .daily)
        case .streak: submit(score, to: .streak)
        case .higherLower: submit(run, to: .higherLower)
        default: break
        }
        submit(surveyed, to: .surveyed)
        report(medals: newMedals)
    }

    /// Opens Game Center on the leaderboards. Signed out, the Progress tab says where to sign in instead.
    func showDashboard() {
        guard isAuthenticated else { return }
        GKAccessPoint.shared.trigger(state: .leaderboards) {}
    }

    private func submit(_ value: Int, to board: Board) {
        guard value > 0 else { return }
        Task {
            try? await GKLeaderboard.submitScore(value, context: 0, player: GKLocalPlayer.local, leaderboardIDs: [board.rawValue])
        }
    }

    private func report(medals: [String]) {
        guard !medals.isEmpty else { return }
        let achievements = medals.map { id -> GKAchievement in
            let a = GKAchievement(identifier: Self.achievementID(id))
            a.percentComplete = 100
            a.showsCompletionBanner = false   // the game shows its own medal toast
            return a
        }
        Task { try? await GKAchievement.report(achievements) }
    }

    private static func topController() -> UIViewController? {
        let scene = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.first { $0.activationState == .foregroundActive }
            ?? UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }.first
        var top = scene?.keyWindow?.rootViewController
        while let next = top?.presentedViewController { top = next }
        return top
    }
}
