import SwiftUI

/// The sheet: the relief globe behind everything, the masthead along the top margin and one
/// ruled panel at the bottom that changes with the screen.
struct RootView: View {
    @Environment(AppModel.self) private var model
    @Environment(\.accessibilityReduceMotion) private var reduceMotion
    @Environment(\.scenePhase) private var scenePhase
    @State private var update = StoreUpdate(appID: 0)
    @State private var sheetHeight: CGFloat = 800
    /// False until the first-launch steps are finished or skipped. Debug runs can pass
    /// `-wsShowOnboarding YES` to see them again (a launch argument for this key itself would pin it).
    @AppStorage("wsOnboarded") private var onboarded = false

    var body: some View {
        @Bindable var model = model
        ZStack {
            Theme.paper.ignoresSafeArea()
            GlobeView(controller: model.globe)
                .ignoresSafeArea()
            VStack(spacing: 0) {
                Masthead()
                    .padding(.horizontal, 12)
                    .padding(.top, 4)
                    // Chrome stays compact at the largest text sizes; the panel below gets the room.
                    .dynamicTypeSize(...DynamicTypeSize.xLarge)
                    .opacity(onboarded ? 1 : 0)
                    .allowsHitTesting(onboarded)
                    .overlay {
                        if !onboarded {
                            HStack(spacing: 8) {
                                GlobeMark().frame(width: 24, height: 24)
                                Text("World Survey")
                                    .font(.system(.headline, weight: .heavy).width(.expanded))
                                    .textCase(.uppercase)
                                    .tracking(2.6)
                                    .foregroundStyle(Theme.ink)
                            }
                            .padding(.horizontal, 12)
                            .frame(minHeight: 40)
                            .background(Theme.paper.opacity(0.92))
                            .accessibilityElement(children: .combine)
                            .accessibilityAddTraits(.isHeader)
                            .transition(.opacity)
                        }
                    }
                // The gap between the masthead and the panel is the globe's own space.
                Color.clear
                    .allowsHitTesting(false)
                    .onGeometryChange(for: CGRect.self) { $0.frame(in: .global) } action: { band in
                        model.globe.setFreeBand(top: band.minY, bottom: band.maxY - 8)
                    }
                Group {
                    if onboarded {
                        panel
                    } else {
                        OnboardingPanel(finish: finishIntro, start: startSurveying)
                        .transition(.rise(reduceMotion: reduceMotion))
                    }
                }
                .padding(.horizontal, 8)
                .padding(.bottom, model.screen == .home ? 8 : 4)
                .frame(maxWidth: 560)
                if model.screen == .home, onboarded {
                    HomeTabBar()
                        .transition(.rise(reduceMotion: reduceMotion))
                }
            }
        }
        .onGeometryChange(for: CGFloat.self) { $0.size.height } action: { sheetHeight = $0 }
        .environment(\.panelBodyMaxHeight, max(220, sheetHeight * 0.52))
        .animation(reduceMotion ? .easeInOut(duration: 0.2) : .snappy(duration: 0.38), value: model.screen)
        .animation(.easeInOut(duration: 0.2), value: model.tab)
        .animation(.snappy(duration: 0.4), value: onboarded)
        .sheet(item: $model.sheet) { sheet in
            switch sheet {
            case .modes(let group): ModePicker(group: group)
            case .settings: SettingsSheet()
            }
        }
        .alert("Quit this game?", isPresented: showingGameExit, presenting: model.pendingGameExit) { destination in
            Button("Keep playing", role: .cancel) {}
            if model.canEndRun {
                Button("End run and see report") { model.endRun() }
            }
            Button(model.canEndRun ? "Quit without saving" : "Quit game", role: .destructive) {
                model.confirmGameExit(to: destination)
            }
        } message: { _ in
            if model.canEndRun {
                Text("End the run to keep its result.")
            } else if model.exitKeepsDaily {
                Text("Your answers are saved. Finish before the next expedition starts.")
            } else {
                Text("Countries you found stay on your map. This game’s score is not saved.")
            }
        }
        // A sheet over the game, or leaving the app, stops the question clock and keeps the card up until Next.
        .onChange(of: model.sheet) {
            model.globe.isCovered = model.sheet != nil
            if model.sheet != nil { model.session?.pause(.sheet) } else { model.session?.resume(.sheet) }
        }
        .onChange(of: scenePhase, initial: true) {
            model.globe.isActive = scenePhase == .active
            if scenePhase == .active {
                model.session?.resume(.away)
            } else {
                model.feedback.stop()
                model.session?.pause(.away)
            }
        }
        .task(id: scenePhase) {
            if scenePhase == .active { await model.followClock() }
        }
        .environment(update)
        .task(id: canPresentAtHome) {
            if canPresentAtHome { await update.check() }
        }
        // Only Home can present a consent form. Serialize it with Game Center sign-in.
        .task(id: canPresentAtHome) {
            guard canPresentAtHome else { return }
            await model.ads.prepare { !Task.isCancelled && canPresentAtHome }
            guard !Task.isCancelled, canPresentAtHome else { return }
            model.startGameCenter()
        }
        #if DEBUG
        .task {
            if UserDefaults.standard.bool(forKey: "wsShowOnboarding") { onboarded = false }
            if UserDefaults.standard.bool(forKey: "wsSkipOnboarding") || UserDefaults.standard.string(forKey: "wsDemo") != nil { onboarded = true }
            if UserDefaults.standard.bool(forKey: "wsStartSurveying") {
                try? await Task.sleep(for: .seconds(2))
                startSurveying()
            }
        }
        #endif
        .onChange(of: reduceMotion, initial: true) {
            model.globe.reduceMotion = reduceMotion
        }
    }

    private func finishIntro() {
        model.feedback.play(.tap)
        onboarded = true
        model.select(.play)
    }

    /// The end of the intro: a first game with the region and level just chosen there.
    private func startSurveying() {
        finishIntro()
        model.startMode(.find)
    }

    private var showingGameExit: Binding<Bool> {
        Binding(get: { model.pendingGameExit != nil }, set: { if !$0 { model.cancelGameExit() } })
    }

    private var canPresentAtHome: Bool {
        onboarded && model.screen == .home && model.sheet == nil && scenePhase == .active
    }

    @ViewBuilder
    private var panel: some View {
        switch model.screen {
        case .home:
            Group {
                switch model.tab {
                case .play: PlayTab()
                case .learn: LearnTab()
                case .atlas: AtlasPanel()
                case .progress: ProgressTab()
                }
            }
            .id(model.tab)
            .transition(.opacity)
        case .play:
            if let session = model.session {
                PlayPanel(session: session)
                    .transition(.rise(reduceMotion: reduceMotion))
            }
        case .results:
            if let summary = model.session?.summary {
                ResultsPanel(summary: summary)
                    .transition(.rise(reduceMotion: reduceMotion))
            }
        case .lesson(let lesson):
            LessonPanel(lesson: lesson)
                .id(lesson.slug)
                .transition(.rise(reduceMotion: reduceMotion))
        }
    }
}
