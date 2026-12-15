package design.dither.dither

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Paint
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.remember
import androidx.compose.ui.graphics.Color
import androidx.core.graphics.ColorUtils
import design.dither.theme.DitherColors
import kotlin.math.abs
import kotlin.math.hypot

/**
 * A tiny, soft copy of a picture plus the muted hue found in it: what [DitherBackdrop] draws from.
 * Make one with [ArtSample.from] (from any bitmap you have loaded) or [ArtSample.synthetic].
 */
@Immutable
class ArtSample(val bitmap: Bitmap, val hue: Int?) {
    /** The picture's hue flattened to a quiet tone that sits well in the palette. */
    fun tone(colors: DitherColors): Color {
        val base = hue ?: return colors.hairlineStrong
        val hsl = FloatArray(3)
        ColorUtils.colorToHSL(base, hsl)
        hsl[1] = (hsl[1] * 0.55f).coerceAtMost(0.26f)
        hsl[2] = if (colors.isDark) 0.23f else 0.78f
        return Color(ColorUtils.HSLToColor(hsl))
    }

    companion object {
        const val SIZE = 48

        /** Softens [source] (two-step downscale, so it reads blurred without a blur pass) and finds its hue. Call off the main thread for large bitmaps. */
        fun from(source: Bitmap): ArtSample {
            val soft = source.copy(Bitmap.Config.ARGB_8888, false)
            val side = minOf(soft.width, soft.height)
            val square = Bitmap.createBitmap(soft, (soft.width - side) / 2, (soft.height - side) / 2, side, side)
            val tiny = Bitmap.createScaledBitmap(square, 16, 16, true)
            val out = Bitmap.createBitmap(SIZE, SIZE, Bitmap.Config.ARGB_8888)
            val canvas = Canvas(out)
            val paint = Paint(Paint.FILTER_BITMAP_FLAG)
            canvas.drawBitmap(tiny, null, android.graphics.Rect(0, 0, SIZE, SIZE), paint)
            paint.alpha = 110
            canvas.drawBitmap(square, null, android.graphics.Rect(0, 0, SIZE, SIZE), paint)
            // The most colourful of the averaged cells gives the hue.
            var best = -1f
            var hue: Int? = null
            val hsl = FloatArray(3)
            for (y in 0 until 16) for (x in 0 until 16) {
                val c = tiny.getPixel(x, y)
                ColorUtils.colorToHSL(c, hsl)
                val score = hsl[1] * (1f - abs(hsl[2] - 0.5f) * 1.6f)
                if (score > best) {
                    best = score
                    hue = c
                }
            }
            return ArtSample(out, hue)
        }

        /** Deterministic soft shapes, for things without usable artwork. */
        fun synthetic(seed: String): ArtSample {
            var h = seed.hashCode()
            fun next(): Float {
                h = h * 1103515245 + 12345
                return ((h ushr 16) and 0x7fff) / 32767f
            }
            val blobs = List(3) { floatArrayOf(next() * SIZE, next() * SIZE, SIZE * (0.3f + next() * 0.45f)) }
            val pixels = IntArray(SIZE * SIZE)
            for (y in 0 until SIZE) for (x in 0 until SIZE) {
                var v = 0.08f
                for (b in blobs) {
                    val d = hypot(x - b[0], y - b[1]) / b[2]
                    if (d < 1f) v += (1f - d) * (1f - d) * 0.9f
                }
                val g = (v.coerceAtMost(1f) * 255).toInt()
                pixels[y * SIZE + x] = android.graphics.Color.rgb(g, g, g)
            }
            return ArtSample(Bitmap.createBitmap(pixels, SIZE, SIZE, Bitmap.Config.ARGB_8888), null)
        }
    }
}

@Composable
fun rememberSyntheticArt(seed: String): ArtSample = remember(seed) { ArtSample.synthetic(seed) }
