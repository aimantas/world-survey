import SwiftUI

extension AnyTransition {
    /// Panels, the tab bar and notices rise from the bottom edge; with Reduce Motion they cross-fade.
    static func rise(reduceMotion: Bool) -> AnyTransition {
        reduceMotion ? .opacity : .move(edge: .bottom).combined(with: .opacity)
    }
}
