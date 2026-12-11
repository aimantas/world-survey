import AVFoundation
import UIKit

/// Audio and haptics are independent. Neither channel queues feedback for a previous answer.
final class Feedback {
    var soundOn = true {
        didSet { if !soundOn, player.isPlaying { player.stop() } }
    }
    var hapticsOn = true {
        didSet { if !hapticsOn { secondImpact?.cancel() } }
    }

    private let engine = AVAudioEngine()
    private let player = AVAudioPlayerNode()
    private var buffers: [FeedbackCue: AVAudioPCMBuffer] = [:]
    private let format = AVAudioFormat(standardFormatWithSampleRate: FeedbackCue.sampleRate, channels: 1)
    private let light = UIImpactFeedbackGenerator(style: .light)
    private let soft = UIImpactFeedbackGenerator(style: .soft)
    private let rigid = UIImpactFeedbackGenerator(style: .rigid)
    private let heavy = UIImpactFeedbackGenerator(style: .heavy)
    private let notify = UINotificationFeedbackGenerator()
    private var secondImpact: Task<Void, Never>?

    func play(_ cue: FeedbackCue) {
        secondImpact?.cancel()
        if soundOn, let buffer = buffer(for: cue), prepareAudio() {
            player.scheduleBuffer(buffer, at: nil, options: .interrupts)
            if !player.isPlaying { player.play() }
        }
        if hapticsOn { vibrate(cue) }
    }

    func stop() {
        secondImpact?.cancel()
        if player.isPlaying { player.stop() }
    }

    private func vibrate(_ cue: FeedbackCue) {
        switch cue {
        case .tap: light.impactOccurred(intensity: 0.45)
        case .correct: light.impactOccurred(intensity: 0.8)
        case .stamp: rigid.impactOccurred(intensity: 0.7)
        case .near: soft.impactOccurred(intensity: 0.55)
        case .miss: doubleImpact(after: FeedbackCue.missInterval, endingWith: light)
        case .lifeLost: doubleImpact(after: FeedbackCue.lifeInterval, endingWith: heavy)
        case .gameOver: notify.notificationOccurred(.error)
        case .finish, .medal: notify.notificationOccurred(.success)
        }
    }

    private func doubleImpact(after interval: TimeInterval, endingWith impact: UIImpactFeedbackGenerator) {
        rigid.impactOccurred()
        impact.prepare()
        secondImpact = Task {
            try? await Task.sleep(for: .seconds(interval))
            guard !Task.isCancelled else { return }
            impact.impactOccurred()
        }
    }

    /// Render each sound only when first used. The game has no audio assets to download.
    private func buffer(for cue: FeedbackCue) -> AVAudioPCMBuffer? {
        if let buffer = buffers[cue] { return buffer }
        guard let format else { return nil }
        let samples = cue.samples()
        let frames = AVAudioFrameCount(samples.count)
        guard let buffer = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: frames),
              let channel = buffer.floatChannelData?[0] else { return nil }
        buffer.frameLength = frames
        samples.withUnsafeBufferPointer { source in
            if let base = source.baseAddress { channel.update(from: base, count: source.count) }
        }
        buffers[cue] = buffer
        return buffer
    }

    /// Reassert ambient playback after interruptions or interstitials. Respect Silent Mode and music.
    private func prepareAudio() -> Bool {
        guard let format else { return false }
        do {
            let session = AVAudioSession.sharedInstance()
            if session.category != .ambient { try session.setCategory(.ambient) }
            if player.engine == nil {
                engine.attach(player)
                engine.connect(player, to: engine.mainMixerNode, format: format)
            }
            if !engine.isRunning { try engine.start() }
            return true
        } catch {
            return false
        }
    }
}
