#!/usr/bin/env node
// Generates the platform token files from tokens/dither.tokens.json.
//   node scripts/build-tokens.mjs          write the files
//   node scripts/build-tokens.mjs --check  fail if any generated file is out of date (CI)
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const tokens = JSON.parse(readFileSync(join(root, 'tokens/dither.tokens.json'), 'utf8'));
const check = process.argv.includes('--check');

const HEADER = 'Generated from tokens/dither.tokens.json by scripts/build-tokens.mjs. Do not edit.';
const kebab = (s) => s.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
const pascal = (s) => s[0].toUpperCase() + s.slice(1);
const roles = Object.keys(tokens.color.roles);
const palettes = tokens.color.palettes;
const GROUPS = ['quiet', 'bright'];
for (const [p, { group }] of Object.entries(palettes)) if (!GROUPS.includes(group)) throw new Error(`palette ${p}: group must be one of ${GROUPS.join(', ')}`);

/** The dark variant with true black underneath: every surface steps down one level. */
function blackened(dark) {
  return { ...dark, bg: '#000000', surface: dark.bg, raised: dark.surface, high: dark.raised, onAccent: '#000000' };
}

/** '#rrggbb' at `t` of the way from `a` to `b`, in sRGB. */
function mix(a, b, t) {
  const ch = (hex, i) => parseInt(hex.slice(i, i + 2), 16);
  return '#' + [1, 3, 5].map((i) => Math.round(ch(a, i) + (ch(b, i) - ch(a, i)) * t).toString(16).padStart(2, '0')).join('').toUpperCase();
}

/** The light variant on pure white: with nothing lighter than bg, surfaces step down in tone instead of up. */
function whitened(light) {
  return { ...light, bg: '#FFFFFF', surface: light.surface, raised: light.bg, high: light.high, onAccent: '#FFFFFF' };
}

/** The light variant dimmed for low glare: every surface steps down one level, and lines and meta text firm up to match. */
function softened(light) {
  return {
    ...light,
    bg: light.high,
    surface: light.bg,
    raised: light.surface,
    high: light.hairline,
    hairline: light.hairlineStrong,
    hairlineStrong: mix(light.hairlineStrong, light.textTertiary, 0.4),
    textTertiary: mix(light.textTertiary, light.textSecondary, 0.5),
    accentWash: mix(light.accentWash, light.accent, 0.12),
  };
}

/** Every mode of a palette. `light` and `dark` are authored in the tokens; the rest derive from them. */
const modesOf = ({ light, dark }) => ({ light, dark, black: blackened(dark), white: whitened(light), soft: softened(light) });

/**
 * A damped spring (unit mass, from 0 to 1) sampled into a CSS linear() easing. Returns the easing
 * and the time it takes to settle within 0.1%, which becomes the transition duration.
 */
export function springEasing({ dampingRatio: z, stiffness: k }) {
  const w0 = Math.sqrt(k);
  const wd = w0 * Math.sqrt(1 - z * z);
  const x = (t) => 1 - Math.exp(-z * w0 * t) * (Math.cos(wd * t) + ((z * w0) / wd) * Math.sin(wd * t));
  let settle = 0;
  for (let t = 0; t < 5; t += 0.001) if (Math.abs(1 - x(t)) > 0.001) settle = t;
  settle = Math.max(0.12, settle);
  const n = 40;
  const points = [];
  for (let i = 0; i <= n; i++) points.push(+x((settle * i) / n).toFixed(4));
  points[0] = 0;
  points[n] = 1;
  return { easing: `linear(${points.join(', ')})`, ms: Math.round(settle * 1000) };
}

// ---------------------------------------------------------------- CSS

function cssVars(colors, indent = '  ') {
  return roles.map((r) => `${indent}--dt-${kebab(r)}: ${colors[r]};`).join('\n');
}

function buildCss() {
  const out = [`/* ${HEADER} */`, ''];
  const sel = (p, extra = '') =>
    (p === 'slate' ? [`:root:not([data-palette])${extra}`, `[data-palette="slate"]${extra}`] : [`[data-palette="${p}"]${extra}`]).join(',\n');

  // Non-colour tokens.
  out.push(':root {');
  out.push(`  --dt-font-sans: "${tokens.type.families.sans}", ui-sans-serif, system-ui, sans-serif;`);
  out.push(`  --dt-font-mono: "${tokens.type.families.mono}", ui-monospace, "SFMono-Regular", monospace;`);
  for (const [name, s] of Object.entries(tokens.type.styles)) {
    const fam = s.family === 'mono' ? 'var(--dt-font-mono)' : 'var(--dt-font-sans)';
    out.push(`  --dt-type-${kebab(name)}: ${s.weight} ${s.size}px/${s.line}px ${fam};`);
    out.push(`  --dt-type-${kebab(name)}-tracking: ${s.tracking}em;`);
  }
  for (const [k, v] of Object.entries(tokens.radius)) if (!k.startsWith('$')) out.push(`  --dt-radius-${k}: ${v}px;`);
  for (const [k, v] of Object.entries(tokens.space)) if (!k.startsWith('$')) out.push(`  --dt-space-${k}: ${v}px;`);
  const flat = (obj, prefix) => {
    for (const [k, v] of Object.entries(obj)) {
      if (typeof v === 'object') flat(v, `${prefix}-${kebab(k)}`);
      else out.push(`  --dt-${prefix}-${kebab(k)}: ${v}px;`);
    }
  };
  flat(tokens.size, 'size');
  for (const [name, spec] of Object.entries(tokens.motion.springs)) {
    const { easing, ms } = springEasing(spec);
    out.push(`  --dt-spring-${name}: ${easing};`);
    out.push(`  --dt-spring-${name}-ms: ${ms}ms;`);
  }
  for (const [k, v] of Object.entries(tokens.motion.durations)) out.push(`  --dt-duration-${kebab(k)}: ${v}ms;`);
  for (const [k, v] of Object.entries(tokens.motion.pressScale)) out.push(`  --dt-press-scale-${kebab(k)}: ${v};`);
  out.push(`  --dt-state-pressed: ${tokens.state.pressed};`);
  out.push(`  --dt-state-focused: ${tokens.state.focused};`);
  out.push(`  --dt-state-disabled: ${tokens.state.disabledContent};`);
  out.push(`  --dt-state-release-ms: ${tokens.state.releaseMs}ms;`);
  for (const [k, v] of Object.entries(tokens.dither.cell)) out.push(`  --dt-cell-${k}: ${v}px;`);
  for (const [k, v] of Object.entries(tokens.dither.edge)) out.push(`  --dt-edge-${k}: ${v}px;`);
  out.push(`  --dt-scrim: ${tokens.color.scrim.color};`);
  out.push(`  --dt-scrim-alpha: ${tokens.color.scrim.alpha};`);
  out.push('  /* 0 = dithering off, 1 = full. Set on any element; [data-dither="off"] also works. */');
  out.push('  --dt-dither: 1;');
  out.push('}', '');

  // Colours: light by default, dark when the system says so (unless forced light), forced modes on top.
  for (const [p, authored] of Object.entries(palettes)) {
    const v = modesOf(authored);
    out.push(`/* ${pascal(p)} */`);
    out.push(`${sel(p)} {\n  color-scheme: light;\n${cssVars(v.light)}\n}`);
    out.push(`@media (prefers-color-scheme: dark) {\n${sel(p, ':not([data-mode="light"])').replace(/^/gm, '  ')} {\n    color-scheme: dark;\n${cssVars(v.dark, '    ')}\n  }\n}`);
    out.push(`${sel(p, '[data-mode="dark"]')} {\n  color-scheme: dark;\n${cssVars(v.dark)}\n}`);
    out.push(`${sel(p, '[data-mode="black"]')} {\n  color-scheme: dark;\n${cssVars(v.black)}\n}`);
    out.push(`${sel(p, '[data-mode="white"]')} {\n  color-scheme: light;\n${cssVars(v.white)}\n}`);
    out.push(`${sel(p, '[data-mode="soft"]')} {\n  color-scheme: light;\n${cssVars(v.soft)}\n}`);
    out.push('');
  }
  return out.join('\n');
}

function buildJs() {
  const springs = Object.fromEntries(
    Object.entries(tokens.motion.springs).map(([k, s]) => [k, { dampingRatio: s.dampingRatio, stiffness: s.stiffness, ...springEasing(s) }]),
  );
  const data = {
    palettes: Object.fromEntries(Object.entries(palettes).map(([p, v]) => [p, modesOf(v)])),
    paletteGroups: Object.fromEntries(GROUPS.map((g) => [g, Object.keys(palettes).filter((p) => palettes[p].group === g)])),
    radius: tokens.radius,
    springs,
    durations: tokens.motion.durations,
    dither: tokens.dither,
    shape: tokens.shape,
  };
  return `// ${HEADER}\nexport const tokens = ${JSON.stringify(data, null, 2)};\nexport default tokens;\n`;
}

// ---------------------------------------------------------------- Kotlin

const PKG = 'design.dither.theme';
const ktColor = (hex) => `Color(0xFF${hex.slice(1).toUpperCase()})`;

function buildKotlinPalettes() {
  const out = [`// ${HEADER}`, `package ${PKG}`, '', 'import androidx.compose.ui.graphics.Color', ''];
  out.push('/** The built-in palettes. Each has a light and a dark variant; [DitherColors.blackened], [DitherColors.whitened] and [DitherColors.softened] derive the other modes. */');
  out.push('enum class DitherPalette { ' + Object.keys(palettes).map((p) => p.toUpperCase()).join(', ') + ' }', '');
  for (const [p, v] of Object.entries(palettes)) {
    for (const mode of ['dark', 'light']) {
      const c = v[mode];
      out.push(`val ${pascal(mode)}${pascal(p)}: DitherColors = DitherColors(`);
      out.push(`    isDark = ${mode === 'dark'},`);
      for (const r of roles) out.push(`    ${r} = ${ktColor(c[r])},`);
      out.push(')', '');
    }
  }
  out.push('/** The light or dark colours of a palette. */');
  out.push('fun DitherPalette.variant(dark: Boolean): DitherColors = when (this) {');
  for (const p of Object.keys(palettes)) out.push(`    DitherPalette.${p.toUpperCase()} -> if (dark) Dark${pascal(p)} else Light${pascal(p)}`);
  out.push('}', '');
  out.push('/** Whether the accent is vivid or pastel rather than desaturated. Palette pickers can group by it. */');
  out.push('val DitherPalette.isBright: Boolean');
  out.push('    get() = when (this) {');
  for (const bright of [false, true]) {
    const names = Object.keys(palettes).filter((p) => (palettes[p].group === 'bright') === bright);
    out.push(`        ${names.map((p) => `DitherPalette.${p.toUpperCase()}`).join(', ')} -> ${bright}`);
  }
  out.push('    }', '');
  out.push(`/** Dims whatever a modal covers. The same in every theme. */`);
  out.push(`val ScrimColor: Color = ${ktColor(tokens.color.scrim.color)}`);
  out.push(`const val SCRIM_ALPHA: Float = ${tokens.color.scrim.alpha}f`, '');
  return out.join('\n');
}

function buildKotlinTokens() {
  const f = (n) => `${n}f`;
  const out = [`// ${HEADER}`, `package ${PKG}`, ''];
  out.push('import androidx.compose.ui.unit.dp', '');
  out.push('/** Generous, expressive corners: small things are soft, big surfaces are very round. */');
  out.push('object Radius {');
  for (const [k, v] of Object.entries(tokens.radius)) if (!k.startsWith('$') && k !== 'full') out.push(`    val ${k} = ${v}.dp`);
  out.push('}', '');
  out.push('/** Raw spring parameters; see [Motion] for ready-made specs. */');
  out.push('object SpringTokens {');
  for (const [k, s] of Object.entries(tokens.motion.springs)) {
    out.push(`    /** ${s.use} */`);
    out.push(`    const val ${k.toUpperCase()}_DAMPING = ${f(s.dampingRatio)}`);
    out.push(`    const val ${k.toUpperCase()}_STIFFNESS = ${f(s.stiffness)}`);
  }
  out.push('}', '');
  out.push('object Durations {');
  for (const [k, v] of Object.entries(tokens.motion.durations)) out.push(`    const val ${k.replace(/[A-Z]/g, (c) => '_' + c).toUpperCase()} = ${v}`);
  out.push('}', '');
  out.push('/** How far each kind of control gives under the finger. */');
  out.push('object PressScale {');
  for (const [k, v] of Object.entries(tokens.motion.pressScale)) out.push(`    const val ${k.replace(/[A-Z]/g, (c) => '_' + c).toUpperCase()} = ${f(v)}`);
  out.push('}', '');
  out.push('object StateLayer {');
  out.push(`    const val PRESSED = ${f(tokens.state.pressed)}`);
  out.push(`    const val FOCUSED = ${f(tokens.state.focused)}`);
  out.push(`    const val DISABLED_CONTENT = ${f(tokens.state.disabledContent)}`);
  out.push(`    const val RELEASE_MS = ${tokens.state.releaseMs}`);
  out.push('}', '');
  out.push('/** Pixel-layer measurements. Cells are snapped to whole device pixels when drawn. */');
  out.push('object DitherTokens {');
  for (const [k, v] of Object.entries(tokens.dither.cell)) out.push(`    val cell${pascal(k)} = ${v}.dp`);
  for (const [k, v] of Object.entries(tokens.dither.edge)) out.push(`    val edge${pascal(k)} = ${v}.dp`);
  out.push(`    val progressTail = ${tokens.dither.progressTail}.dp`);
  out.push(`    const val RAMP_CURVE = ${f(tokens.dither.rampCurve)}`);
  out.push(`    const val RAMP_ALPHA_MIN = ${f(tokens.dither.rampAlpha.min)}`);
  for (const [k, v] of Object.entries(tokens.dither.textureDensity)) out.push(`    const val DENSITY_${k.toUpperCase()} = ${f(v)}`);
  out.push(`    const val SHIMMER_CELLS = ${tokens.dither.shimmer.cells}`);
  out.push(`    const val SHIMMER_FLOOR = ${f(tokens.dither.shimmer.floor)}`);
  out.push(`    const val SHIMMER_PEAK = ${f(tokens.dither.shimmer.peak)}`);
  out.push(`    const val SHIMMER_WIDTH = ${f(tokens.dither.shimmer.width)}`);
  out.push('}', '');
  out.push('object Sizes {');
  out.push(`    val MinTouch = ${tokens.size.minTouch}.dp`);
  out.push(`    val Button = ${tokens.size.button}.dp`);
  out.push(`    val ButtonCompact = ${tokens.size.buttonCompact}.dp`);
  out.push(`    val Chip = ${tokens.size.chip}.dp`);
  out.push(`    val Field = ${tokens.size.field}.dp`);
  out.push(`    val Nav = ${tokens.size.nav}.dp`);
  out.push(`    val DockMaxWidth = ${tokens.size.dockMaxWidth}.dp`);
  out.push('}', '');
  return out.join('\n');
}

function buildKotlinType() {
  const out = [`// ${HEADER}`, `package ${PKG}`, ''];
  out.push('import androidx.compose.runtime.Immutable');
  out.push('import androidx.compose.ui.text.TextStyle', '');
  out.push('/** The type scale. Pass your own instance to [DitherTheme] to change it. */');
  out.push('@Immutable');
  out.push('data class DitherType(');
  for (const [name, s] of Object.entries(tokens.type.styles)) {
    const fn = s.family === 'mono' ? 'mono' : 'sans';
    if (s.uppercase) out.push('    /** Section labels. Always rendered upper-case. */');
    out.push(`    val ${name}: TextStyle = ${fn}(${s.size}, ${s.line}, ${s.weight}, ${s.tracking}f),`);
  }
  out.push(')', '');
  return out.join('\n');
}

// ---------------------------------------------------------------- write

const kt = join(root, 'compose/dither/src/main/kotlin/design/dither/theme');
const files = {
  [join(root, 'web/src/tokens.css')]: buildCss(),
  [join(root, 'web/src/tokens.js')]: buildJs(),
  [join(kt, 'GeneratedPalettes.kt')]: buildKotlinPalettes(),
  [join(kt, 'GeneratedTokens.kt')]: buildKotlinTokens(),
  [join(kt, 'GeneratedType.kt')]: buildKotlinType(),
};

let stale = 0;
for (const [path, content] of Object.entries(files)) {
  const current = existsSync(path) ? readFileSync(path, 'utf8') : null;
  if (current === content) continue;
  if (check) {
    console.error(`out of date: ${path.slice(root.length + 1)}`);
    stale++;
  } else {
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, content);
    console.log(`wrote ${path.slice(root.length + 1)}`);
  }
}
if (check && stale) {
  console.error('Run `npm run tokens` and commit the result.');
  process.exit(1);
}
if (check) console.log('tokens up to date');
