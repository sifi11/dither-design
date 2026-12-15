package design.dither.theme

import android.app.Activity
import android.content.Context
import android.content.ContextWrapper
import android.database.ContentObserver
import android.os.Handler
import android.os.Looper
import android.provider.Settings
import androidx.compose.animation.core.spring
import androidx.compose.foundation.LocalIndication
import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalView
import androidx.core.view.WindowCompat

val LocalDitherColors = staticCompositionLocalOf { DarkSlate }
val LocalDitherType = staticCompositionLocalOf { DitherType() }

/** Intensity of the pixel layer: 0 = dithering off (flat fallbacks), 1 = full. */
val LocalDither = compositionLocalOf { 1f }

/** True when the system "remove animations" setting (animator duration scale 0) is on. */
val LocalReduceMotion = staticCompositionLocalOf { false }

/** Read the current theme: `Dither.colors.accent`, `Dither.type.title`. */
object Dither {
    val colors: DitherColors
        @Composable get() = LocalDitherColors.current
    val type: DitherType
        @Composable get() = LocalDitherType.current
    val intensity: Float
        @Composable get() = LocalDither.current
}

/** Ready-made springs from the motion tokens. */
object Motion {
    /** Settles quickly with the faintest overshoot. */
    fun <T> snappy() = spring<T>(SpringTokens.SNAPPY_DAMPING, SpringTokens.SNAPPY_STIFFNESS)
    fun <T> gentle() = spring<T>(SpringTokens.GENTLE_DAMPING, SpringTokens.GENTLE_STIFFNESS)
    fun <T> sheet() = spring<T>(SpringTokens.SHEET_DAMPING, SpringTokens.SHEET_STIFFNESS)
    fun <T> bouncy() = spring<T>(SpringTokens.BOUNCY_DAMPING, SpringTokens.BOUNCY_STIFFNESS)

    /** Expressive spatial spring: overshoots visibly, for shapes that morph and things that pop. */
    fun <T> springy() = spring<T>(SpringTokens.SPRINGY_DAMPING, SpringTokens.SPRINGY_STIFFNESS)

    /** Fast expressive spring for press feedback. */
    fun <T> press() = spring<T>(SpringTokens.PRESS_DAMPING, SpringTokens.PRESS_STIFFNESS)
}

/**
 * Applies Dither. Also configures [MaterialTheme] from the same colours and type, so stock
 * Material 3 components fit in, and replaces the ripple everywhere with a flat state tint.
 *
 * @param colors overrides [palette] and [mode] with colours of your own.
 * @param ditherIntensity 0..1; 0 switches the pixel layer to its flat fallbacks.
 */
@Composable
fun DitherTheme(
    palette: DitherPalette = DitherPalette.SLATE,
    mode: ThemeMode = ThemeMode.SYSTEM,
    ditherIntensity: Float = 1f,
    colors: DitherColors? = null,
    type: DitherType = remember { DitherType() },
    content: @Composable () -> Unit,
) {
    val systemDark = isSystemInDarkTheme()
    val resolved = colors ?: remember(palette, mode, systemDark) { ditherColors(palette, mode, systemDark) }
    val reduceMotion = rememberReduceMotion()

    val view = LocalView.current
    if (!view.isInEditMode) {
        SideEffect {
            val window = view.context.findActivity()?.window ?: return@SideEffect
            WindowCompat.getInsetsController(window, view).apply {
                isAppearanceLightStatusBars = !resolved.isDark
                isAppearanceLightNavigationBars = !resolved.isDark
            }
        }
    }

    CompositionLocalProvider(
        LocalDitherColors provides resolved,
        LocalDitherType provides type,
        LocalDither provides ditherIntensity.coerceIn(0f, 1f),
        LocalReduceMotion provides reduceMotion,
    ) {
        val scheme = remember(resolved) { resolved.toMaterial() }
        MaterialTheme(
            colorScheme = scheme,
            typography = remember(type) { type.toMaterial() },
            shapes = androidx.compose.material3.Shapes(
                extraSmall = RoundedCornerShape(Radius.xs),
                small = RoundedCornerShape(Radius.s),
                medium = RoundedCornerShape(Radius.m),
                large = RoundedCornerShape(Radius.l),
                extraLarge = RoundedCornerShape(Radius.xl),
            ),
        ) {
            CompositionLocalProvider(
                LocalContentColor provides resolved.text,
                LocalIndication provides DitherIndication(resolved.text),
                content = content,
            )
        }
    }
}

private fun DitherColors.toMaterial() =
    (if (isDark) darkColorScheme() else lightColorScheme()).copy(
        primary = accent,
        onPrimary = onAccent,
        primaryContainer = accentWash,
        onPrimaryContainer = text,
        secondary = textSecondary,
        onSecondary = bg,
        secondaryContainer = high,
        onSecondaryContainer = text,
        tertiary = accent,
        onTertiary = onAccent,
        background = bg,
        onBackground = text,
        surface = bg,
        onSurface = text,
        surfaceVariant = raised,
        onSurfaceVariant = textSecondary,
        surfaceTint = bg,
        surfaceBright = high,
        surfaceDim = bg,
        surfaceContainerLowest = bg,
        surfaceContainerLow = surface,
        surfaceContainer = raised,
        surfaceContainerHigh = raised,
        surfaceContainerHighest = high,
        inverseSurface = text,
        inverseOnSurface = bg,
        inversePrimary = accent,
        outline = hairlineStrong,
        outlineVariant = hairline,
        error = danger,
        onError = bg,
        scrim = Color.Black,
    )

private fun DitherType.toMaterial() = Typography(
    displayLarge = display,
    displayMedium = display,
    displaySmall = display,
    headlineLarge = display,
    headlineMedium = headline,
    headlineSmall = headline,
    titleLarge = headline,
    titleMedium = title,
    titleSmall = bodyStrong,
    bodyLarge = body,
    bodyMedium = body,
    bodySmall = small,
    labelLarge = button,
    labelMedium = small,
    labelSmall = monoSmall,
)

@Composable
private fun rememberReduceMotion(): Boolean {
    val context = LocalContext.current
    fun read() = Settings.Global.getFloat(context.contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f

    var reduce by remember { mutableStateOf(read()) }
    DisposableEffect(context) {
        val observer = object : ContentObserver(Handler(Looper.getMainLooper())) {
            override fun onChange(selfChange: Boolean) {
                reduce = read()
            }
        }
        context.contentResolver.registerContentObserver(
            Settings.Global.getUriFor(Settings.Global.ANIMATOR_DURATION_SCALE),
            false,
            observer,
        )
        onDispose { context.contentResolver.unregisterContentObserver(observer) }
    }
    return reduce
}

internal fun Context.findActivity(): Activity? {
    var current: Context? = this
    while (current is ContextWrapper) {
        if (current is Activity) return current
        current = current.baseContext
    }
    return null
}
