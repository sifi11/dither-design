// Generated from tokens/dither.tokens.json by scripts/build-tokens.mjs. Do not edit.
package design.dither.theme

import androidx.compose.ui.unit.dp

/** Generous, expressive corners: small things are soft, big surfaces are very round. */
object Radius {
    val xs = 8.dp
    val s = 12.dp
    val m = 16.dp
    val l = 22.dp
    val xl = 28.dp
    val dock = 32.dp
}

/** Raw spring parameters; see [Motion] for ready-made specs. */
object SpringTokens {
    /** Settles quickly with the faintest overshoot. Colour, position, most state changes. */
    const val SNAPPY_DAMPING = 0.82f
    const val SNAPPY_STIFFNESS = 520f
    /** Slow, calm settles: calming a wave, large layout. */
    const val GENTLE_DAMPING = 0.9f
    const val GENTLE_STIFFNESS = 400f
    /** Sheets rising into place. */
    const val SHEET_DAMPING = 0.86f
    const val SHEET_STIFFNESS = 340f
    /** Small celebratory pops. */
    const val BOUNCY_DAMPING = 0.6f
    const val BOUNCY_STIFFNESS = 600f
    /** Expressive spatial spring: shapes that morph, things that pop. */
    const val SPRINGY_DAMPING = 0.55f
    const val SPRINGY_STIFFNESS = 420f
    /** Fast spring for press feedback. */
    const val PRESS_DAMPING = 0.5f
    const val PRESS_STIFFNESS = 1100f
}

object Durations {
    const val EXIT = 160
    const val FADE_OUT = 120
    const val SWAP = 520
    const val DEVELOP = 900
    const val SHIMMER = 1500
    const val LOADING_SHAPE = 650
}

/** How far each kind of control gives under the finger. */
object PressScale {
    const val BUTTON = 0.96f
    const val ICON_BUTTON = 0.9f
    const val CHIP = 0.94f
    const val ROW = 0.98f
    const val NAV = 0.86f
}

object StateLayer {
    const val PRESSED = 0.08f
    const val FOCUSED = 0.14f
    const val DISABLED_CONTENT = 0.34f
    const val RELEASE_MS = 220
}

/** Pixel-layer measurements. Cells are snapped to whole device pixels when drawn. */
object DitherTokens {
    val cellHairline = 1.dp
    val cellFine = 1.5.dp
    val cellCoarse = 2.5.dp
    val cellBackdrop = 3.dp
    val edgeScroll = 22.dp
    val edgeShelf = 24.dp
    val edgeDock = 28.dp
    val edgeModal = 14.dp
    val progressTail = 22.dp
    const val RAMP_CURVE = 1.35f
    const val RAMP_ALPHA_MIN = 0.55f
    const val DENSITY_ARTWORK = 0.16f
    const val DENSITY_EMPTY = 0.2f
    const val DENSITY_VEIL = 0.72f
    const val DENSITY_SPECKLE = 0.5f
    const val SHIMMER_CELLS = 128
    const val SHIMMER_FLOOR = 0.07f
    const val SHIMMER_PEAK = 0.42f
    const val SHIMMER_WIDTH = 0.22f
}

object Sizes {
    val MinTouch = 48.dp
    val Button = 48.dp
    val ButtonCompact = 36.dp
    val Chip = 38.dp
    val Field = 48.dp
    val Nav = 64.dp
    val DockMaxWidth = 520.dp
}
