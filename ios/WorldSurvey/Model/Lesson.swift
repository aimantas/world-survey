import Foundation

nonisolated struct Lesson: Codable, Identifiable, Hashable, Sendable {
    let slug: String
    let region: String
    let group: String
    /// In the app's language; `englishName` keeps the original.
    var name: String
    let number: Int
    let iso3: [String]
    var englishName: String? = nil
    var id: String { slug }
}
