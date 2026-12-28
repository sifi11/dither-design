// Docs site behaviour. Demo markup is captured as code *before* the library upgrades the elements
// (upgrading adds runtime attributes), so the library is imported dynamically afterwards.

const dedent = (s) => {
  const lines = s.replace(/^\n+|\s+$/g, '').split('\n');
  const pad = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length));
  return lines.map((l) => l.slice(pad)).join('\n');
};
const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Each highlighter is one pass over the source, so it never matches the markup it has just added.
const tok = (kind, s) => `<span class="tok-${kind}">${escapeHtml(s)}</span>`;

function highlightHtml(src) {
  return src.replace(/(<!--[\s\S]*?-->)|(<\/?)([\w-]+)((?:"[^"]*"|[^">])*)|[^<]+|</g, (m, comment, open, tag, attrs) => {
    if (comment) return tok('com', comment);
    if (!tag) return escapeHtml(m);
    return escapeHtml(open) + tok('tag', tag) + attrs.replace(/([\w-]+)(?:=("[^"]*"))?/g, (_, name, value) => tok('attr', name) + (value ? `=${tok('str', value)}` : ''));
  });
}

function highlightCode(src) {
  return src.replace(/('[^'\n]*'|"[^"\n]*")|(\/\/.*|# .*)|[^'"/#]+|./g, (m, string, comment) => (string ? tok('str', string) : comment ? tok('com', comment) : escapeHtml(m)));
}

// 1. Code under every live demo, from its markup as written.
for (const stage of document.querySelectorAll('.demo > .stage')) {
  if (stage.closest('.demo').hasAttribute('data-nocode')) continue;
  const code = dedent(stage.innerHTML.replace(/ data-(open|menu|close|toast|toast-action|step)(="[^"]*")?/g, '').replace(/ id="[^"]*"/g, '').replace(/=""/g, ''));
  const details = document.createElement('details');
  details.innerHTML = `<summary>HTML</summary><pre></pre>`;
  details.querySelector('pre').innerHTML = highlightHtml(code);
  stage.after(details);
}
for (const pre of document.querySelectorAll('pre[data-lang]')) {
  if (pre.dataset.lang === 'html') pre.innerHTML = highlightHtml(pre.textContent);
  else pre.innerHTML = highlightCode(pre.textContent);
}

const lib = await import('../web/src/index.js');
const { tokens, setTheme, onThemeChange, color, toast, shapes, bayer } = lib;

// 2. Theme controls, remembered between visits.
const saved = JSON.parse(localStorage.getItem('dither-theme') || '{}');
const state = { palette: 'slate', mode: 'system', dither: 1, ...saved };
const MODES = ['system', 'light', 'soft', 'white', 'dark', 'black'];
const modeCtl = document.getElementById('mode');
const ditherBtn = document.getElementById('dither-btn');
const intensity = document.getElementById('intensity');
const ditherSwitch = document.getElementById('dither-switch');

function apply() {
  setTheme({ palette: state.palette, mode: state.mode, dither: state.dither > 0 ? state.dither : false });
  localStorage.setItem('dither-theme', JSON.stringify(state));
  modeCtl.value = MODES.indexOf(state.mode);
  ditherBtn.selected = state.dither > 0;
  ditherSwitch.checked = state.dither > 0;
  intensity.value = state.dither;
  for (const key of ['palette', 'mode'])
    document.querySelectorAll(`#${key}-menu dt-menu-item`).forEach((i) => i.toggleAttribute('selected', i.getAttribute('value') === state[key]));
  document.querySelectorAll('.palette').forEach((p) => p.classList.toggle('current', p.dataset.name === state.palette));
}
modeCtl.addEventListener('change', (e) => ((state.mode = MODES[e.detail.value]), apply()));
ditherBtn.addEventListener('change', (e) => ((state.dither = e.detail.selected ? 1 : 0), apply()));
ditherSwitch.addEventListener('change', (e) => ((state.dither = e.detail.checked ? 1 : 0), apply()));
intensity.addEventListener('change', (e) => {
  state.dither = Math.round(e.detail.value * 100) / 100;
  apply();
});
const title = (s) => s[0].toUpperCase() + s.slice(1);
document.getElementById('palette-menu').innerHTML = Object.entries(tokens.paletteGroups)
  .map(([group, names]) => `<div class="menu-group dt-overline">${title(group)}</div>` + names.map((n) => `<dt-menu-item value="${n}" icon="circle">${title(n)}</dt-menu-item>`).join(''))
  .join('');
for (const key of ['palette', 'mode']) {
  const menu = document.getElementById(`${key}-menu`);
  document.getElementById(`${key}-btn`).addEventListener('click', (e) => menu.openAt(e.currentTarget));
  menu.addEventListener('select', (e) => ((state[key] = e.detail.value), apply()));
}

// 3. Generic wiring for demos.
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-href],[data-open],[data-close],[data-menu],[data-toast],[data-action]');
  if (!t) return;
  if (t.dataset.href) {
    if (t.dataset.href.startsWith('#')) document.querySelector(t.dataset.href)?.scrollIntoView({ behavior: 'smooth' });
    else window.open(t.dataset.href, '_blank', 'noopener');
  }
  if (t.dataset.open) document.getElementById(t.dataset.open).show();
  if (t.hasAttribute('data-close')) t.closest('dt-dialog, dt-sheet')?.close('action');
  if (t.dataset.menu) document.getElementById(t.dataset.menu).openAt(t);
  if (t.dataset.toast) toast(t.dataset.toast, t.dataset.toastAction ? { action: t.dataset.toastAction, onAction: () => toast('Undone') } : {});
  if (t.dataset.action === 'rail') document.body.classList.toggle('rail-open');
});
const closeRail = () => document.body.classList.remove('rail-open');
document.querySelectorAll('.rail a').forEach((a) => a.addEventListener('click', closeRail));
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || !document.body.classList.contains('rail-open')) return;
  closeRail();
  document.getElementById('rail-btn').focus();
});
matchMedia('(min-width: 861px)').addEventListener('change', closeRail);

// Phones lay the API tables out as blocks, which drops their table semantics in some browsers; keep them.
for (const t of document.querySelectorAll('.api')) {
  t.setAttribute('role', 'table');
  t.querySelectorAll('tr').forEach((r) => r.setAttribute('role', 'row'));
  t.querySelectorAll('th').forEach((c) => c.setAttribute('role', 'columnheader'));
  t.querySelectorAll('td').forEach((c) => c.setAttribute('role', 'cell'));
}

// 4. Colour: palette cards and role swatches.
const STRIP = ['bg', 'surface', 'raised', 'high', 'hairlineStrong', 'accentWash', 'accent'];
const kebab = (s) => s.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
const paletteGrids = document.getElementById('palettes');
for (const [group, names] of Object.entries(tokens.paletteGroups)) {
  paletteGrids.insertAdjacentHTML('beforeend', `<h3>${title(group)}</h3><div class="palettes" data-group="${group}"></div>`);
  for (const name of names) paletteGrids.lastElementChild.append(paletteCard(name));
}
function paletteCard(name) {
  const b = document.createElement('button');
  b.className = 'palette';
  b.dataset.name = name;
  b.dataset.palette = name;
  b.innerHTML = `<div class="strip">${STRIP.map((r) => `<i style="background:var(--dt-${kebab(r)})"></i>`).join('')}</div><div class="meta"><span>${title(name)}</span><span class="dt-mono-small dt-tertiary" data-hex></span></div>`;
  b.addEventListener('click', () => ((state.palette = name), apply()));
  return b;
}
const ROLE_NOTES = {
  bg: 'Window', surface: 'Sheets, fields', raised: 'Cards, menus, nav', high: 'Toasts, tracks', hairline: 'Dividers', hairlineStrong: 'Outlines',
  text: 'Primary text', textSecondary: 'Supporting', textTertiary: 'Meta, placeholders', accent: 'Selection, primary', onAccent: 'On accent',
  accentWash: 'Selected rows, chips', danger: 'Destructive', positive: 'Success',
};
const roles = document.getElementById('roles');
function paintRoles() {
  const root = document.documentElement;
  roles.innerHTML = Object.keys(ROLE_NOTES)
    .map((r) => `<div class="role"><i style="background:var(--dt-${kebab(r)})"></i><div><b>${r}</b><span>${color(root, r).toUpperCase()} · ${ROLE_NOTES[r]}</span></div></div>`)
    .join('');
  // Cards preview each palette in the page's current mode.
  const dark = getComputedStyle(root).colorScheme.includes('dark');
  const mode = state.mode !== 'system' ? state.mode : dark ? 'dark' : 'light';
  document.querySelectorAll('.palette').forEach((p) => {
    p.dataset.mode = mode;
    p.querySelector('[data-hex]').textContent = tokens.palettes[p.dataset.name][mode].accent;
  });
}

// 5. Type scale.
const TYPES = [
  ['display', 'Ordered dither'], ['headline', 'Expressive shapes'], ['title', 'Colour roles'], ['body', 'Every fade is thresholded against one matrix.'],
  ['body-strong', 'Spring motion'], ['small', 'Fifteen palettes · five modes'], ['button', 'Save changes'], ['overline', 'Section label'],
  ['mono', '32 / 64'], ['mono-small', '8×8 MATRIX'], ['mono-large', '12:48'],
];
document.getElementById('typescale').innerHTML = TYPES.map(([n, s]) => {
  const spec = getComputedStyle(document.documentElement).getPropertyValue(`--dt-type-${n}`).replace(/ var\(--dt-font-(\w+)\)/, ' $1');
  return `<div class="type-row"><span class="name">${n}</span><span class="sample dt-${n}">${s}</span><span class="spec">${spec.trim()}</span></div>`;
}).join('');

// 6. Shapes.
document.getElementById('shapes').innerHTML = shapes.SHAPE_NAMES.map((n) => `<div class="shape-cell"><dt-shape name="${n}" size="56"></dt-shape><span>${n}</span></div>`).join('');

// 7. Springs.
const springGrid = document.getElementById('springs');
for (const [name, s] of Object.entries(tokens.springs)) {
  const pts = s.easing.slice(7, -1).split(',').map(Number);
  const min = Math.min(0, ...pts), max = Math.max(1, ...pts);
  const y = (v) => 80 - ((v - min) / (max - min)) * 72;
  const d = pts.map((v, i) => `${i ? 'L' : 'M'}${((i / (pts.length - 1)) * 100).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  const el = document.createElement('div');
  el.className = 'spring';
  el.innerHTML = `<h4>${name}<span>ζ ${s.dampingRatio} · k ${s.stiffness} · ${s.ms}ms</span></h4>
    <svg viewBox="0 0 100 90" preserveAspectRatio="none"><line x1="0" x2="100" y1="${y(1)}" y2="${y(1)}" stroke="var(--dt-hairline-strong)" stroke-dasharray="2 2" vector-effect="non-scaling-stroke"/><path d="${d}" fill="none" stroke="var(--dt-accent)" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>
    <p>${{ snappy: 'Most state changes: colour, position, press scale.', gentle: 'Calm settles: a wave flattening, large layout.', sheet: 'Sheets rising into place.', bouncy: 'Small celebratory pops.', springy: 'Shapes that morph, things that pop in.', press: 'Press feedback: squaring off under the finger.' }[name]}</p>
    <div class="track"><div class="ball" style="transition:left var(--dt-spring-${name}-ms) var(--dt-spring-${name})"></div></div>`;
  el.addEventListener('click', () => el.classList.toggle('go'));
  springGrid.append(el);
}

// 8. Bayer matrix.
const grid = document.getElementById('bayer');
grid.innerHTML = Array.from(bayer.MATRIX, (v) => `<i data-v="${v}">${v}</i>`).join('');
const paintBayer = (limit) => {
  for (const c of grid.children) {
    const v = +c.dataset.v;
    const on = v <= limit;
    c.style.background = on ? 'var(--dt-accent)' : 'var(--dt-surface)';
    c.style.color = on ? 'var(--dt-on-accent)' : 'var(--dt-text-tertiary)';
  }
};
paintBayer(31);
grid.addEventListener('pointerover', (e) => e.target.dataset.v && paintBayer(+e.target.dataset.v));

// 9. Densities, edges, illustrations.
document.getElementById('density').innerHTML = Array.from({ length: 9 }, (_, i) => `<div><dt-texture density="${i / 8}" color="accent"></dt-texture>${Math.round((i / 8) * 64)}/64</div>`).join('');
const lines = Array.from({ length: 16 }, (_, i) => `<i style="width:${40 + ((i * 37) % 55)}%"></i>`).join('');
document.getElementById('edge-lines').innerHTML = lines;
document.getElementById('edge-lines-off').innerHTML = lines;
const illus = document.getElementById('illus');
illus.innerHTML = ['disc', 'search', 'wave', 'signal', 'stack', 'download', 'inbox'].map((k) => `<div data-kind="${k}"><dt-illustration kind="${k}" size="110"></dt-illustration><span>${k}</span></div>`).join('');
illus.addEventListener('click', (e) => e.target.closest('[data-kind]')?.querySelector('dt-illustration').develop());

// 10. Gallery.
const PLATES = [
  ['Soft relief', 'Moss palette', 'art/cover-1.svg'], ['Low sun', 'Harbor palette', 'art/cover-2.svg'],
  ['Orbits', 'Graphite palette', 'art/cover-3.svg'], ['Dune study', 'Dune palette', 'art/cover-4.svg'],
];
let plate = 0;
document.querySelectorAll('[data-step]').forEach((b) =>
  b.addEventListener('click', () => {
    plate = (plate + +b.dataset.step + PLATES.length) % PLATES.length;
    const [title, note, art] = PLATES[plate];
    document.getElementById('gal-reveal').swap(() => document.getElementById('gal-art').setAttribute('src', art));
    document.getElementById('gal-title').swap(() => (document.getElementById('gal-title').innerHTML = `<h3>${title}</h3><p>${note}</p>`));
    document.getElementById('gal-backdrop').setAttribute('src', art);
    document.getElementById('gal-progress').value = (plate + 1) / PLATES.length;
    document.getElementById('gal-count').textContent = `${plate + 1} / ${PLATES.length}`;
  }),
);

// 11. A progress bar that keeps moving.
const prog = document.getElementById('prog-demo');
let p = 0.2;
setInterval(() => {
  p = p >= 1 ? 0.05 : Math.min(1, p + 0.07);
  prog.value = p;
}, 700);

// 12. Token sample.
const s = tokens.springs.springy;
document.getElementById('token-sample').innerHTML = highlightCode(`:root {
  --dt-type-body: 400 15px/21px var(--dt-font-sans);
  --dt-radius-l: 22px;
  --dt-spring-springy: ${s.easing.replace(/(, [^,]+){30}\)$/, ', …)')};
  --dt-spring-springy-ms: ${s.ms}ms;
  --dt-cell-fine: 1.5px;
}
[data-palette="moss"][data-mode="dark"] {
  --dt-bg: #0B0F0D;
  --dt-accent: #A9CDB4;
  …
}`);

// 13. Scroll spy for the rail.
const links = new Map([...document.querySelectorAll('.rail a')].map((a) => [a.getAttribute('href').slice(1), a]));
const spy = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      links.forEach((a) => a.classList.remove('active'));
      links.get(e.target.id)?.classList.add('active');
    }
  },
  { rootMargin: '-30% 0px -60% 0px' },
);
document.querySelectorAll('section.doc, #overview').forEach((s) => spy.observe(s));

onThemeChange(paintRoles);
apply();
paintRoles();
