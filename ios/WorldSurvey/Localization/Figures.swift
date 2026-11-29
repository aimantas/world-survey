import Foundation

/// Numbers as the game prints them, in the app's language and the device's region. Every number goes
/// through Foundation's formatters; the words around it come from the string catalog.
nonisolated enum Figures {
    /// Big figures in words from a million up, like the site: "83.49 million", "1,43 Milliarden",
    /// "5,05 billions"; smaller ones in full: "65,300".
    static func compact(_ v: Double) -> String {
        let a = abs(v)
        guard a >= 1e6 else { return Int(v.rounded()).formatted() }
        let step = a >= 1e12 ? 1e12 : a >= 1e9 ? 1e9 : 1e6
        let digits = a / step >= 10 ? 1 : 2
        let scaled = v / step
        let text = scaled.formatted(.number.precision(.fractionLength(digits)))
        // The scale word agrees with the whole part (French and Portuguese: 1,43 million, 83,5 millions).
        let whole = Int(abs(scaled))
        switch step {
        case 1e12: return String(localized: "number.trillion \(text) \(whole)")
        case 1e9: return String(localized: "number.billion \(text) \(whole)")
        default: return String(localized: "number.million \(text) \(whole)")
        }
    }

    /// "80.8", "3,2": a fixed number of decimals, ungrouped.
    static func decimal(_ v: Double, _ digits: Int = 1) -> String {
        v.formatted(.number.precision(.fractionLength(digits)).grouping(.never))
    }

    /// A year, never grouped: "2025".
    static func year(_ y: Int) -> String {
        y.formatted(.number.grouping(.never))
    }

    /// The source line under a figure: "2025, World Bank".
    static func worldBank(_ year: Int) -> String {
        String(localized: "\(Figures.year(year)), World Bank")
    }

    /// Seconds with one decimal: "2.4 s".
    static func seconds(_ s: Double) -> String {
        Measurement(value: (s * 10).rounded() / 10, unit: UnitDuration.seconds)
            .formatted(.measurement(width: .abbreviated, usage: .asProvided, numberFormatStyle: .number.precision(.fractionLength(1))))
    }

    /// A land area in the chosen unit: "357,114 km²" or "137,882 mi²".
    static func area(km2: Double, units: DistanceUnit) -> String {
        let measurement = units == .mi
            ? Measurement(value: km2 / 2.589988, unit: UnitArea.squareMiles)
            : Measurement(value: km2, unit: UnitArea.squareKilometers)
        return measurement.formatted(.measurement(width: .abbreviated, usage: .asProvided, numberFormatStyle: .number.precision(.fractionLength(0))))
    }

    /// A list as the language writes it: "German, French and Italian" is "Deutsch, Französisch und Italienisch".
    static func list(_ items: [String]) -> String {
        items.formatted(.list(type: .and, width: .standard))
    }
}
