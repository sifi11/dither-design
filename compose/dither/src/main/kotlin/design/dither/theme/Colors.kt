package design.dither.theme

import androidx.compose.runtime.Immutable
import androidx.compose.ui.graphics.Color

/**
 * The fourteen colour roles. Flat: depth comes from one-step surface changes and 1px
 * hairlines, never from shadows or gradients. The built-in palettes are generated from
 * tokens/dither.tokens.json; build your own by constructing one of these.
 */
@Immutable
data class DitherColors(
    val isDark: Boolean,
    /** Window background: the lowest surface. */
    val bg: Color,
    /** One step up: sheets, dialogs, text fields at rest. */
    val surface: Color,
    /** Cards, menus, the floating nav, tonal buttons. */
    val raised: Color,
    /** The highest surface: toasts, switch tracks, disabled fills. */
    val high: Color,
    val hairline: Color,
    val hairlineStrong: Color,
    val text: Color,
    val textSecondary: Color,
    val textTertiary: Color,
    /** The single accent: desaturated in the quiet palettes, vivid or pastel in the bright ones. One filled accent element per view. */
    val accent: Color,
    val onAccent: Color,
    /** Accent at a whisper, for selected rows, chips and counts. */
    val accentWash: Color,
    val danger: Color,
    val positive: Color,
)

/** Dark with true black underneath, for OLED screens: every surface steps down one level. */
fun DitherColors.blackened(): DitherColors = copy(
    bg = Color.Black,
    surface = bg,
    raised = surface,
    high = raised,
    onAccent = Color.Black,
)

/** Light on pure white: with nothing lighter than [bg], surfaces step down in tone instead of up. */
fun DitherColors.whitened(): DitherColors = copy(
    bg = Color.White,
    raised = bg,
    onAccent = Color.White,
)

/** Light dimmed for low glare: every surface steps down one level, and lines and meta text firm up to match. */
fun DitherColors.softened(): DitherColors = copy(
    bg = high,
    surface = bg,
    raised = surface,
    high = hairline,
    hairline = hairlineStrong,
    hairlineStrong = mix(hairlineStrong, textTertiary, 0.4f),
    textTertiary = mix(textTertiary, textSecondary, 0.5f),
    accentWash = mix(accentWash, accent, 0.12f),
)

/** Plain sRGB mix, as scripts/build-tokens.mjs does it; Compose's own lerp goes through Oklab. */
private fun mix(a: Color, b: Color, t: Float): Color = Color(
    red = a.red + (b.red - a.red) * t,
    green = a.green + (b.green - a.green) * t,
    blue = a.blue + (b.blue - a.blue) * t,
)

/** WHITE and SOFT are light modes, BLACK a dark one. New modes go last, so stored ordinals keep their meaning. */
enum class ThemeMode { SYSTEM, LIGHT, DARK, BLACK, WHITE, SOFT }

/** Display name of a palette, e.g. "Moss". */
val DitherPalette.label: String
    get() = name.lowercase().replaceFirstChar { it.uppercase() }

/** The colours for a palette in a theme mode, given whether the system is currently dark. */
fun ditherColors(palette: DitherPalette, mode: ThemeMode, systemDark: Boolean): DitherColors = when (mode) {
    ThemeMode.SYSTEM -> palette.variant(systemDark)
    ThemeMode.LIGHT -> palette.variant(false)
    ThemeMode.DARK -> palette.variant(true)
    ThemeMode.BLACK -> palette.variant(true).blackened()
    ThemeMode.WHITE -> palette.variant(false).whitened()
    ThemeMode.SOFT -> palette.variant(false).softened()
}
