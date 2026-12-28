<p align="center">
  <img src="site/favicon.svg" width="88" height="88" alt="">
</p>

<h1 align="center">Dither</h1>

<p align="center">
  A pixel-expressive design system: Material&nbsp;3's expressive shapes and springs, passed through an 8&times;8 Bayer matrix.<br>
  Design tokens, framework-free Web Components, and a Jetpack Compose library.
</p>

<p align="center">
  <a href="https://sifi11.github.io/dither-design/"><b>Docs &amp; live demos</b></a> ·
  <a href="#web">Web</a> ·
  <a href="#jetpack-compose">Compose</a> ·
  <a href="#tokens">Tokens</a>
</p>

![Dither docs, dark](docs/images/hero-dark.png)

Dither is a design system for apps and sites on the web and Android. Like Material 3 it has colour roles, a type scale, a shape library, motion physics and a component set. Unlike Material it is **flat** (no shadows, no gradients, no ripples) and **pixelated**: wherever another system would blur or fade, Dither dithers.

## The ideas

| | |
|---|---|
| **Flat and quiet** | Fifteen palettes × five modes: light, soft (low glare), white, dark and true black. Depth is one surface step plus a 1px hairline. One accent per view: desaturated in the six quiet palettes (Slate, Graphite, Moss, Dune, Plum, Harbor), vivid or pastel in the nine bright ones (Rose, Cobalt, Citrus, Blossom, Bubblegum, Peach, Lilac, Mint, Butter). |
| **The pixel layer** | Every fade, skeleton, progress edge, reveal, backdrop and illustration is thresholded against the same 8×8 Bayer matrix, drawn in whole cells snapped to device pixels so it stays crisp. One intensity setting scales it all; at 0 each effect falls back to a flat equivalent. |
| **Expressive shapes** | Cookies, clovers, bursts and soft polygons normalized to the unit square, so any two can morph into each other. Round controls square off under the finger; the loader morphs through the set. |
| **Spring motion** | Six named springs (snappy, gentle, sheet, bouncy, springy, press). The web build samples them into CSS `linear()` easings, so both platforms move the same. Reduced motion stills everything. |
| **Type** | Geist for words, Geist Mono (tabular) for numbers, durations and upper-case overlines. |

<table>
<tr>
<td><img src="docs/images/gallery-dark.png" alt="Gallery screen: dithered backdrop, artwork, progress"></td>
<td><img src="docs/images/pixel-layer-light.png" alt="The Bayer matrix, densities, dithered illustrations"></td>
</tr>
</table>

![Expressive shapes](docs/images/shapes-light.png)

## What's here

```
tokens/dither.tokens.json   the single source of truth
scripts/build-tokens.mjs    → web/src/tokens.{css,js} and compose/.../Generated*.kt
web/                        @dither-design/web: CSS + Web Components, no dependencies, no build step
site/                       the docs site (GitHub Pages)
compose/dither/             the Jetpack Compose library (Android, minSdk 26)
compose/catalog/            a catalog app showing the Compose components
```

## Web

```html
<!-- Fonts: Geist + Geist Mono, and Material Symbols Rounded if you use icon names -->
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Geist:wght@400..800&family=Geist+Mono:wght@400..500&display=swap">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@20..48,300..500,0..1,0">

<link rel="stylesheet" href="web/src/dither.css">
<script type="module" src="web/src/index.js"></script>

<html data-palette="moss" data-mode="dark">   <!-- omit both for Slate, following the system -->
  <dt-button icon="check">Save changes</dt-button>
  <dt-progress value="0.6"></dt-progress>
  <dt-empty-state kind="search" headline="No matches" action="Clear filters"></dt-empty-state>
```

Install with `npm install github:sifi11/dither-design`, or copy `web/src/`: it is plain ES modules.

```js
import { setTheme, toast } from '@dither-design/web';
setTheme({ palette: 'dune', mode: 'black', dither: 0.5 });   // dither: 0..1 or false
toast('Changes saved', { action: 'Undo', onAction: undo });
```

`tokens.paletteGroups` lists the `quiet` and `bright` palettes for building a picker; in Compose, use `DitherPalette.isBright`.

`mode` is `system`, `light`, `soft`, `white`, `dark` or `black`. Palette and mode can be scoped to any element (`<div data-palette="plum" data-mode="light">`), and `data-dither="off"` turns the pixel layer off beneath an element.

**Elements:** `dt-button` · `dt-icon-button` · `dt-chip` · `dt-segmented` · `dt-switch` · `dt-checkbox` · `dt-text-field` · `dt-progress` · `dt-skeleton` · `dt-loading` · `dt-slider` · `dt-section-header` · `dt-list-item` · `dt-artwork` · `dt-equalizer` · `dt-nav` · `dt-dialog` · `dt-sheet` · `dt-menu` · `toast()` · `dt-empty-state` · `dt-illustration` · `dt-backdrop` · `dt-reveal` · `dt-scroll-area` · `dt-fade` · `dt-texture` · `dt-shape`

Every element, attribute and event is documented with live demos on the [docs site](https://sifi11.github.io/dither-design/).

## Jetpack Compose

```kotlin
// settings.gradle.kts
dependencyResolutionManagement { repositories { maven("https://jitpack.io") } }
// build.gradle.kts
implementation("com.github.sifi11:dither-design:v0.2.0")
```

```kotlin
DitherTheme(palette = DitherPalette.MOSS, mode = ThemeMode.SYSTEM, ditherIntensity = 1f) {
    OverlayScaffold {
        LazyColumn(Modifier.ditherScrollEdges(listState), listState) {
            item { SectionHeader("Recent files", count = "12", actionLabel = "See all") }
            item { ListRow("Soft relief", supporting = "Open now", meta = "2.4 MB", current = true, onClick = {}) }
            item { PillButton("Save changes", onClick = save, icon = Icons.Rounded.Check) }
        }
    }
}
```

`DitherTheme` also configures `MaterialTheme` from the same colours, type and shapes, so stock Material 3 components fit in, and it replaces the ripple everywhere with Dither's flat state tint. `Dither.colors`, `Dither.type` and `Motion.springy()` read the theme.

Components: `PillButton`, `CircleIconButton`, `CircleToggle`, `DitherChip`, `SegmentedTabs`, `DitherSwitch`, `SelectionBox`, `DitherTextField`, `SeekBar`, `DitherProgressBar`, `LoadingIndicator`, `SkeletonRows`, `SectionHeader`, `ScreenHeader`, `ListRow`, `Artwork`, `Equalizer`, `PlayPauseIcon`, `AddButton`, `FloatingNav`, `DitherSheet`, `DitherDialog`, `PopupMenu`, `ToastHost`, `EmptyState`. Pixel layer: `DitherBackdrop` (AGSL on API 33+, with an optional visualizer driven by live levels through `VisualizerLevels`), `DitherIllustration`, `DitherSwap`, `Modifier.ditherReveal`, `Modifier.ditherScrollEdges`, `Modifier.ditherTexture`, `Modifier.ditherSkeleton`, `DitherFade`. Shapes: `Shapes.*`, `PolygonShape`, `MorphShape`, `rememberMorphShape`.

Build the catalog app with `cd compose && ./gradlew :catalog:installDebug` (JDK 17, Android SDK).

## Tokens

`tokens/dither.tokens.json` holds palettes, type, radius, spacing, sizes, springs, durations and the pixel layer's cell sizes. After editing it:

```sh
npm run tokens         # regenerate CSS, JS and Kotlin
npm test               # tokens up to date + headless-Chrome smoke test of every element
npm run dev            # docs at http://localhost:4173/site/
```

## Credits

Geist and Geist Mono are by Vercel (SIL OFL 1.1). See [NOTICE.md](NOTICE.md).

## License

[MIT](LICENSE)
