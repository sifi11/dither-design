@file:OptIn(ExperimentalTextApi::class)

package design.dither.theme

import androidx.compose.ui.text.ExperimentalTextApi
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.Font
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontVariation
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.LineHeightStyle
import androidx.compose.ui.unit.em
import androidx.compose.ui.unit.sp
import design.dither.R

private fun variable(res: Int, weight: Int) = Font(
    resId = res,
    weight = FontWeight(weight),
    variationSettings = FontVariation.Settings(FontVariation.weight(weight)),
)

/** Geist (SIL OFL 1.1), bundled as a variable font. */
val Geist = FontFamily(
    variable(R.font.geist, 400),
    variable(R.font.geist, 500),
    variable(R.font.geist, 550),
    variable(R.font.geist, 600),
    variable(R.font.geist, 650),
    variable(R.font.geist, 700),
    variable(R.font.geist, 800),
)

/** Geist Mono (SIL OFL 1.1) for durations, counters and small-caps labels. */
val GeistMono = FontFamily(
    variable(R.font.geist_mono, 400),
    variable(R.font.geist_mono, 500),
)

private val centered = LineHeightStyle(LineHeightStyle.Alignment.Center, LineHeightStyle.Trim.None)

internal fun sans(size: Int, line: Int, weight: Int, tracking: Float = 0f) = TextStyle(
    fontFamily = Geist,
    fontSize = size.sp,
    lineHeight = line.sp,
    fontWeight = FontWeight(weight),
    letterSpacing = tracking.em,
    lineHeightStyle = centered,
)

internal fun mono(size: Int, line: Int, weight: Int, tracking: Float = 0f) = TextStyle(
    fontFamily = GeistMono,
    fontSize = size.sp,
    lineHeight = line.sp,
    fontWeight = FontWeight(weight),
    letterSpacing = tracking.em,
    fontFeatureSettings = "tnum",
    lineHeightStyle = centered,
)
