package design.dither.theme

import androidx.compose.runtime.Immutable
import androidx.compose.ui.graphics.Color

/**
 * The fourteen colour roles. Cool, flat, quiet: depth comes from one-step surface changes and 1px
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
    /** The single accent: a desaturated tone. One filled accent element per view. */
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

enum class ThemeMode { SYSTEM, LIGHT, DARK, BLACK }

/** Display name of a palette, e.g. "Moss". */
val DitherPalette.label: String
    get() = name.lowercase().replaceFirstChar { it.uppercase() }

/** The colours for a palette in a theme mode, given whether the system is currently dark. */
fun ditherColors(palette: DitherPalette, mode: ThemeMode, systemDark: Boolean): DitherColors = when (mode) {
    ThemeMode.SYSTEM -> palette.variant(systemDark)
    ThemeMode.LIGHT -> palette.variant(false)
    ThemeMode.DARK -> palette.variant(true)
    ThemeMode.BLACK -> palette.variant(true).blackened()
}
