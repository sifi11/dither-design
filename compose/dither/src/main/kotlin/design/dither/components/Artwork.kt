package design.dither.components

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Person
import androidx.compose.material3.Icon
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.painter.Painter
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import design.dither.dither.DitherSwap
import design.dither.dither.ditherTexture
import design.dither.theme.Dither
import design.dither.theme.DitherTokens
import design.dither.theme.Radius

/**
 * An artwork frame. Until [painter] is there (or without one) it shows a faint dither texture and
 * the [fallback] glyph; a new painter develops over the old one in Bayer order. Works with any
 * image library: pass e.g. Coil's `rememberAsyncImagePainter(url)` state once it has succeeded.
 */
@Composable
fun Artwork(
    painter: Painter?,
    modifier: Modifier = Modifier,
    shape: Shape = RoundedCornerShape(Radius.s),
    contentDescription: String? = null,
    fallback: ImageVector? = null,
) {
    val colors = Dither.colors
    Box(
        modifier
            .clip(shape)
            .background(colors.raised)
            .ditherTexture(colors.hairlineStrong, DitherTokens.DENSITY_ARTWORK),
        contentAlignment = Alignment.Center,
    ) {
        DitherSwap(painter ?: Unit, Modifier.fillMaxSize()) { current ->
            if (current is Painter) {
                Image(current, contentDescription, Modifier.fillMaxSize(), contentScale = ContentScale.Crop)
            } else if (fallback != null) {
                Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                    Icon(fallback, null, Modifier.fillMaxSize(0.36f), tint = colors.textTertiary)
                }
            }
        }
    }
}

@Composable
fun Avatar(painter: Painter?, modifier: Modifier = Modifier, contentDescription: String? = null) {
    Artwork(painter, modifier, CircleShape, contentDescription, Icons.Rounded.Person)
}
