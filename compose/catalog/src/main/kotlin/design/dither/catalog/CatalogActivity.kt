package design.dither.catalog

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Delete
import androidx.compose.material.icons.rounded.Favorite
import androidx.compose.material.icons.rounded.Home
import androidx.compose.material.icons.rounded.MoreVert
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material.icons.rounded.Share
import androidx.compose.material.icons.rounded.Star
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import design.dither.components.CircleIconButton
import design.dither.components.CircleSize
import design.dither.components.CircleStyle
import design.dither.components.DitherChip
import design.dither.components.DitherDialog
import design.dither.components.DitherSheet
import design.dither.components.DitherSwitch
import design.dither.components.DitherTextField
import design.dither.components.EmptyState
import design.dither.components.Equalizer
import design.dither.components.FloatingNav
import design.dither.components.ListRow
import design.dither.components.LoadingIndicator
import design.dither.components.MenuItem
import design.dither.components.NavDestination
import design.dither.components.OverlayScaffold
import design.dither.components.PillButton
import design.dither.components.PillStyle
import design.dither.components.PopupMenu
import design.dither.components.SectionHeader
import design.dither.components.SeekBar
import design.dither.components.SegmentedTabs
import design.dither.components.SkeletonKind
import design.dither.components.SkeletonRows
import design.dither.components.ToastHost
import design.dither.components.ToastState
import design.dither.dither.DitherBackdrop
import design.dither.dither.DitherProgressBar
import design.dither.dither.Illustration
import design.dither.dither.ditherScrollEdges
import design.dither.dither.rememberSyntheticArt
import design.dither.theme.Dither
import design.dither.theme.DitherPalette
import design.dither.theme.DitherTheme
import design.dither.theme.ThemeMode
import design.dither.theme.isBright
import design.dither.theme.label

class CatalogActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent { Catalog() }
    }
}

/** The modes in the order the picker shows them: light ones together, then dark ones. */
private val Modes = listOf(
    "System" to ThemeMode.SYSTEM,
    "Light" to ThemeMode.LIGHT,
    "Soft" to ThemeMode.SOFT,
    "White" to ThemeMode.WHITE,
    "Dark" to ThemeMode.DARK,
    "Black" to ThemeMode.BLACK,
)

@Composable
fun Catalog() {
    var palette by remember { mutableStateOf(DitherPalette.SLATE) }
    var mode by remember { mutableIntStateOf(0) }
    var dither by remember { mutableStateOf(true) }
    DitherTheme(palette = palette, mode = Modes[mode].second, ditherIntensity = if (dither) 1f else 0f) {
        val toasts = remember { ToastState() }
        var tab by remember { mutableIntStateOf(0) }
        var dialog by remember { mutableStateOf(false) }
        var sheet by remember { mutableStateOf(false) }
        var menu by remember { mutableStateOf(false) }
        OverlayScaffold(
            Modifier.background(Dither.colors.bg),
            foreground = {
                Column(Modifier.align(Alignment.BottomCenter).navigationBarsPadding().padding(bottom = 12.dp)) {
                    ToastHost(toasts, Modifier.padding(bottom = 8.dp))
                    FloatingNav(
                        listOf(
                            NavDestination("Home", Icons.Rounded.Home),
                            NavDestination("Search", Icons.Rounded.Search),
                            NavDestination("Saved", Icons.Rounded.Favorite),
                            NavDestination("Settings", Icons.Rounded.Settings),
                        ),
                        tab,
                        { tab = it },
                    )
                }
            },
        ) {
            val list = rememberLazyListState()
            LazyColumn(Modifier.fillMaxSize().ditherScrollEdges(list), list, contentPadding = androidx.compose.foundation.layout.PaddingValues(top = 40.dp, bottom = 160.dp)) {
                item {
                    Box(Modifier.fillMaxWidth().height(220.dp)) {
                        DitherBackdrop(rememberSyntheticArt(palette.name), drifting = true)
                        Text("Dither", Modifier.align(Alignment.BottomStart).padding(20.dp), style = Dither.type.display)
                    }
                }
                item { SectionHeader("Theme") }
                for (bright in listOf(false, true)) item {
                    Text(if (bright) "BRIGHT" else "QUIET", Modifier.padding(horizontal = 20.dp, vertical = 8.dp), color = Dither.colors.textTertiary, style = Dither.type.overline)
                    Row(Modifier.horizontalScroll(rememberScrollState()).padding(horizontal = 16.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        DitherPalette.entries.filter { it.isBright == bright }.forEach { p -> DitherChip(p.label, palette == p, { palette = p }) }
                    }
                }
                item { SegmentedTabs(Modes.map { it.first }, mode, { mode = it }) }
                item {
                    ListRow("Dithering", supporting = "The pixel layer", onClick = { dither = !dither }, trailing = { DitherSwitch(dither, null) })
                }
                item { SectionHeader("Buttons", count = "6") }
                item {
                    Row(Modifier.padding(horizontal = 16.dp), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                        PillButton("Save", { toasts.show("Saved to library", "Undo") }, icon = Icons.Rounded.Add)
                        PillButton("Dialog", { dialog = true }, style = PillStyle.Secondary)
                        PillButton("Sheet", { sheet = true }, style = PillStyle.Ghost)
                    }
                }
                item {
                    Row(Modifier.padding(horizontal = 16.dp, vertical = 8.dp), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                        CircleIconButton(Icons.Rounded.PlayArrow, "Play", {}, size = CircleSize.L, style = CircleStyle.Filled)
                        CircleIconButton(Icons.Rounded.Star, "Star", {}, style = CircleStyle.Tonal)
                        CircleIconButton(Icons.Rounded.Share, "Share", {}, style = CircleStyle.Outline)
                        PopupMenu(
                            menu,
                            { menu = false },
                            listOf(
                                MenuItem("Share", Icons.Rounded.Share) {},
                                MenuItem("Favourite", Icons.Rounded.Favorite, selected = true) {},
                                MenuItem("Delete", Icons.Rounded.Delete, danger = true) {},
                            ),
                        ) { CircleIconButton(Icons.Rounded.MoreVert, "More", { menu = true }) }
                        LoadingIndicator(size = 36.dp)
                    }
                }
                item { SectionHeader("Inputs") }
                item {
                    var text by remember { mutableStateOf("") }
                    DitherTextField(text, { text = it }, "Search", Modifier.fillMaxWidth().padding(horizontal = 16.dp), leading = Icons.Rounded.Search)
                }
                item {
                    var seek by remember { mutableFloatStateOf(0.35f) }
                    SeekBar({ seek }, { seek = it }, "Seek", Modifier.padding(horizontal = 10.dp, vertical = 8.dp), buffered = { 0.7f }, wave = { 1f })
                }
                item { SectionHeader("Lists", actionLabel = "See all") }
                item {
                    ListRow("Tidal Archive", supporting = "Moss Choir", meta = "4:12", current = true, onClick = {}, trailing = { Equalizer(true, Modifier.padding(end = 14.dp)) })
                }
                item {
                    ListRow("Quiet Machines", supporting = "Downloading", meta = "6:02", onClick = {}, below = {
                        DitherProgressBar({ 0.48f }, Modifier.padding(top = 2.dp, end = 8.dp), height = 3.dp)
                    })
                }
                item { SkeletonRows(SkeletonKind.Track, 2) }
                item { EmptyState(Illustration.Search, "Find something to hear", "Search, or paste a link.", actionLabel = "Paste a link") }
                item { Spacer(Modifier.size(1.dp)) }
            }
        }
        if (dialog) {
            DitherDialog({ dialog = false }, "Remove 3 songs?", buttons = {
                PillButton("Cancel", { dialog = false }, Modifier.weight(1f), style = PillStyle.Secondary)
                PillButton("Remove", { dialog = false }, Modifier.weight(1f), style = PillStyle.Danger)
            }) { Text("They'll be deleted from this device.", style = Dither.type.body, color = Dither.colors.textSecondary) }
        }
        if (sheet) {
            DitherSheet({ sheet = false }) { close ->
                Text("Sleep timer", Modifier.padding(horizontal = 20.dp, vertical = 8.dp), style = Dither.type.headline)
                listOf("15 minutes", "30 minutes", "End of track").forEach { ListRow(it, onClick = { close {} }) }
                Spacer(Modifier.height(12.dp))
            }
        }
    }
}
