import SwiftUI

/// Sound, haptics, units, a reset, and where the data comes from.
struct SettingsSheet: View {
    @Environment(AppModel.self) private var model
    @Environment(\.dismiss) private var dismiss
    @Environment(StoreUpdate.self) private var update
    @Environment(\.openURL) private var openURL
    @State private var settings = ProgressState.Settings()
    @State private var confirmingReset = false
    @State private var privacyUnavailable = false

    var body: some View {
        NavigationStack {
            Form {
                Group {
                    Section {
                        Button {
                            openURL(ReviewPrompt.writeReviewURL) { opened in
                                if opened { ReviewPrompt.openedReviewForm() }
                            }
                        } label: {
                            Label("Rate World Survey on the App Store", systemImage: "star.fill")
                        }
                        .accessibilityAddTraits(.isLink)
                        Link(destination: update.storeURL) {
                            Label("Check for updates", systemImage: "arrow.down.circle")
                        }
                    }
                    Section {
                        Toggle("Go to the next country automatically", isOn: $settings.autoNext)
                    } header: {
                        heading("Play")
                    } footer: {
                        note("After 3 seconds, or 8 after a miss. Touch the card to stay. Off with VoiceOver and very large text.")
                    }
                    Section {
                        Toggle("Sound", isOn: $settings.sound)
                        Toggle("Haptics", isOn: $settings.haptics)
                    } header: {
                        heading("Feedback")
                    }
                    Section {
                        Picker("Distances", selection: $settings.units) {
                            Text("Automatic").tag(DistanceUnit?.none)
                            Text("Kilometres").tag(DistanceUnit?.some(.km))
                            Text("Miles").tag(DistanceUnit?.some(.mi))
                        }
                    }
                    Section {
                        Button("Reset progress", role: .destructive) {
                            confirmingReset = true
                        }
                    } footer: {
                        note("Your progress is saved on this device.")
                    }
                    Section {
                        if model.ads.needsPrivacyOptions {
                            Button("Ad privacy options") {
                                Task {
                                    do { try await model.ads.showPrivacyOptions() }
                                    catch { privacyUnavailable = true }
                                }
                            }
                            .disabled(model.ads.showingPrivacyOptions)
                        }
                        if let url = AppLanguage.current.appPage("privacy/") {
                            Link("Privacy policy", destination: url)
                        }
                    } footer: {
                        note("Play offline. When online, you may see a non-personalized ad after a game.")
                    }
                    Section {
                        ForEach(model.data.sources) { source in
                            VStack(alignment: .leading, spacing: 3) {
                                Text(source.name)
                                    .font(.subheadline.weight(.semibold))
                                Text(source.what)
                                    .font(.footnote)
                                    .foregroundStyle(Theme.ink3)
                                Text("\(source.licence) · retrieved \(source.retrieved)")
                                    .font(.caption)
                                    .foregroundStyle(Theme.ink3)
                            }
                            .accessibilityElement(children: .combine)
                        }
                    } header: {
                        heading("Sources")
                    }
                    Section {
                        if model.screen != .play {
                            Button("Show the intro again") {
                                UserDefaults.standard.set(false, forKey: "wsOnboarded")
                                dismiss()
                            }
                        }
                        if let url = AppLanguage.current.appPage() {
                            Link("Support", destination: url)
                        }
                        if let url = URL(string: "https://geography.aimantas.com/\(AppLanguage.current.sitePath)") {
                            Link("World Survey on the web", destination: url)
                        }
                        LabeledContent("Version", value: Bundle.main.object(forInfoDictionaryKey: "CFBundleShortVersionString") as? String ?? "1.0")
                        LabeledContent("Data built", value: model.data.generated)
                    } header: {
                        heading("About")
                    } footer: {
                        note("Statistics are the latest World Bank values per country, so years differ. Boundaries are Natural Earth 1:50m de facto lines. Flags: flag-icons (MIT).")
                    }
                }
                .listRowBackground(Theme.card)
            }
            .scrollContentBackground(.hidden)
            .background(Theme.paper)
            .navigationTitle("Settings")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button("Done") { dismiss() }
                }
            }
            .alert("Ad privacy options are unavailable. Try again later.", isPresented: $privacyUnavailable) {}
            .confirmationDialog("Reset all progress?", isPresented: $confirmingReset, titleVisibility: .visible) {
                Button("Reset progress", role: .destructive) {
                    model.progress.reset()
                    model.refreshSurvey()
                }
            } message: {
                Text("Surveyed countries, records, medals and lessons are erased. This cannot be undone.")
            }
        }
        .onAppear {
            settings = model.progress.settings
        }
        .onChange(of: settings) {
            model.progress.settings = settings
            model.applySettings()
        }
    }

    private func heading(_ text: LocalizedStringKey) -> some View {
        Text(text).fieldLabelStyle()
    }

    private func note(_ text: LocalizedStringKey) -> some View {
        Text(text).foregroundStyle(Theme.ink3)
    }
}
