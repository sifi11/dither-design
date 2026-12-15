package design.dither.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.expandHorizontally
import androidx.compose.animation.shrinkHorizontally
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import design.dither.theme.Dither
import design.dither.theme.PressScale

/** The round selection mark used in multi-select lists. */
@Composable
fun SelectionBox(selected: Boolean, modifier: Modifier = Modifier) {
    val colors = Dither.colors
    val fill by animateColorAsState(if (selected) colors.accent else colors.bg.copy(alpha = 0f), label = "check")
    Box(
        modifier
            .size(22.dp)
            .clip(CircleShape)
            .background(fill)
            .border(Dp.Hairline, if (selected) colors.accent else colors.hairlineStrong, CircleShape),
        contentAlignment = Alignment.Center,
    ) {
        if (selected) Icon(Icons.Rounded.Check, null, Modifier.size(16.dp), tint = colors.onAccent)
    }
}

/**
 * A list row: [leading] media, a [headline] over [supporting] text and mono [meta], [trailing]
 * controls, and [below] for extra content such as a progress bar. [current] takes the accent;
 * [selectionMode] slides a [SelectionBox] in and washes selected rows.
 */
@Composable
fun ListRow(
    headline: String,
    modifier: Modifier = Modifier,
    supporting: String? = null,
    meta: String? = null,
    onClick: (() -> Unit)? = null,
    onLongClick: (() -> Unit)? = null,
    current: Boolean = false,
    selectionMode: Boolean = false,
    selected: Boolean = false,
    leading: (@Composable () -> Unit)? = null,
    trailing: (@Composable RowScope.() -> Unit)? = null,
    below: (@Composable ColumnScope.() -> Unit)? = null,
) {
    val colors = Dither.colors
    val fill by animateColorAsState(if (selected) colors.accentWash else colors.accentWash.copy(alpha = 0f), label = "rowFill")
    Row(
        modifier
            .fillMaxWidth()
            .heightIn(min = 56.dp)
            .background(fill)
            .then(if (onClick != null) Modifier.tappable(onClick, onLongClick, scale = PressScale.ROW) else Modifier)
            .semantics { if (selectionMode) this.selected = selected }
            .padding(start = 20.dp, end = 8.dp, top = 9.dp, bottom = 9.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        AnimatedVisibility(selectionMode, enter = expandHorizontally(), exit = shrinkHorizontally()) {
            Row {
                SelectionBox(selected)
                Spacer(Modifier.width(14.dp))
            }
        }
        if (leading != null) {
            leading()
            Spacer(Modifier.width(14.dp))
        }
        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
            Text(headline, style = Dither.type.bodyStrong, color = if (current) colors.accent else colors.text, maxLines = 1, overflow = TextOverflow.Ellipsis)
            if (supporting != null || meta != null) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    if (supporting != null) {
                        Text(supporting, Modifier.weight(1f, fill = false), style = Dither.type.small, color = colors.textSecondary, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        Spacer(Modifier.width(8.dp))
                    }
                    if (meta != null) Text(meta, style = Dither.type.monoSmall, color = colors.textTertiary, maxLines = 1)
                }
            }
            below?.invoke(this)
        }
        if (trailing != null) {
            Spacer(Modifier.width(6.dp))
            trailing()
        }
    }
}
