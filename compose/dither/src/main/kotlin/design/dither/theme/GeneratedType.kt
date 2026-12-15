// Generated from tokens/dither.tokens.json by scripts/build-tokens.mjs. Do not edit.
package design.dither.theme

import androidx.compose.runtime.Immutable
import androidx.compose.ui.text.TextStyle

/** The type scale. Pass your own instance to [DitherTheme] to change it. */
@Immutable
data class DitherType(
    val display: TextStyle = sans(36, 42, 700, -0.04f),
    val headline: TextStyle = sans(23, 29, 650, -0.025f),
    val title: TextStyle = sans(18, 24, 600, -0.015f),
    val body: TextStyle = sans(15, 21, 400, 0f),
    val bodyStrong: TextStyle = sans(15, 20, 550, -0.01f),
    val small: TextStyle = sans(13, 18, 400, 0f),
    val button: TextStyle = sans(14, 18, 600, 0.005f),
    /** Section labels. Always rendered upper-case. */
    val overline: TextStyle = mono(11, 14, 500, 0.12f),
    val mono: TextStyle = mono(12, 16, 400, 0f),
    val monoSmall: TextStyle = mono(10, 13, 500, 0.04f),
    val monoLarge: TextStyle = mono(44, 52, 400, -0.04f),
)
