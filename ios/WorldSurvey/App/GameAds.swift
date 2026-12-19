import GoogleMobileAds
import Observation
import UIKit
import UserMessagingPlatform

/// One preloaded, single-use ad. Loading never delays a game or its report.
@MainActor
@Observable
final class GameAds: NSObject, FullScreenContentDelegate {
    private(set) var needsPrivacyOptions = false
    private(set) var showingPrivacyOptions = false

    @ObservationIgnored private let unitID: String?
    @ObservationIgnored private var started = false
    @ObservationIgnored private var refreshing = false
    @ObservationIgnored private var updatedConsent = false
    @ObservationIgnored private var loading: Task<Void, Never>?
    @ObservationIgnored private var loaded: (ad: InterstitialAd, date: Date)?
    @ObservationIgnored private var presenting: InterstitialAd?
    @ObservationIgnored private var gameBreak = GameBreak()

    override init() {
        let bundle = Bundle.main
        let app = bundle.object(forInfoDictionaryKey: "GADApplicationIdentifier") as? String ?? ""
        let unit = bundle.object(forInfoDictionaryKey: "WSInterstitialUnitID") as? String ?? ""
        let process = ProcessInfo.processInfo
        var enabled = Self.configured(app: app, unit: unit) && process.environment["XCTestConfigurationFilePath"] == nil
        #if DEBUG
        // Never send a production request from a developer build or a screenshot session.
        enabled = enabled && unit == "ca-app-pub-3940256099942544/4411468910"
            && (!process.arguments.contains("-wsDemo") || UserDefaults.standard.bool(forKey: "wsTestAds"))
        #else
        enabled = enabled && !app.hasPrefix("ca-app-pub-3940256099942544")
        #endif
        unitID = enabled ? unit : nil
        super.init()
    }

    static func configured(app: String, unit: String) -> Bool {
        guard let match = app.wholeMatch(of: /ca-app-pub-([0-9]{16})~[0-9]{10}/) else { return false }
        return unit.wholeMatch(of: /ca-app-pub-([0-9]{16})\/[0-9]{10}/)?.1 == match.1
    }

    private var presenter: UIViewController? {
        let scene = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
            .first { $0.activationState == .foregroundActive }
        guard let root = scene?.keyWindow?.rootViewController, root.presentedViewController == nil,
              root.viewIfLoaded?.window != nil else { return nil }
        return root
    }

    /// Refresh UMP once per launch. If a game starts while the form loads, wait for Home.
    func prepare(atHome: () -> Bool) async {
        guard unitID != nil, !refreshing, !showingPrivacyOptions else { return }
        refreshing = true
        defer { refreshing = false }
        let info = ConsentInformation.shared
        do {
            if !updatedConsent {
                let parameters = RequestParameters()
                #if DEBUG && targetEnvironment(simulator)
                // Let automated demo runs exercise an ad without answering a consent form.
                if UserDefaults.standard.bool(forKey: "wsTestAds"),
                   UserDefaults.standard.string(forKey: "wsDemo") == "survival-results" {
                    let debug = DebugSettings()
                    debug.geography = .other
                    parameters.debugSettings = debug
                }
                #endif
                try await info.requestConsentInfoUpdate(with: parameters)
                updatedConsent = true
            }
            if info.consentStatus == .required {
                let form = try await ConsentForm.load()
                guard atHome(), let presenter else { return }
                try await form.present(from: presenter)
            }
        } catch {
            // UMP can retain valid choices from an earlier launch while offline.
            #if DEBUG
            print("Ad privacy update unavailable: \(error.localizedDescription)")
            #endif
        }
        refreshPrivacy()
    }

    func showPrivacyOptions() async throws {
        guard needsPrivacyOptions, !showingPrivacyOptions else { return }
        showingPrivacyOptions = true
        loading?.cancel()
        loading = nil
        loaded = nil
        defer {
            showingPrivacyOptions = false
            refreshPrivacy()
        }
        try await ConsentForm.presentPrivacyOptionsForm(from: nil)
    }

    private func refreshPrivacy() {
        needsPrivacyOptions = ConsentInformation.shared.privacyOptionsRequirementStatus == .required
        guard ConsentInformation.shared.canRequestAds else { return }
        if !started {
            started = true
            let configuration = MobileAds.shared.requestConfiguration
            configuration.publisherPrivacyPersonalizationState = .disabled
            configuration.maxAdContentRating = .general
            configuration.setPublisherFirstPartyIDEnabled(false)
            configuration.coarseLocationCollectionEnabled = false
            MobileAds.shared.start(completionHandler: nil)
        }
        preload()
    }

    func preload() {
        guard started, let unitID, !showingPrivacyOptions, ConsentInformation.shared.canRequestAds,
              presenting == nil, loading == nil else { return }
        if let loaded, Date.now.timeIntervalSince(loaded.date) < 3600 { return }
        loaded = nil
        loading = Task { [weak self] in
            defer { if !Task.isCancelled { self?.loading = nil } }
            do {
                let ad = try await InterstitialAd.load(with: unitID, request: Request())
                guard let self, !Task.isCancelled, ConsentInformation.shared.canRequestAds else { return }
                ad.fullScreenContentDelegate = self
                self.loaded = (ad, .now)
                #if DEBUG
                print("After game interstitial loaded")
                #endif
            } catch {
                #if DEBUG
                print("Interstitial unavailable: \(error.localizedDescription)")
                #endif
            }
        }
    }

    /// True while the after-game interstitial covers the screen (the rating sheet waits for it).
    var isShowingAd: Bool { presenting != nil }

    func gameFinished(_ summary: GameSummary, games: Int) {
        guard gameBreak.allowsAd(mode: summary.config.mode, answers: summary.results.count, games: games, now: .now),
              let loaded, Date.now.timeIntervalSince(loaded.date) < 3600,
              !showingPrivacyOptions, ConsentInformation.shared.canRequestAds, let presenter else { return }
        self.loaded = nil
        presenting = loaded.ad
        loaded.ad.present(from: presenter)
    }

    func adWillPresentFullScreenContent(_ ad: FullScreenPresentingAd) {
        #if DEBUG
        print("After game interstitial presented")
        #endif
    }

    func adDidDismissFullScreenContent(_ ad: FullScreenPresentingAd) {
        gameBreak.closed(at: .now)
        presenting = nil
        preload()
    }

    func ad(_ ad: FullScreenPresentingAd, didFailToPresentFullScreenContentWithError error: Error) {
        #if DEBUG
        print("After game interstitial presentation failed: \(error.localizedDescription)")
        #endif
        presenting = nil
        preload()
    }
}
