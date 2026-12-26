// cistern.js — the Cistern demo page. The picture, the touch handling and the sound are the plugin's own C++ (cistern.wasm).
import { el, bytes, wasm, draw, stage, look, Player, choice, sources, slider, playButton } from './demo.js';

const SHAPES = ['Rectangle', 'Long', 'Round end', 'Splayed', 'L', 'Round', 'Oval'], WALLS = ['Glass', 'Wood', 'Felt', 'Marble'], START = 3;
const first = { size: 1, decay: 1, damping: 0.35, wet: -4 };
const set = { ...first }; let on = true, shape = START;
const file = bytes('cistern.wasm'), x = await wasm((await file).slice(0));

// ---- the tank, as plain numbers: curve cen ra rb | src mic axis loose off | n (x y material bend)*n
const read = (n) => new Float64Array(x.memory.buffer, x.c_tank(), n).slice();
const shapeTank = (s) => read(x.c_shape(s));
let tank = shapeTank(START);
const corners = (t) => Array.from({ length: t[18] }, (_, i) => t.subarray(19 + 4 * i, 23 + 4 * i));
const settings = () => [set.size, set.decay, set.damping, 0.35, 0, 1], levels = () => [0, on ? set.wet : -60];

const player = new Player({
  kind: 'cistern', wasm: file, options: () => ({ tank, settings: settings(), levels: levels() }), heard,
  opened: (fs) => { player.send({ tank, settings: settings(), levels: levels() }); design({ rate: fs }); },
  sources: { piano: null, piece: null, drums: null } });

// ---- the designer: one tank at a time, always the newest next
const worker = new Worker('designer.js', { type: 'module' }); let busy = true, waiting = null;
worker.postMessage({ wasm: await file, tank, settings: settings(), rate: 48000 });
worker.onmessage = ({ data: { plan, rate, readout, paths } }) => {
  busy = false; if (plan && player.node && rate === player.context.sampleRate) player.send({ plan }, [plan]);
  const [lo, hi, area, , , , , , , , firstR] = readout;
  new Float64Array(x.memory.buffer, x.cv_pathBuffer(paths.length), paths.length).set(paths); x.cv_design(lo, hi);
  el('r-time').textContent = `${lo.toFixed(1)} s low · ${hi.toFixed(1)} s high`;
  el('r-first').textContent = firstR > 0 ? `${(firstR * 1000).toFixed(1)} ms` : '–';
  el('r-tank').textContent = `${Math.round(area)} m²`;
  if (waiting) { const w = waiting; waiting = null; design(w); }
};
function design(m) { if (busy) waiting = { ...waiting, ...m }; else { busy = true; worker.postMessage(m); } }

function changed(newTank) {
  if (newTank) { tank = newTank; player.send({ tank }); design({ tank }); sizes(); walls(); }
}
function turned() { const s = settings(); player.send({ settings: s }); design({ settings: s }); x.cv_params(set.size, 0, 1); }

// ---- the picture
let water = null, wctx, wimg;
const waterNow = () => {
  if (!water) { water = document.createElement('canvas'); water.width = 520; water.height = 320; wctx = water.getContext('2d'); wimg = wctx.createImageData(520, 320); }
  const p = x.cv_water(); if (p) { wimg.data.set(new Uint8Array(x.memory.buffer, p, wimg.data.length)); wctx.putImageData(wimg, 0, 0); }
  return water;
};
x.cv_start(1);
new Float64Array(x.memory.buffer, x.c_tank(), tank.length).set(tank); x.cv_setTank(); x.cv_params(1, 0, 1);
look((dark) => x.cv_dark(dark ? 1 : 0));
const DOES = { move: 0, enter: 1, leave: 2, down: 3, drag: 4, up: 5, double: 6 }, CURSOR = ['default', 'pointer', 'grabbing', 'ew-resize', 'ns-resize', 'nesw-resize'];
let invited = false;
stage(el('tank'), {
  size: (w, h) => x.cv_size(w, h),
  tick(t, g) {
    const go = x.cv_tick(t); if (!invited) { invited = true; x.cv_invite(8); }
    if (go) draw(g, x, waterNow);
    if (x.cv_took(0)) { shape = -1; shapes.set(-1); changed(read(x.cv_getTank())); }
    if (x.cv_took(1)) walls();
  },
  grabs: (px, py) => x.cv_grabs(px, py) === 1,
  pointer(what, px, py) { x.cv_pointer(DOES[what], px, py); el('tank').style.cursor = CURSOR[x.cv_cursor()] || 'default'; },
});
function heard(m) { if (m.totals) x.cv_totals(...m.totals, player.context.sampleRate, 0); }

// ---- the controls
const icon = (t) => {
  if (t[0]) return `<ellipse cx="22" cy="14" rx="${12 * Math.min(1.6, t[3] / t[4])}" ry="12"/>`;
  const c = corners(t), xs = c.map((p) => p[0]), ys = c.map((p) => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0 + Math.max(...c.map((p) => p[3])), h = Math.max(...ys) - y0;
  const area = c.reduce((a, p, i) => { const q = c[(i + 1) % c.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0), sg = area > 0 ? 1 : -1;
  const k = Math.min(38 / w, 24 / h), X = (v) => (22 + (v - x0 - w / 2) * k).toFixed(1), Y = (v) => (14 + (v - y0 - h / 2) * k).toFixed(1);
  let d = `M${X(c[0][0])} ${Y(c[0][1])}`;
  c.forEach((p, i) => { const q = c[(i + 1) % c.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), b = p[3];
    if (Math.abs(b) > 0.05) { const r = (L * L / 4 + b * b) / (2 * Math.abs(b)) * k; d += `A${r.toFixed(1)} ${r.toFixed(1)} 0 0 ${b * sg > 0 ? 1 : 0} ${X(q[0])} ${Y(q[1])}`; } else d += `L${X(q[0])} ${Y(q[1])}`; });
  return `<path d="${d}Z"/>`;
};
const shapes = choice(el('shapes'), SHAPES.map((n, i) => [i, n]), START, (s) => { shape = s; const t = shapeTank(s); x.cv_setTank(); changed(t); x.cv_invite(4); });
[...el('shapes').children].forEach((b, i) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 44 28'); s.setAttribute('aria-hidden', 'true'); s.innerHTML = icon(shapeTank(i)); b.prepend(s); });

const across = () => {
  if (tank[0]) return [2 * tank[3], 2 * tank[4]];
  const c = corners(tank), xs = c.map((p) => p[0]), ys = c.map((p) => p[1]); return [Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys)];
};
const sizeWords = (s) => { const [w, h] = across(); return tank[0] && tank[3] === tank[4] ? `Ø ${Math.round(w * s)} m` : `${Math.round(w * s)} × ${Math.round(h * s)} m`; };
const db = (v) => v <= -59.9 ? 'Off' : `${v > 0.04 ? '+' : v < -0.04 ? '−' : ''}${Math.abs(v).toFixed(1)} dB`;
const slide = (id, o, tell) => slider(el(id), el('o-' + id), o, (v) => { set[id] = v; tell(); });
const sliders = {
  size: slide('size', { from: (v) => 0.25 * 12 ** v, to: (v) => Math.log(v / 0.25) / Math.log(12), words: sizeWords, reset: 1 }, turned),
  decay: slide('decay', { from: (v) => 2 ** ((v - 0.5) * 2), to: (v) => Math.log2(v) / 2 + 0.5, words: (v) => `× ${v.toFixed(2)}`, reset: 1 }, turned),
  damping: slide('damping', { from: (v) => v, to: (v) => v, words: (v) => `${Math.round(v * 100)}%`, reset: 0.35 }, turned),
  wet: slide('wet', { from: (v) => v * 66 - 60, to: (v) => (v + 60) / 66, words: db, reset: -4 }, () => { if (!on) { on = true; compare.set(true); } player.send({ levels: levels() }); }),
};
const show = () => { for (const k in sliders) sliders[k].set(set[k]); };
function sizes() { sliders.size.set(set.size); }
function walls() {
  const w = x.cv_wall(), c = corners(tank);
  el('wall').textContent = tank[0] ? (tank[3] === tank[4] ? 'Round wall' : 'Oval wall') : w >= 0 && w < c.length ? `Wall ${w + 1} of ${c.length}` : 'All walls';
  el('hint').textContent = tank[0] ? 'Drag the rim, the In or a pickup.' : 'Drag a corner, a wall, the In or a pickup. Tap a wall to choose what it’s made of.';
  const m = tank[0] || w < 0 ? (c.every((p) => p[2] === c[0][2]) ? c[0][2] : -1) : c[w][2]; material.set(m);
}
const material = choice(el('material'), WALLS.map((n, i) => [i, n]), 0, (m) => { const own = shape; x.cv_material(m, 0); x.cv_took(0); shape = own; changed(read(x.cv_getTank())); });
el('paths').onchange = (e) => x.cv_showPaths(e.target.checked ? 1 : 0);
el('reset').onclick = () => { Object.assign(set, first); show(); shape = START; shapes.set(START); const t = shapeTank(START); x.cv_setTank(); turned(); changed(t); player.send({ levels: levels() }); };
sources([['piano', 'Piano'], ['piece', 'Full piece'], ['drums', 'Drums']], 'piano', player, (v, going) => { if (!going) player.choose(v); });
const compare = choice(el('on'), [[true, 'Cistern on'], [false, 'Off']], true, (v) => { on = v; player.send({ levels: levels() }); });
playButton(el('play'), el('note'), player);
show(); walls();
window.demo = { x, player };
