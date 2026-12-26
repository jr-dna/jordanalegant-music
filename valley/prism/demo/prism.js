// prism.js — the Prism demo page. The picture, the dots and the sound are the plugin's own C++ (prism.wasm).
import { el, bytes, wasm, draw, stage, look, Player, choice, sources, slider, playButton } from './demo.js';

const BANDS = ['Lo cut', 'Low', 'Lo mid', 'Hi mid', 'High', 'Hi cut'];
const F = [0, 2, 5, 8, 11, 14], G = [-1, 3, 6, 9, 12, -1], W = [-1, -1, 7, 10, -1, -1], S = [1, 4, -1, -1, 13, -1];
const RANGE = [[20, 2000], [30, 1000], [80, 2000], [600, 16000], [1500, 20000], [2000, 20000]];
const DARK = ['#8E9AA8', '#E2A55A', '#DC8C7E', '#A3C79C', '#8DBBDA', '#A497C4'], LIGHT = ['#56616E', '#9A6420', '#A3503F', '#4E7A47', '#3A6E91', '#625590'];
const file = bytes('prism.wasm'), x = await wasm((await file).slice(0));

const params = () => new Float32Array(x.memory.buffer, x.p_params(), 42);
// something to hear at once: warmer below, clearer above, less in the box between
const START = { 0: 40, 2: 110, 3: 4, 5: 380, 6: -5.5, 7: 1.2, 8: 2500, 9: 5, 10: 1, 11: 9000, 12: 3.5, 14: 17000, 19: 60, 20: 75, 21: 2, 22: -15, 23: -36, 24: 4, 25: 160 };
const FLAT = { 0: 10, 2: 120, 3: 0, 5: 300, 6: 0, 7: 1, 8: 3000, 9: 0, 10: 1, 11: 8000, 12: 0, 14: 22000 };
const put = (o) => { const p = params(); for (const k in o) p[k] = o[k]; };
put(START);
let sel = 3, tab = 'eq', panes = 0, dark = true, on = true, opened = false;

const player = new Player({
  kind: 'prism', wasm: file, options: () => ({ params: Array.from(params()) }), heard,
  opened: (rate) => { player.send({ on, params: Array.from(params()) }); if (rate !== 48000) x.pv_start(rate); },
  sources: { band: null, drums: null, bass: 'kick' } });
const send = () => player.send({ params: Array.from(params()) });

// ---- the picture
const seen = () => x.pv_look(dark ? 1 : 0, panes, tab === 'shadow' ? 1 : 0, sel, 0);
x.pv_start(48000);
look((d) => { dark = d; seen(); colours(); });
function colours() { const c = (dark ? DARK : LIGHT)[sel]; for (const id of ['bands', 'freq']) el(id).style.setProperty('--c', c); }
stage(el('glass'), {
  size: (w, h) => x.pv_size(w, h),
  tick(t, g) { if (x.pv_tick(t)) draw(g, x); if (x.pv_took()) { sel = tab === 'eq' ? x.pv_sel(0) : sel; send(); show(); } },
  grabs: (px, py) => x.pv_grabs(px, py) === 1,
  pointer(what, px, py) {
    if (what === 'down') { x.pv_down(px, py); if (tab === 'shadow' && x.pv_sel(1) !== 0) x.pv_look(dark ? 1 : 0, panes, 1, sel, 0); }
    else if (what === 'drag') x.pv_drag(px, py); else if (what === 'up') x.pv_up(); else if (what === 'double') x.pv_double(px, py);
    else if (what === 'move') el('glass').style.cursor = x.pv_grabs(px, py) ? 'grab' : 'default';
  },
});
function heard(m) {
  if (!m.scope) return;
  new Float32Array(x.memory.buffer, x.pv_chunk(), m.scope.length).set(m.scope); x.pv_scope(m.scope.length);
  new Float32Array(x.memory.buffer, x.pv_meters(), 6).set(m.meters);
}

// ---- the controls, for whichever band is chosen
const hz = (f) => f < 1000 ? `${Math.round(f)} Hz` : `${(f / 1000).toFixed(1)} kHz`;
const db = (v) => `${v > 0.04 ? '+' : v < -0.04 ? '−' : ''}${Math.abs(v).toFixed(1)} dB`;
const log = (lo, hi) => ({ from: (v) => lo * (hi / lo) ** v, to: (f) => Math.log(f / lo) / Math.log(hi / lo) });
const line = (lo, hi, step) => ({ from: (v) => Math.round((lo + v * (hi - lo)) * step) / step, to: (v) => (v - lo) / (hi - lo) });
const freq = {
  from: (v) => { const [lo, hi] = RANGE[sel]; if (sel === 0) return v < 0.05 ? 10 : lo * (hi / lo) ** ((v - 0.05) / 0.95); if (sel === 5) return v > 0.95 ? 22000 : lo * (hi / lo) ** (v / 0.95); return lo * (hi / lo) ** v; },
  to: (f) => { const [lo, hi] = RANGE[sel], u = Math.log(f / lo) / Math.log(hi / lo); return sel === 0 ? (f < 15 ? 0 : 0.05 + 0.95 * u) : sel === 5 ? (f > 21000 ? 1 : 0.95 * u) : u; },
  words: (f) => (sel === 0 && f < 15) || (sel === 5 && f > 21000) ? 'Off' : hz(f) };
const slide = (id, o, at) => slider(el(id), el('o-' + id), o, (v) => { params()[at()] = v; send(); });
const s = {
  freq: slide('freq', freq, () => F[sel]),
  gain: slide('gain', { ...line(-15, 15, 10), words: db, reset: 0 }, () => G[sel]),
  width: slide('width', { ...log(0.3, 3), words: (v) => `${v.toFixed(1)} oct`, reset: 1 }, () => W[sel]),
  listen: slide('listen', { ...log(20, 20000), words: hz }, () => 19),
  cut: slide('cut', { ...log(20, 20000), words: hz }, () => 20),
  depth: slide('depth', { ...line(-24, 12, 2), words: db }, () => 22),
  threshold: slide('threshold', { ...line(-60, 0, 10), words: db }, () => 23),
};
const bands = choice(el('bands'), BANDS.map((n, i) => [i, n]), sel, (v) => { sel = v; seen(); show(); });
let shape = null;
function show() {
  const p = params(); bands.set(sel); colours();
  s.freq.set(p[F[sel]]);
  el('r-gain').hidden = G[sel] < 0; if (G[sel] >= 0) s.gain.set(p[G[sel]]);
  el('r-width').hidden = W[sel] < 0; if (W[sel] >= 0) s.width.set(p[W[sel]]);
  el('r-shape').hidden = S[sel] < 0;
  if (S[sel] >= 0) { el('shape').textContent = ''; shape = choice(el('shape'), [[0, 'Gentle'], [1, sel === 0 ? 'Steep' : 'Classic']], p[S[sel]] > 0.5 ? 1 : 0, (v) => { params()[S[sel]] = v; send(); }); }
  s.listen.set(p[19]); s.cut.set(p[20]); s.depth.set(p[22]); s.threshold.set(p[23]); shOn.set(p[18]); character.set(p[15]);
}
const shOn = choice(el('sh-on'), [[0, 'Off'], [1, 'On']], 0, (v) => { params()[18] = v; send(); });
const character = choice(el('character'), [[0, 'Clean'], [1, 'Colored']], 0, (v) => { params()[15] = v; send(); });
choice(el('view'), [[0, 'Caustics'], [1, 'Panes']], 0, (v) => { panes = v; seen(); });
// with the bass, the kick is the sidechain; anything else keys itself
const key = () => { params()[17] = player.source === 'bass' ? 0 : 1; };
const source = sources([['band', 'Full piece'], ['drums', 'Drums'], ['bass', 'Kick + bass']], 'band', player, pick);
function pick(v, going) { player.source = v; key(); send(); hint(); if (!going) player.choose(v); }
choice(el('on'), [[true, 'Prism on'], [false, 'Off']], true, (v) => { on = v; player.send({ on }); });
const tabs = choice(el('tabs'), [['eq', 'EQ'], ['shadow', 'Shadow']], 'eq', (v) => {
  tab = v; el('eq').hidden = v !== 'eq'; el('shadow').hidden = v !== 'shadow'; el('flat').hidden = v !== 'eq';
  if (v === 'shadow' && !opened) { opened = true; params()[18] = 1; if (player.source !== 'own') { source.set('bass'); pick('bass'); } show(); }
  seen(); hint();
});
function hint() {
  el('hint').textContent = tab === 'eq' ? 'Drag a dot. Double-tap it to reset it.'
    : player.source === 'bass' ? 'Each time the kick lands, the bass makes room for it. Drag the key to where it listens, and the diamond to where it cuts.'
    : 'Here the sound ducks itself. Choose Kick + bass to hear one make room for the other.';
}
el('flat').onclick = () => { put(FLAT); send(); show(); };
playButton(el('play'), el('note'), player);
key(); hint(); show();
window.demo = { x, player };
