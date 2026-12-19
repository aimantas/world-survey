import SwiftUI

/// The atlas, list first: every country A to Z with its flag and capital, by region and by what is still to
/// survey or review, or found by a search. A tap opens its survey card and turns the globe to it; Back returns
/// to the same place in the list.
/// A tap on the globe opens a country here too.
struct AtlasPanel: View {
    @Environment(AppModel.self) private var model
    @FocusState private var searching: Bool

    var body: some View {
        @Bindable var model = model
        VStack(spacing: 0) {
            if let selected = model.atlasSelection {
                PanelHeader(title: String(localized: "Atlas"), detail: WorldData.regionName(selected.region), back: { model.closeAtlasCard() })
                ScrollView {
                    CountryCard(country: selected, select: select)
                        .padding(16)
                }
                .scrollBounceBehavior(.basedOnSize)
                .scrollEndFade()
                .containerRelativeFrame(.vertical) { height, _ in height * 0.46 }
                .transition(.opacity)
            } else {
                let countries = model.atlasCountries
                if model.isSearchingAtlas {
                    PanelHeader(title: String(localized: "Atlas"), detail: String(localized: "\(countries.count) countries"))
                } else {
                    PanelHeader(title: String(localized: "Atlas")) {
                        filterMenu(count: countries.count, selection: $model.atlasFilter)
                    }
                }
                searchField(text: $model.atlasQuery, first: countries.first)
                regionChips
                countryList(countries)
                    .containerRelativeFrame(.vertical) { height, _ in height * 0.42 }
            }
        }
        .sheetCard()
        .animation(.snappy(duration: 0.25), value: model.atlasSelection?.iso3)
    }

    private func filterMenu(count: Int, selection: Binding<AtlasFilter>) -> some View {
        Menu {
            Picker("Countries", selection: selection) {
                ForEach(AtlasFilter.allCases) { filter in
                    Text(filter.label).tag(filter)
                }
            }
        } label: {
            MenuTag(model.atlasFilter.label, count.formatted(), boxHeight: 28)
        }
        .accessibilityLabel("Countries")
        .accessibilityValue("\(model.atlasFilter.label), \(count)")
        .sensoryFeedback(.selection, trigger: model.atlasFilter) { _, _ in model.feedback.hapticsOn }
    }

    // MARK: - List

    /// Countries grouped under their first letter (accents folded), in list order.
    private func sections(_ listed: [Country]) -> [(letter: String, countries: [Country])] {
        var out: [(letter: String, countries: [Country])] = []
        for country in listed {
            let letter = String(country.name.prefix(1)).folding(options: [.diacriticInsensitive, .caseInsensitive], locale: .current).uppercased()
            if out.last?.letter == letter { out[out.count - 1].countries.append(country) } else { out.append((letter, [country])) }
        }
        return out
    }

    private func countryList(_ countries: [Country]) -> some View {
        ScrollViewReader { proxy in
            ScrollView {
                LazyVStack(alignment: .leading, spacing: 0, pinnedViews: [.sectionHeaders]) {
                    if countries.isEmpty {
                        Text(model.isSearchingAtlas ? "No country or capital matches." : "Nothing left here.")
                            .font(.note(.subheadline))
                            .foregroundStyle(Theme.waterInk)
                            .padding(16)
                    }
                    ForEach(sections(countries), id: \.letter) { section in
                        Section {
                            ForEach(section.countries) { country in
                                row(country)
                            }
                        } header: {
                            if !model.isSearchingAtlas {
                                Text(section.letter)
                                    .font(.system(.caption, weight: .bold).width(.condensed))
                                    .foregroundStyle(Theme.ink3)
                                    .padding(.horizontal, 16)
                                    .frame(maxWidth: .infinity, minHeight: 24, alignment: .leading)
                                    .background(Theme.paperDeep)
                                    .accessibilityAddTraits(.isHeader)
                            }
                        }
                    }
                }
            }
            .scrollDismissesKeyboard(.immediately)
            .scrollEndFade()
            // Back from a card: the country it showed is in view again.
            .onAppear {
                if let last = model.atlasLastOpened { proxy.scrollTo(last.iso3, anchor: .center) }
            }
            .onChange(of: model.atlasRegion) { backToTop(proxy, countries) }
            .onChange(of: model.atlasFilter) { backToTop(proxy, countries) }
        }
    }

    /// Another region or filter is another list: it starts at its first country.
    private func backToTop(_ proxy: ScrollViewProxy, _ countries: [Country]) {
        guard let first = countries.first else { return }
        proxy.scrollTo(first.iso3, anchor: .bottom)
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
        .id(country.iso3)
        .overlay(alignment: .bottom) { Rectangle().fill(Theme.hair).frame(height: 1).padding(.leading, 16) }
    }

    // MARK: - Search and region

    private func searchField(text: Binding<String>, first: Country?) -> some View {
        HStack(spacing: 8) {
            Image(systemName: "magnifyingglass")
                .foregroundStyle(Theme.ink3)
                .accessibilityHidden(true)
            TextField("Country or capital", text: text, prompt: Text("Country or capital").foregroundStyle(Theme.ink3))
                .font(.body)
                .foregroundStyle(Theme.ink)
                .focused($searching)
                .autocorrectionDisabled()
                .textInputAutocapitalization(.words)
                .submitLabel(.search)
                .onSubmit {
                    if let first { select(first) }
                }
            if !text.wrappedValue.isEmpty {
                Button("Clear search", systemImage: "xmark.circle.fill") {
                    text.wrappedValue = ""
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
                    let on = model.atlasRegion == r
                    Button {
                        model.setAtlasRegion(r)
                    } label: {
                        Text(WorldData.regionName(r))
                            .font(.system(.footnote, weight: .semibold))
                            .foregroundStyle(on ? Theme.card : Theme.ink)
                            .padding(.horizontal, 12)
                            .frame(minHeight: 34)
                            .background(on ? Theme.ink : Theme.card)
                            .overlay { Rectangle().strokeBorder(Theme.ink, lineWidth: on ? 0 : 1) }
                            .frame(minHeight: 44)
                            .contentShape(.rect)
                    }
                    .buttonStyle(.plain)
                    .accessibilityAddTraits(on ? [.isButton, .isSelected] : .isButton)
                }
            }
            .padding(.horizontal, 14)
            .padding(.vertical, 3)
        }
        .scrollIndicators(.hidden)
        .overlay(alignment: .bottom) { Rectangle().fill(Theme.hair).frame(height: 1) }
        .sensoryFeedback(.selection, trigger: model.atlasRegion) { _, _ in model.feedback.hapticsOn }
    }

    private func select(_ country: Country) {
        searching = false
        model.showInAtlas(country)
    }
}
