import Foundation
import Testing
@testable import WorldSurvey

@MainActor
struct FeedbackTests {
    @Test func lostLivesOverrideDistanceMedalsAndFinalRoundCelebrations() throws {
        let data = try WorldData()
        let round = Round(id: 1, kind: .find, country: try #require(data.country("BRA")))
        func cue(_ grade: Grade, lives: Int? = nil, last: Bool = false,
                 medal: Bool = false, first: Bool = false) -> FeedbackCue {
            let result = RoundResult(round: round, correct: grade == .perfect, points: 0, grade: grade, ms: 500,
                                     km: nil, picked: nil, guess: nil, timeBonus: 0, newlySurveyed: first)
            return result.feedbackCue(livesRemaining: lives, isLast: last, earnedMedal: medal)
        }
        #expect(cue(.close) == .near)
        #expect(cue(.far) == .miss)
        #expect(cue(.miss, last: true) == .miss)
        #expect(cue(.close, lives: 2) == .lifeLost)
        #expect(cue(.miss, lives: 1) == .lifeLost)
        #expect(cue(.close, lives: 0, last: true, medal: true) == .gameOver)
        #expect(cue(.miss, lives: 0, last: true) == .gameOver)
        #expect(cue(.perfect, lives: 1) == .correct)
        #expect(cue(.perfect, first: true) == .stamp)
        #expect(cue(.perfect, medal: true) == .medal)
        #expect(cue(.perfect, last: true) == .finish)
    }

    @Test func soundsStartAndEndQuietlyWithoutClipping() {
        for cue in FeedbackCue.allCases {
            let samples = cue.samples()
            #expect(samples.first == 0)
            #expect(samples.last == 0)
            let peak = samples.map { abs($0) }.max() ?? 0
            #expect(peak > 0.05 && peak < 1)
            let finite = samples.allSatisfy { $0.isFinite }
            #expect(finite)
        }
    }
}
