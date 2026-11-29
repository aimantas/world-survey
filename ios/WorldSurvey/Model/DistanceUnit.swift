import Foundation
import simd

/// Kilometres or miles, chosen in Settings. Defaults to the device's measurement system.
nonisolated enum DistanceUnit: String, Codable, CaseIterable, Sendable {
    case km, mi

    static var deviceDefault: DistanceUnit {
        Locale.current.measurementSystem == .metric ? .km : .mi
    }

    var label: String { rawValue }

    func value(km: Double) -> Double { self == .mi ? km / 1.609344 : km }

    private var unit: UnitLength { self == .mi ? .miles : .kilometers }

    /// "< 1 km", "4.2 km", "1,240 mi", written the way the app's language writes them.
    func format(km: Double) -> String {
        let v = value(km: km)
        if v < 1 { return String(localized: "< 1 \(label)") }
        let digits = v < 10 ? 1 : 0
        let shown = digits == 1 ? (v * 10).rounded() / 10 : v.rounded()
        return Measurement(value: shown, unit: unit)
            .formatted(.measurement(width: .abbreviated, usage: .asProvided, numberFormatStyle: .number.precision(.fractionLength(digits))))
    }
}
