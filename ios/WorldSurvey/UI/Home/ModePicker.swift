import SwiftUI

/// The games inside a tile that holds several: Survival, Flags, Capitals, or the measures of Higher or lower.
/// One tap starts the game with the region and level chosen at the top, which the Play tab shares.
struct ModePicker: View {
    @Environment(AppModel.self) private var model
    @Environment(\.dismiss) private var dismiss
    let group: ModeGroup

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 10) {
                    scope
                        .padding(.bottom, 4)
                    if group == .survival {
                        let best = model.best(for: .survival).map { String(localized: "\($0) correct") }
                        row(String(localized: "3 lives"), GameMode.survival.blurb,
                            best: best.map { String(localized: "Best \($0)") }, hearts: 3) {
                            model.startMode(.survival)
                        }
                        row(String(localized: "1 life") + " · " + GameMode.streak.name,
                            String(localized: "Mixed rounds. One miss ends the run."),
                            best: model.best(for: .streak).map { String(localized: "Best \($0.formatted())") }, hearts: 1) {
                            model.startMode(.streak)
                        }
                    } else if group == .higherLower {
                        ForEach(HigherLowerPreset.allCases) { preset in
                            row(preset.name, preset.blurb, best: model.best(for: .higherLower, preset: preset).map { String(localized: "Best run \($0)") }) {
                                model.startMode(.higherLower, preset: preset)
                            }
                        }
                    } else {
                        ForEach(group.modes) { mode in
                            row(mode.name, mode.blurb, best: model.best(for: mode).map { String(localized: "Best \($0.formatted())") }) {
                                model.startMode(mode)
                            }
                        }
                    }
                }
                .padding(16)
            }
            .background(Theme.paper)
            .navigationTitle(group.name)
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Close", systemImage: "xmark") { dismiss() }
                }
            }
        }
        .presentationDetents(group == .higherLower ? [.large] : [.medium, .large])
    }

    /// The region and level every row below starts with, and that its best score belongs to.
    private var scope: some View {
        VStack(alignment: .leading, spacing: 2) {
            Text("Region and level")
                .fieldLabelStyle()
                .accessibilityHidden(true)
            ScopeMenu()
            if group == .flags {
                Text("Lookalike flags uses its own set of 25 groups.")
                    .font(.note(.subheadline))
                    .foregroundStyle(Theme.waterInk)
                    .fixedSize(horizontal: false, vertical: true)
            }
        }
    }

    private func row(_ name: String, _ blurb: String, best: String?, hearts: Int = 0, start: @escaping () -> Void) -> some View {
        Button(action: start) {
            HStack(spacing: 12) {
                VStack(alignment: .leading, spacing: 3) {
                    HStack(spacing: 8) {
                        Text(name)
                            .font(.system(.subheadline, weight: .bold).width(.expanded))
                            .textCase(.uppercase)
                            .tracking(1.2)
                            .foregroundStyle(Theme.ink)
                        if hearts > 0 {
                            LifeHearts(remaining: hearts, total: hearts)
                        }
                    }
                    Text(blurb)
                        .font(.note(.subheadline))
                        .foregroundStyle(Theme.waterInk)
                        .fixedSize(horizontal: false, vertical: true)
                    Text(best ?? String(localized: "Not played yet"))
                        .font(.measure(.caption))
                        .foregroundStyle(best == nil ? Theme.ink3 : Theme.surveyed)
                }
                Spacer(minLength: 8)
                Image(systemName: "play.fill")
                    .font(.footnote)
                    .foregroundStyle(Theme.card)
                    .frame(width: 34, height: 34)
                    .background(Theme.ink)
                    .accessibilityHidden(true)
            }
            .padding(12)
        }
        .buttonStyle(TileButtonStyle())
        .accessibilityHint("Starts the game")
    }
}
