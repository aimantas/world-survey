import Foundation

/// Which countries of a region the Atlas lists.
enum AtlasFilter: String, CaseIterable, Identifiable {
    case all, missing, due

    var id: String { rawValue }

    var label: String {
        switch self {
        case .all: String(localized: "All countries")
        case .missing: String(localized: "Not surveyed")
        case .due: String(localized: "Due for review")
        }
    }
}
