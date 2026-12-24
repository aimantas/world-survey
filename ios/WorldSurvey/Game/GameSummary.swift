import Foundation

/// What the results sheet shows.
nonisolated struct GameSummary: Sendable {
    let config: GameConfig
    let results: [RoundResult]
    let score: Int
    let bestStreak: Int
    let misses: Int
    let rank: Rank
    let isRecord: Bool
    let previousRecord: Int
    let newMedals: [Medal]
    let newlySurveyed: Int
    let completion: SurveyCompletion?
    let lessonFirstTime: Bool
    let shareText: String?

    var correctCount: Int { results.count { $0.correct } }
    var accuracy: Double { results.isEmpty ? 0 : Double(correctCount) / Double(results.count) }
    var averageSeconds: Double { results.isEmpty ? 0 : results.map(\.ms).reduce(0, +) / Double(results.count) / 1000 }
    var missed: [Country] {
        var seen: Set<String> = []
        return results.filter { !$0.correct }.map(\.round.country).filter { seen.insert($0.iso3).inserted }
    }
}

/// A completed map stays complete across replays, even when the last game added no color.
nonisolated struct SurveyCompletion: Sendable {
    let region: String
    let total: Int
    let next: GameConfig

    init?(config: GameConfig, progress: ProgressState, data: WorldData) {
        guard config.mode.usesRegion, config.mode != .higherLower else { return nil }
        let members = Questions.pool(data.sovereign, region: config.region)
        guard !members.isEmpty, progress.surveyed(in: members) == members.count else { return nil }

        let regions = WorldData.courseRegions
        if let index = regions.firstIndex(of: config.region) {
            let remaining = Set(data.sovereign.lazy.filter { !progress.isSurveyed($0.iso3) }.map(\.region))
            let order = regions.suffix(from: index + 1) + regions.prefix(index)
            if let destination = order.first(where: { remaining.contains($0) }) {
                region = config.region
                total = members.count
                next = GameConfig(mode: config.mode, region: destination, difficulty: config.difficulty)
                return
            }
        }

        // The entire world is mapped. Offer a tougher level or a different challenge.
        region = "World"
        total = data.sovereign.count
        switch config.difficulty {
        case .easy: next = GameConfig(mode: config.mode, difficulty: .normal)
        case .normal: next = GameConfig(mode: config.mode, difficulty: .hard)
        case .hard: next = GameConfig(mode: config.mode == .streak ? .nameIt : .streak, difficulty: .hard)
        }
    }

    func nextTitle(after config: GameConfig) -> String {
        if next.region != "World" {
            return String(localized: "Next · \(WorldData.regionName(next.region))")
        }
        let challenge = next.mode == config.mode ? next.difficulty.label : next.mode.name
        return "\(WorldData.regionName(next.region)) · \(challenge)"
    }
}
