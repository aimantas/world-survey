import Foundation

/// A short wooden strike for a physical action and a pitched chime for the outcome.
/// The same interval separates the two notes and the two impacts of a missed answer.
nonisolated enum FeedbackCue: CaseIterable, Sendable {
    case tap, correct, stamp, near, miss, lifeLost, gameOver, finish, medal

    static let missInterval = 0.085
    static let lifeInterval = 0.14
    static let sampleRate = 44_100.0

    private enum Voice { case wood, chime }

    private struct Note {
        let voice: Voice
        let frequency: Double
        let start: Double
        let length: Double
        let gain: Double
        let endFrequency: Double

        init(_ voice: Voice, _ frequency: Double, at start: Double, length: Double, gain: Double, to end: Double? = nil) {
            self.voice = voice
            self.frequency = frequency
            self.start = start
            self.length = length
            self.gain = gain
            self.endFrequency = end ?? frequency
        }
    }

    private var notes: [Note] {
        switch self {
        case .tap:
            [Note(.wood, 780, at: 0, length: 0.055, gain: 0.15, to: 680)]
        case .correct:
            [Note(.chime, 587.33, at: 0, length: 0.17, gain: 0.24),
             Note(.chime, 880, at: 0.078, length: 0.24, gain: 0.20)]
        case .stamp:
            [Note(.wood, 310, at: 0, length: 0.13, gain: 0.34, to: 156),
             Note(.chime, 587.33, at: 0.032, length: 0.20, gain: 0.21),
             Note(.chime, 880, at: 0.11, length: 0.23, gain: 0.20),
             Note(.chime, 1174.66, at: 0.19, length: 0.28, gain: 0.14)]
        case .near:
            [Note(.chime, 493.88, at: 0, length: 0.14, gain: 0.18),
             Note(.chime, 440, at: 0.088, length: 0.20, gain: 0.16)]
        case .miss:
            [Note(.wood, 420, at: 0, length: 0.12, gain: 0.32, to: 340),
             Note(.wood, 315, at: Self.missInterval, length: 0.17, gain: 0.29, to: 215)]
        case .lifeLost:
            [Note(.wood, 388, at: 0, length: 0.15, gain: 0.34, to: 290),
             Note(.chime, 440, at: 0, length: 0.20, gain: 0.14),
             Note(.wood, 280, at: Self.lifeInterval, length: 0.22, gain: 0.35, to: 165),
             Note(.chime, 293.66, at: Self.lifeInterval, length: 0.27, gain: 0.16)]
        case .gameOver:
            [Note(.wood, 350, at: 0, length: 0.17, gain: 0.35, to: 220),
             Note(.chime, 440, at: 0, length: 0.23, gain: 0.18),
             Note(.chime, 349.23, at: 0.12, length: 0.23, gain: 0.22),
             Note(.wood, 235, at: 0.26, length: 0.27, gain: 0.31, to: 140),
             Note(.chime, 293.66, at: 0.26, length: 0.42, gain: 0.21)]
        case .finish:
            [Note(.chime, 440, at: 0, length: 0.23, gain: 0.22),
             Note(.chime, 587.33, at: 0.085, length: 0.26, gain: 0.21),
             Note(.chime, 739.99, at: 0.17, length: 0.25, gain: 0.17),
             Note(.chime, 880, at: 0.26, length: 0.36, gain: 0.20)]
        case .medal:
            [Note(.wood, 550, at: 0, length: 0.09, gain: 0.18),
             Note(.chime, 739.99, at: 0, length: 0.20, gain: 0.17),
             Note(.chime, 880, at: 0.087, length: 0.25, gain: 0.18),
             Note(.chime, 1174.66, at: 0.18, length: 0.41, gain: 0.17)]
        }
    }

    /// Mono PCM with a short attack, faster decay on the upper partials, and a quiet release.
    func samples() -> [Float] {
        let notes = self.notes
        let rate = Self.sampleRate
        let duration = notes.map { $0.start + $0.length }.max() ?? 0
        var output = [Float](repeating: 0, count: Int(ceil(duration * rate)))
        for note in notes {
            let first = Int(note.start * rate)
            let count = Int(note.length * rate)
            let wood = note.voice == .wood
            let attack = (wood ? 0.0015 : 0.004) * rate
            let partial = wood ? 2.71 : 2.003
            var phase = 0.0
            for index in 0..<count {
                let t = Double(index) / Double(count)
                let frequency = note.frequency + (note.endFrequency - note.frequency) * t
                phase += 2 * .pi * frequency / rate
                let envelope = min(1, Double(index) / attack) * exp(-4.8 * t)
                    * min(1, Double(count - index - 1) / (0.008 * rate))
                let overtones = (wood ? 0.51 : 0.27) * sin(phase * partial)
                    + (wood ? 0.22 : 0.09) * sin(phase * (wood ? 4.12 : 3.01))
                let sample = sin(phase) + overtones * exp(-6 * t)
                output[first + index] += Float(sample * note.gain * envelope)
            }
        }
        return output
    }
}
