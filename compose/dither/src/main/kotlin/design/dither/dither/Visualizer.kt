package design.dither.dither

import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.setValue
import kotlin.math.exp

/**
 * Smoothed music levels for [DitherBackdrop]'s visualizer. Feed it from whatever analyses your
 * audio: [push] once per frame with raw band levels (0..1, low to high) and the seconds since the
 * last beat. Bands rise quickly and fall slowly, the way a meter's needle does; [pulse] jumps to 1
 * on each beat and decays. [frame] changes once per update so draws that read it are invalidated.
 */
@Stable
class VisualizerLevels(bandCount: Int = BANDS) {
    val bands = FloatArray(bandCount)

    var frame by mutableIntStateOf(0)
        private set

    /** Low end, 0..1. */
    var bass by mutableFloatStateOf(0f)
        private set

    /** Mean of all bands, 0..1. */
    var energy by mutableFloatStateOf(0f)
        private set

    /** 1 at a beat, decaying over about half a second. */
    var pulse by mutableFloatStateOf(0f)
        private set

    /** Seconds since the last beat (large when there was none). */
    var beatAge by mutableFloatStateOf(99f)
        private set

    /** Returns true while anything is still moving. Pass an all-zero array (or null) for silence. */
    fun push(raw: FloatArray?, secondsSinceBeat: Float = 99f): Boolean {
        var sum = 0f
        for (i in bands.indices) {
            val target = raw?.getOrNull(i)?.coerceIn(0f, 1f) ?: 0f
            val current = bands[i]
            bands[i] = current + (target - current) * if (target > current) 0.55f else 0.13f
            sum += bands[i]
        }
        energy = sum / bands.size
        bass = (bands[0] + bands[1.coerceAtMost(bands.lastIndex)] + bands[2.coerceAtMost(bands.lastIndex)]) / 3f
        beatAge = secondsSinceBeat
        pulse = if (secondsSinceBeat < 3f) exp(-secondsSinceBeat * 5.5f) else 0f
        frame++
        return energy > 0.002f || pulse > 0.002f
    }

    companion object {
        /** The shader reads twelve bands. */
        const val BANDS = 12
    }
}
