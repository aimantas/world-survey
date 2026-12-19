import SwiftUI

/// Region and level in one control, on the Play tab and in the game picker. Choosing a region turns the globe to it.
struct ScopeMenu: View {
    @Environment(AppModel.self) private var model

    var body: some View {
        Menu {
            Picker("Region", selection: Binding(get: { model.region }, set: { model.setRegion($0) })) {
                ForEach(WorldData.regions, id: \.self) { region in
                    Text(LocalizedStringKey(region)).tag(region)
                }
            }
            Picker("Level", selection: Binding(get: { model.difficulty }, set: { model.setDifficulty($0) })) {
                ForEach(Difficulty.allCases) { level in
                    Text(level.label).tag(level)
                }
            }
        } label: {
            MenuTag(WorldData.regionName(model.region), model.difficulty.label)
        }
        .accessibilityLabel("Region and level")
        .accessibilityValue("\(WorldData.regionName(model.region)), \(model.difficulty.label)")
        .sensoryFeedback(.selection, trigger: model.region) { _, _ in model.feedback.hapticsOn }
        .sensoryFeedback(.selection, trigger: model.difficulty) { _, _ in model.feedback.hapticsOn }
    }
}
