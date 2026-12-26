// prism.js — the Prism demo page. The picture, the dots and the sound are the plugin's own C++ (prism.wasm).
import { el, bytes, wasm, draw, stage, look, Player, choice, sources, slider, playButton } from './demo.js';
import { showMe } from './showme.js';

const BANDS = ['Lo cut', 'Low', 'Lo mid', 'Hi mid', 'High', 'Hi cut'];
const F = [0, 2, 5, 8, 11, 14], G = [-1, 3, 6, 9, 12, -1], W = [-1, -1, 7, 10, -1, -1], S = [1, 4, -1, -1, 13, -1];
const RANGE = [[20, 2000], [30, 1000], [80, 2000], [600, 16000], [1500, 20000], [2000, 20000]];
const DARK = ['#8E9AA8', '#E2A55A', '#DC8C7E', '#A3C79C', '#8DBBDA', '#A497C4'], LIGHT = ['#56616E', '#9A6420', '#A3503F', '#4E7A47', '#3A6E91', '#625590'];
const file = bytes('prism.wasm'), x = await wasm((await file).slice(0));

const params = () => new Float32Array(x.memory.buffer, x.p_params(), 42);
// something to hear at once: warmer below, clearer above, less in the box between
const START = { 0: 40, 2: 110, 3: 4, 5: 380, 6: -5.5, 7: 1.2, 8: 2500, 9: 5, 10: 1, 11: 9000, 12: 3.5, 14: 17000 };
const FLAT = { 0: 10, 1: 0, 2: 120, 3: 0, 5: 300, 6: 0, 7: 1, 8: 3000, 9: 0, 10: 1, 11: 8000, 12: 0, 14: 22000, 15: 0 };
const put = (o) => { const p = params(); for (const k in o) p[k] = o[k]; };
put(START);
let sel = 3, tab = 'eq', panes = 0, dark = true, on = true;

// ---- Shadow's two parts: one that plays, and one that steps back when it does
const PARTS = { kick: 'Kick', bass: 'Bass', piano: 'Piano', pads: 'Pads' };
// for each pair: where to listen, where to cut, how wide, how deep, from what level, how fast and slow; and how much to turn the two up while they're alone
const PAIRS = {
  'kick bass': [60, 110, 3, -18, -42, 4, 200, 7], 'kick pads': [60, 500, 3, -18, -42, 4, 260, 7], 'kick piano': [60, 400, 3, -15, -42, 4, 240, 2],
  'piano bass': [500, 110, 3, -15, -34, 8, 260, 2], 'piano pads': [500, 500, 3, -18, -34, 8, 300, 2] };
let by = 'kick', of = 'bass', alone = true, wide = false, solo = false, kept = null, eqSource = 'band';
const mixes = (name) => {
  if (name !== 'pair') return [[name]];
  const pair = solo ? [of] : [of, by];
  return wide ? [pair, Object.keys(PARTS).filter((p) => p !== of && p !== by), ['stick']] : [pair];
};
const balance = () => player.send({ rest: tab === 'shadow' && !alone ? 1 : 0, lead: tab === 'shadow' && alone ? 10 ** (PAIRS[by + ' ' + of][7] / 20) : 1 });
const settle = () => { const q = PAIRS[by + ' ' + of], p = params(); for (let i = 0; i < 7; i++) p[19 + i] = q[i]; };

const player = new Player({
  kind: 'prism', wasm: file, options: () => ({ params: Array.from(params()) }), heard, mixes,
  opened: (rate) => { player.send({ on, params: Array.from(params()) }); balance(); if (rate !== 48000) x.pv_start(rate); },
  sources: { band: null, drums: null, pair: null } });
const send = () => player.send({ params: Array.from(params()) });

// ---- the picture
const seen = () => x.pv_look(dark ? 1 : 0, panes, tab === 'shadow' ? 1 : 0, sel, 0);
x.pv_start(48000);
look((d) => { dark = d; seen(); colours(); });
function colours() { const c = (dark ? DARK : LIGHT)[sel]; for (const id of ['bands', 'freq']) el(id).style.setProperty('--c', c); }
stage(el('glass'), {
  size: (w, h) => x.pv_size(w, h),
  tick(t, g) { if (x.pv_tick(t)) draw(g, x); if (x.pv_took()) { sel = tab === 'eq' ? x.pv_sel(0) : sel; send(); refresh(); } },
  grabs: (px, py) => x.pv_grabs(px, py) === 1,
  pointer(what, px, py) {
    if (show.showing && what !== 'down') return;
    touch(what, px, py);
  },
});
function touch(what, px, py) {
    if (what === 'down') { x.pv_down(px, py); if (tab === 'shadow' && x.pv_sel(1) !== 0) x.pv_look(dark ? 1 : 0, panes, 1, sel, 0); }
    else if (what === 'drag') x.pv_drag(px, py); else if (what === 'up') x.pv_up(); else if (what === 'double') x.pv_double(px, py);
    else if (what === 'move') el('glass').style.cursor = x.pv_grabs(px, py) ? 'grab' : 'default';
}
function heard(m) {
  if (!m.scope) return;
  new Float32Array(x.memory.buffer, x.pv_chunk(), m.scope.length).set(m.scope); x.pv_scope(m.scope.length);
  new Float32Array(x.memory.buffer, x.pv_meters(), 6).set(m.meters);
  if (tab === 'shadow') meters(m.meters[0], player.playing ? 20 * Math.log10(Math.max(1e-6, m.meters[3])) : -90);
}
let level = 0, dip = 0, told = 0;
function meters(duck, key) {                                          // the part that plays, and how much of the other is left
  const now = Math.max(0, Math.min(1, (key + 60) / 48)), t = performance.now();
  level = Math.max(now, level - 0.03); dip = duck;
  el('by-bar').style.transform = `scaleX(${level.toFixed(3)})`; el('of-bar').style.transform = `scaleX(${Math.max(0.04, 1 + dip / 24).toFixed(3)})`;
  el('by-name').className = key > params()[23] ? 'lit' : '';
  if (t - told > 90) { told = t; el('of-db').textContent = dip < -0.5 ? `−${Math.round(-dip)} dB` : ''; }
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
const bands = choice(el('bands'), BANDS.map((n, i) => [i, n]), sel, (v) => { sel = v; seen(); refresh(); });
let shape = null;
function refresh() {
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
// on the Shadow page the other part is the sidechain; on the EQ page Shadow is off
const key = () => { params()[17] = tab === 'shadow' ? 0 : 1; };
const source = sources([['band', 'Full piece'], ['drums', 'Drums']], 'band', player, (v, going) => { eqSource = player.source = v; if (!going) player.choose(v); });
const compare = choice(el('on'), [[true, 'Prism on'], [false, 'Off']], true, (v) => { on = v; player.send({ on }); });
const tabs = choice(el('tabs'), [['eq', 'EQ'], ['shadow', 'Shadow']], 'eq', (v) => { if (v !== tab) turnTo(v); });
function turnTo(v) {
  tab = v; for (const id of ['eq', 'flat', 'source']) el(id).hidden = v !== 'eq'; el('shadow').hidden = v !== 'shadow';
  // Shadow is shown on one part's track, so the curve made for the whole piece waits on its own page
  if (v === 'shadow') { kept = Array.from(params().subarray(0, 16)); put(FLAT); params()[18] = 1; settle(); player.source = 'pair'; }
  else { params().set(kept); params()[18] = 0; player.source = eqSource; }
  if (el('own')) el('own').hidden = v !== 'eq' || eqSource !== 'own';
  key(); send(); seen(); hint(); refresh(); solo = false; wide = !alone; balance(); player.choose(player.source);
}
function names() {
  for (const [id, now, other, all] of [['by', by, of, ['kick', 'piano']], ['of', of, by, ['bass', 'pads', 'piano']]]) {
    const e = el(id); e.textContent = '';
    for (const p of all) { const o = document.createElement('option'); o.value = p; o.textContent = PARTS[p]; o.disabled = p === other; o.selected = p === now; e.append(o); }
    el(id + '-name').textContent = PARTS[now];
  }
}
function pair(a, b) { by = a; of = b; solo = false; wide = !alone; names(); settle(); send(); refresh(); balance(); player.choose('pair'); }
el('by').onchange = (e) => pair(e.target.value, of); el('of').onchange = (e) => pair(by, e.target.value);
const hear = (v) => { alone = v; if (!v && !wide) { wide = true; player.choose('pair'); } balance(); };
const aloneOn = choice(el('alone'), [[true, 'Just these two'], [false, 'Everything']], true, hear);
function hint() {
  el('hint').textContent = tab === 'eq' ? 'Drag a dot. Double-tap it to reset it.' : 'Drag the key to where Shadow listens, and the diamond to where it cuts.';
}
el('flat').onclick = () => { put(FLAT); send(); refresh(); };
playButton(el('play'), el('note'), player);
key(); hint(); names(); refresh();

// ---- "Show me": the demo playing itself. Each part starts with a bar of the music (4.27 s).
// where a frequency and a gain are in the picture: take hold of a dot, see what two places give, and put everything back
const places = () => {
  const w = el('glass').clientWidth, h = el('glass').clientHeight, was = Array.from(params()), p = params(), see = sel; let got = null;
  for (let b = 6; b < h && !got; b += 12) for (let a = 6; a < w && !got; a += 12) {
    if (!x.pv_down(a, b)) continue;
    const i = x.pv_sel(0); if (i < 1 || i > 4) { x.pv_up(); continue; }
    const at = (u, v) => { x.pv_drag(u, v); return [Math.log(p[F[i]]), p[G[i]]]; }, [f0, g0] = at(a, h * 0.4), [f1, g1] = at(a + 24, h * 0.55);
    x.pv_up(); if (f1 !== f0 && g1 !== g0) got = (f, g) => [a + 24 * (Math.log(f) - f0) / (f1 - f0), h * (0.4 + 0.15 * (g - g0) / (g1 - g0))];
  }
  p.set(was); x.pv_took(); sel = see; seen(); return got;
};
let place = null;
const dot = (i, f, g) => ({ at: 0.5, take: 1.6, from: () => (place = places())(params()[F[i]], params()[G[i]]), to: () => place(f, g) });
const shadow = (v) => { params()[18] = v; shOn.set(v); send(); };
const BARS = 51200 * 4 / 48000, only = (v) => { alone = v; aloneOn.set(v); balance(); };
const again = (s) => { solo = s; wide = true; player.choose('pair'); };
const lone = () => { by = 'kick'; of = 'bass'; names(); settle(); shadow(0); only(true); refresh(); };
const eqParts = [
  { say: 'This is the full piece, with nothing changed.' },
  { say: 'Lift the lows, and the bass fills out.', drag: dot(1, 110, 7) },
  { say: 'Dip the low mids, and it clears up.', drag: dot(2, 330, -8) },
  { say: 'Lift the high mids, and the piano comes closer.', drag: dot(3, 2600, 7) },
];
const shadowParts = [
  { say: 'This is Shadow. Here’s the bass on its own.', act() { if (tab === 'shadow') return; tabs.set('shadow'); turnTo('shadow'); lone(); again(true); } },
  { say: 'Add the kick, and the two collide.', act() { again(false); } },
  { say: 'Turn Shadow on. The kick lands, and the bass steps back.', act() { shadow(1); } },
  { say: 'Now you can hear both.' },
  { say: 'And here it is with everything else.', act() { only(false); } },
  { say: 'Your turn. Pick two.' },
].map((p) => ({ ...p, get see() { return el('duo'); } }));
const show = showMe({
  button: el('show'), player, canvas: el('glass'), pointer: touch,
  start() {
    on = true; compare.set(true); player.send({ on });
    if (tab === 'eq') { put(FLAT); params()[18] = 0; send(); refresh(); eqSource = 'band'; source.set('band'); player.source = 'band'; }
    else { lone(); solo = true; player.source = 'pair'; }
    wide = true; for (const n of ['kick', 'bass', 'piano', 'pads', 'stick']) player.part(n).catch(() => {});           // (the second half's parts arrive while the first half plays)
  },
  stopped() { if (solo) again(false); },                                 // (taken over while the bass was alone: the kick comes back)
  parts() { const p = tab === 'eq' ? [...eqParts, ...shadowParts] : shadowParts; return { seconds: p.length * BARS, parts: p.map((q, i) => Object.defineProperties({}, { ...Object.getOwnPropertyDescriptors(q), at: { value: i * BARS } })) }; },
});
window.demo = { show, x, player };
