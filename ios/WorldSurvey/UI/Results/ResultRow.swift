import SwiftUI

/// One round on the report: its grade, the country and the points.
struct ResultRow: View {
    let result: RoundResult
    let units: DistanceUnit

    @Environment(\.dynamicTypeSize) private var typeSize

    var body: some View {
        HStack(spacing: 10) {
            Image(systemName: result.correct ? "checkmark" : "xmark")
                .font(.caption.weight(.heavy))
                .foregroundStyle(Theme.ink)
                .frame(width: 20, height: 20)
                .background(Theme.grade(result.grade).opacity(0.24))
                .accessibilityHidden(true)
            FlagView(country: result.round.country, height: 18)
            let layout = typeSize >= .xxLarge
                ? AnyLayout(VStackLayout(alignment: .leading, spacing: 4))
                : AnyLayout(HStackLayout(spacing: 8))
            layout {
                Text(result.round.country.name)
                    .font(.subheadline)
                    .foregroundStyle(Theme.ink)
                    .fixedSize(horizontal: false, vertical: true)
                    .frame(maxWidth: .infinity, alignment: .leading)
                HStack(spacing: 8) {
                    Text(detail)
                        .font(.measure(.caption, weight: .regular))
                        .foregroundStyle(Theme.ink3)
                    if result.round.kind != .higherLower {
                        Text(result.points.formatted())
                            .font(.measure(.subheadline))
                            .foregroundStyle(result.correct ? Theme.surveyed : Theme.ink)
                            .frame(minWidth: 48, alignment: .trailing)
                    }
                }
                .layoutPriority(1)
            }
        }
        .padding(.vertical, 7)
        .overlay(alignment: .bottom) { Rectangle().fill(Theme.hair).frame(height: 1) }
        .accessibilityElement(children: .combine)
        .accessibilityLabel(spokenResult)
    }

    private var spokenResult: String {
        if result.round.kind == .higherLower { return [result.round.country.name, detail].joined(separator: ", ") }
        let verdict = result.correct ? String(localized: "\(result.round.country.name), correct, \(result.points) points") : String(localized: "\(result.round.country.name), missed, \(result.points) points")
        return [verdict, detail].joined(separator: ", ")
    }

    private var detail: String {
        if let km = result.km, km > 0 { return units.format(km: km) }
        if result.round.kind == .higherLower { return result.correct ? String(localized: "right") : String(localized: "wrong") }
        return String(localized: "\(Figures.decimal(result.ms / 1000)) s")
    }
}
