import Foundation
import Testing
@testable import WorldSurvey

@MainActor
struct StoreUpdateTests {
    @Test func numericVersionsAndDismissal() throws {
        let suite = "updates-\(UUID().uuidString)"
        let defaults = try #require(UserDefaults(suiteName: suite))
        defer { defaults.removePersistentDomain(forName: suite) }
        let update = StoreUpdate(appID: 123, defaults: defaults)
        #expect(update.storeURL.absoluteString == "https://apps.apple.com/app/id123")
        for version in ["1.9", "1.9.0", "1.8.99", "2..1", "2.a", "2.0-beta", "-2", "2.0.0.1"] {
            update.offer(version, installed: "1.9")
            #expect(update.availableVersion == nil)
        }
        update.offer("1.10", installed: "1.9.9")
        #expect(update.availableVersion == "1.10")
        update.dismiss()
        #expect(update.availableVersion == nil)
        let reopened = StoreUpdate(appID: 123, defaults: defaults)
        reopened.offer("1.10.0", installed: "1.9")
        #expect(reopened.availableVersion == nil)
        reopened.offer("1.10.1", installed: "1.9")
        #expect(reopened.availableVersion == "1.10.1")
        reopened.offer("1.10.1", installed: "1.10.1")
        #expect(reopened.availableVersion == nil)
    }

    @Test func appleStorefrontAndDeviceCompatibility() {
        #expect(StoreUpdate.countryCode("LTU") == "LT")
        #expect(StoreUpdate.countryCode("GBR") == "GB")
        #expect(StoreUpdate.countryCode("USA") == "US")
        #expect(StoreUpdate.countryCode("ZZZ") == nil)
        let os = OperatingSystemVersion(majorVersion: 18, minorVersion: 2, patchVersion: 1)
        #expect(StoreUpdate.compatible(minimum: "18", system: os))
        #expect(StoreUpdate.compatible(minimum: "18.2.1", system: os))
        #expect(!StoreUpdate.compatible(minimum: "18.2.2", system: os))
        #expect(!StoreUpdate.compatible(minimum: "18.10", system: os))
        #expect(!StoreUpdate.compatible(minimum: "", system: os))
    }

    @Test func attemptsAreLimitedAcrossLaunches() throws {
        let suite = "update-frequency-\(UUID().uuidString)"
        let defaults = try #require(UserDefaults(suiteName: suite))
        defer { defaults.removePersistentDomain(forName: suite) }
        let start = Date.now
        let update = StoreUpdate(appID: 123, defaults: defaults)
        #expect(update.reserveCheck(now: start))
        let reopened = StoreUpdate(appID: 123, defaults: defaults)
        #expect(!reopened.reserveCheck(now: start.addingTimeInterval(86_399)))
        #expect(reopened.reserveCheck(now: start.addingTimeInterval(86_400)))
    }
}
