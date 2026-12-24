import SceneKit
import UIKit
import simd

/// What a tap on the globe hit.
struct GlobePick {
    let point: LatLng
    /// The country whose outline contains the point; nil over sea.
    let country: Country?
    /// Small states whose ring is under the finger, nearest first.
    let nearbyTiny: [Country]
    /// Zoomed in so far that a finger covers little more than the small state itself.
    var isCloseUp = false

    /// The country a tap opens outside a game: the one under the finger. A small state nearby takes a tap
    /// on the sea, and close up also one on its neighbour, so Vatican City can still be opened.
    var opened: Country? {
        (isCloseUp ? nearbyTiny.first : nil) ?? country ?? nearbyTiny.first
    }
}
