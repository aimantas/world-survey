import SwiftUI

/// The atlas, list first: every country A to Z with its flag and capital, filtered by region or by a
/// search. A tap opens its survey card and turns the globe to it; Back returns to the list.
/// A tap on the globe opens a country here too.
struct AtlasPanel: View {
    @Environment(AppModel.self) private var model
    @State private var query = ""
    @State private var region = "World"
    @FocusState private var searching: Bool

    var body: some View {
        let selected = model.atlasSelection
        VStack(spacing: 0) {
            if let selected {
                PanelHeader(title: String(localized: "Atlas"), detail: WorldData.regionName(selected.region), back: { model.closeAtlasCard() })
                ScrollView {
                    CountryCard(country: selected, select: select)
                        .padding(16)
                }
                .scrollBounceBehavior(.basedOnSize)
                .containerRelativeFrame(.vertical) { height, _ in height * 0.36 }
                .transition(.opacity)
            } else {
                PanelHeader(title: String(localized: "Atlas"), detail: String(localized: "\(listed.count) countries"))
                searchField
                regionChips
                countryList
                    .containerRelativeFrame(.vertical) { height, _ in height * 0.42 }
            }
        }
        .sheetCard()
        .animation(.snappy(duration: 0.25), value: model.atlasSelection?.iso3)
    }

    // MARK: - List

    /// The search wins over the region; otherwise the region's countries A to Z.
    private var listed: [Country] {
        if !query.trimmingCharacters(in: .whitespaces).isEmpty {
            return model.data.search(query).filter(\.sovereign)
        }
        return model.data.sovereign
            .filter { region == "World" || $0.region == region }
            .sorted { $0.name.localizedStandardCompare($1.name) == .orderedAscending }
    }

    /// Countries grouped under their first letter (accents folded), in list order.
    private var sections: [(letter: String, countries: [Country])] {
        var out: [(letter: String, countries: [Country])] = []
        for country in listed {
            let letter = String(country.name.prefix(1)).folding(options: [.diacriticInsensitive, .caseInsensitive], locale: .current).uppercased()
            if out.last?.letter == letter { out[out.count - 1].countries.append(country) } else { out.append((letter, [country])) }
        }
        return out
    }

    private var countryList: some View {
        ScrollView {
            LazyVStack(alignment: .leading, spacing: 0, pinnedViews: [.sectionHeaders]) {
                if listed.isEmpty {
                    Text("No country or capital matches.")
                        .font(.note(.subheadline))
                        .foregroundStyle(Theme.waterInk)
                        .padding(16)
                }
                let searchingNow = !query.trimmingCharacters(in: .whitespaces).isEmpty
                ForEach(sections, id: \.letter) { section in
                    Section {
                        ForEach(section.countries) { country in
                            row(country)
                        }
                    } header: {
                        if !searchingNow {
                            Text(section.letter)
                                .font(.system(.caption, weight: .bold).width(.condensed))
                                .foregroundStyle(Theme.ink3)
                                .padding(.horizontal, 16)
                                .frame(maxWidth: .infinity, minHeight: 24, alignment: .leading)
                                .background(Theme.paperDeep.opacity(0.95))
                                .accessibilityAddTraits(.isHeader)
                        }
                    }
                }
            }
        }
        .scrollDismissesKeyboard(.immediately)
    }

    private func row(_ country: Country) -> some View {
        let surveyed = model.progress.state.isSurveyed(country.iso3)
        return Button {
            select(country)
        } label: {
            HStack(spacing: 12) {
                FlagView(country: country, height: 24)
                VStack(alignment: .leading, spacing: 1) {
                    Text(country.name)
                        .font(.subheadline.weight(.semibold))
                        .foregroundStyle(Theme.ink)
                        .lineLimit(1)
                    Text(country.capital ?? WorldData.regionName(country.region))
                        .font(.note(.footnote))
                        .foregroundStyle(Theme.waterInk)
                        .lineLimit(1)
                }
                Spacer(minLength: 6)
                if surveyed {
                    Image(systemName: "checkmark.seal.fill")
                        .foregroundStyle(Theme.surveyed)
                        .accessibilityLabel("Surveyed")
                }
                Image(systemName: "chevron.right")
                    .font(.caption.weight(.bold))
                    .foregroundStyle(Theme.ink3)
            }
            .padding(.horizontal, 16)
            .frame(minHeight: 52)
            .contentShape(.rect)
        }
        .buttonStyle(.plain)
        .overlay(alignment: .bottom) { Rectangle().fill(Theme.hair).frame(height: 1).padding(.leading, 16) }
    }

    // MARK: - Search and region

    private var searchField: some View {
        HStack(spacing: 8) {
            Image(systemName: "magnifyingglass")
                .foregroundStyle(Theme.ink3)
                .accessibilityHidden(true)
            TextField("Country or capital", text: $query)
                .font(.body)
                .foregroundStyle(Theme.ink)
                .focused($searching)
                .autocorrectionDisabled()
                .textInputAutocapitalization(.words)
                .submitLabel(.search)
                .onSubmit {
                    if let first = listed.first { select(first) }
                }
            if !query.isEmpty {
                Button("Clear search", systemImage: "xmark.circle.fill") {
                    query = ""
                }
                .labelStyle(.iconOnly)
                .foregroundStyle(Theme.ink3)
                .frame(width: 44, height: 44)
            }
        }
        .padding(.horizontal, 14)
        .frame(minHeight: 48)
        .overlay(alignment: .bottom) { Rectangle().fill(Theme.hair).frame(height: 1) }
    }

    private var regionChips: some View {
        ScrollView(.horizontal) {
            HStack(spacing: 6) {
                ForEach(WorldData.regions, id: \.self) { r in
                    let on = region == r
                    Button {
                        region = r
                        model.globe.overview(region: r)
                    } label: {
                        Text(WorldData.regionName(r))
                            .font(.system(.footnote, weight: .semibold))
                            .foregroundStyle(on ? Theme.card : Theme.ink)
                            .padding(.horizontal, 12)
                            .frame(minHeight: 34)
                            .background(on ? Theme.ink : Theme.card)
                            .overlay { Rectangle().strokeBorder(Theme.ink, lineWidth: on ? 0 : 1) }
                    }
                    .buttonStyle(.plain)
                    .accessibilityAddTraits(on ? [.isButton, .isSelected] : .isButton)
                }
            }
            .padding(.horizontal, 14)
            .padding(.vertical, 8)
        }
        .scrollIndicators(.hidden)
        .overlay(alignment: .bottom) { Rectangle().fill(Theme.hair).frame(height: 1) }
        .sensoryFeedback(.selection, trigger: region) { _, _ in model.feedback.hapticsOn }
    }

    private func select(_ country: Country) {
        searching = false
        query = ""
        model.showInAtlas(country)
    }
}
