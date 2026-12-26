// cistern.js — the Cistern demo page. The picture, the touch handling and the sound are the plugin's own C++ (cistern.wasm).
import { el, bytes, wasm, draw, stage, look, Player, choice, sources, slider, playButton } from './demo.js';
import { showMe } from './showme.js';

const SHAPES = ['Rectangle', 'Long', 'Round end', 'Splayed', 'L', 'Round', 'Oval', '4km'], WALLS = ['Glass', 'Wood', 'Felt', 'Marble'], START = 3, KM = 7;
const first = { size: 1, decay: 1, damping: 0.35, wet: -4 };
const set = { ...first }; let on = true, shape = START;
const file = bytes('cistern.wasm'), x = await wasm((await file).slice(0));

// ---- the tank, as plain numbers: curve cen ra rb | src mic axis loose off | n (x y material bend)*n
const read = (n) => new Float64Array(x.memory.buffer, x.c_tank(), n).slice();
const shapeTank = (s) => read(s === KM ? fourKm() : x.c_shape(s));
// Jordan's "4km": a wooden oval 3742 by 394 metres, the In by the lower rim and a pickup near each tip. The piano comes back as a long pad.
function fourKm() {
  const n = x.c_shape(6), t = new Float64Array(x.memory.buffer, x.c_tank(), n), [, cx, cy, ra, rb] = t, a = 1871, b = 197.199;      // (the plugin's oval, stretched)
  for (let i = 19; i < n; i += 4) { t[i] = cx + (t[i] - cx) * a / ra; t[i + 1] = cy + (t[i + 1] - cy) * b / rb; t[i + 2] = 1; }
  t.set([a, b, cx, cy + 188, cx - 1628, cy + 4, cx + 1754, cy - 25.5], 3);
  return n;
}
let tank = shapeTank(START);
const corners = (t) => Array.from({ length: t[18] }, (_, i) => t.subarray(19 + 4 * i, 23 + 4 * i));
const settings = () => [set.size, set.decay, set.damping, 0.35, 0, 1], levels = () => [0, on ? set.wet : -60];

const player = new Player({
  kind: 'cistern', wasm: file, options: () => ({ tank, settings: settings(), levels: levels() }), heard,
  opened: (fs) => { player.send({ tank, settings: settings(), levels: levels() }); design({ rate: fs }); },
  sources: { piano: null, piece: null, drums: null, 'voice-cello': null, voice: null, cello: null } });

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
let darkNow = false; look((dark) => { darkNow = dark; x.cv_dark(dark ? 1 : 0); });
const DOES = { move: 0, enter: 1, leave: 2, down: 3, drag: 4, up: 5, double: 6 }, CURSOR = ['default', 'pointer', 'grabbing', 'ew-resize', 'ns-resize', 'nesw-resize'];
let invited = false;
// the In is where the sound comes in, and the dot most worth dragging: it gets a ring and a clear name, which asks to be dragged until it has been
let asking = true;
const nameIn = (word, a, b) => {
  if (word !== 'In') return false;
  const tag = el('in'), px = a - (darkNow ? 14 : 11), py = b - 4, ask = asking && !show.showing, say = ask ? 'Drag the In' : 'In';
  tag.hidden = false; tag.style.transform = `translate(${px}px,${py}px)`; tag.className = (ask ? 'ask' : '') + (px > el('tank').clientWidth - 130 ? ' left' : '');
  if (tag.lastElementChild.textContent !== say) tag.lastElementChild.textContent = say;
  return true;
};
stage(el('tank'), {
  size: (w, h) => x.cv_size(w, h),
  tick(t, g) {
    const go = x.cv_tick(t); if (!invited) { invited = true; x.cv_invite(8); }
    if (go) draw(g, x, waterNow, null, nameIn);
    if (x.cv_took(0)) { const t = read(x.cv_getTank()); if (!show.showing && (t[5] !== tank[5] || t[6] !== tank[6]) && t[3] === tank[3] && t[18] === tank[18]) asking = false; shape = -1; shapes.set(-1); changed(read(x.cv_getTank())); }
    if (x.cv_took(1)) walls();
  },
  grabs: (px, py) => x.cv_grabs(px, py) === 1,
  pointer(what, px, py) { if (show.showing && what !== 'down') return; x.cv_pointer(DOES[what], px, py); el('tank').style.cursor = CURSOR[x.cv_cursor()] || 'default'; },
});
function heard(m) { if (m.totals) x.cv_totals(...m.totals, player.context.sampleRate, 0); }

// ---- the controls
const icon = (t) => {
  if (t[3] > 9 * t[4]) return '<ellipse cx="22" cy="14" rx="20" ry="2.6"/>';
  if (t[0]) return `<ellipse cx="22" cy="14" rx="${12 * Math.min(1.6, t[3] / t[4])}" ry="12"/>`;
  const c = corners(t), xs = c.map((p) => p[0]), ys = c.map((p) => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0 + Math.max(...c.map((p) => p[3])), h = Math.max(...ys) - y0;
  const area = c.reduce((a, p, i) => { const q = c[(i + 1) % c.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0), sg = area > 0 ? 1 : -1;
  const k = Math.min(38 / w, 24 / h), X = (v) => (22 + (v - x0 - w / 2) * k).toFixed(1), Y = (v) => (14 + (v - y0 - h / 2) * k).toFixed(1);
  let d = `M${X(c[0][0])} ${Y(c[0][1])}`;
  c.forEach((p, i) => { const q = c[(i + 1) % c.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), b = p[3];
    if (Math.abs(b) > 0.05) { const r = (L * L / 4 + b * b) / (2 * Math.abs(b)) * k; d += `A${r.toFixed(1)} ${r.toFixed(1)} 0 0 ${b * sg > 0 ? 1 : 0} ${X(q[0])} ${Y(q[1])}`; } else d += `L${X(q[0])} ${Y(q[1])}`; });
  return `<path d="${d}Z"/>`;
};
const shapes = choice(el('shapes'), SHAPES.map((n, i) => [i, n]), START, (s) => { shape = s; const t = shapeTank(s); x.cv_setTank(); if (s === KM) { Object.assign(set, first); showAll(); turned(); player.send({ levels: levels() }); } changed(t); x.cv_invite(4); });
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
const showAll = () => { for (const k in sliders) sliders[k].set(set[k]); };
function sizes() { sliders.size.set(set.size); }
function walls() {
  const w = x.cv_wall(), c = corners(tank);
  el('wall').textContent = tank[0] ? (tank[3] === tank[4] ? 'Round wall' : 'Oval wall') : w >= 0 && w < c.length ? `Wall ${w + 1} of ${c.length}` : 'All walls';
  el('hint').textContent = shape === KM ? 'Nearly four kilometers of wood. Every note becomes a long pad. Drag the gold In to move where the sound comes in.' : tank[0] ? 'Drag the gold In, where the sound comes in. Or drag the rim or a pickup.' : 'Drag the gold In, where the sound comes in. Or drag a corner, a wall or a pickup. Tap a wall to choose what it’s made of.';
  const m = tank[0] || w < 0 ? (c.every((p) => p[2] === c[0][2]) ? c[0][2] : -1) : c[w][2]; material.set(m);
}
const material = choice(el('material'), WALLS.map((n, i) => [i, n]), 0, (m) => { const own = shape; x.cv_material(m, 0); x.cv_took(0); shape = own; changed(read(x.cv_getTank())); });
el('paths').onchange = (e) => x.cv_showPaths(e.target.checked ? 1 : 0);
const reset = () => { Object.assign(set, first); showAll(); shape = START; shapes.set(START); const t = shapeTank(START); x.cv_setTank(); turned(); changed(t); player.send({ levels: levels() }); };
el('reset').onclick = reset;
const SONG = [['voice-cello', 'Together'], ['voice', 'Voice'], ['cello', 'Cello']];
const source = sources([['piano', 'Piano and drums', [['piano', 'Piano'], ['piece', 'Full piece'], ['drums', 'Drums']]], ['song', 'Voice and cello', SONG]], 'piano', player,
  (v, going) => { el('credit').hidden = !SONG.some(([n]) => n === v); if (!going) player.choose(v); });
const wetOn = (v) => { on = v; player.send({ levels: levels() }); };
const compare = choice(el('on'), [[true, 'Cistern on'], [false, 'Off']], true, wetOn);
playButton(el('play'), el('note'), player);
showAll(); walls();

// ---- "Show me": half a minute of the demo playing itself. Each part starts with a bar of the music (4.27 s).
// where a point of the tank is on the screen: the picture's own handles reach equally far past the tank on every side, so their edges give its scale and place
const onScreen = () => {
  const w = el('tank').clientWidth, h = el('tank').clientHeight, c = corners(tank), xs = c.map((p) => p[0]), ys = c.map((p) => p[1]);
  const mid = (v) => (Math.min(...v) + Math.max(...v)) / 2, wide = (v) => Math.max(...v) - Math.min(...v);
  let x0 = w, x1 = 0, y0 = h, y1 = 0;
  for (let b = 0; b < h; b += 2) for (let a = 0; a < w; a += 2) if ((a < x0 || a > x1 || b < y0 || b > y1) && x.cv_grabs(a, b)) { x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); }
  const s = (x1 - x0 - (y1 - y0)) / (wide(xs) - wide(ys));
  return (u, v) => [(x0 + x1) / 2 + (u - mid(xs)) * s, (y0 + y1) / 2 + (v - mid(ys)) * s];
};
let px = null; const corner = (i) => [tank[19 + 4 * i], tank[20 + 4 * i]];
const pick = (s, m) => { shape = s; shapes.set(s); shapeTank(s); x.cv_setTank(); x.cv_material(m, 1); x.cv_took(0); changed(read(x.cv_getTank())); };
const hall = () => {                                                  // where it starts: a long stone room, the In at one end and the pickups at the other
  const t = Float64Array.from([0, 0, 0, 0, 0, 3, 3, 15.5, 3.8, 18, 6.4, -2.5, -2.6, 0, 0, 0, 0, 0, 4, 0, 0, 3, 0, 22, 0, 3, 0, 22, 11, 3, 0, 0, 11, 3, 0]);
  shape = -1; shapes.set(-1); new Float64Array(x.memory.buffer, x.c_tank(), t.length).set(t); x.cv_setTank(); changed(t);
};
const sized = (v) => { set.size = v; sliders.size.set(v); turned(); };
const wallAt = (i, u) => { const a = corner(i), b = corner((i + 1) % tank[18]); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; };
const show = showMe({
  button: el('show'), player, canvas: el('tank'),
  pointer(what, a, b) { x.cv_pointer(DOES[what], a, b); if (what === 'up') x.cv_pointer(DOES.leave, a, b); },
  start() { reset(); hall(); wetOn(false); compare.set(false); source.set('piano'); el('credit').hidden = true; player.source = 'piano'; },
  parts: () => ({ seconds: 34, parts: [
    { at: 0, say: 'This is the dry piano, with no reverb.' },
    { at: 4.27, say: 'Now it’s in a long stone tank.', act() { wetOn(true); compare.set(true); } },
    { at: 8.53, say: 'Drag the In to the pickups, and the piano steps forward.', drag: { at: 0.6, take: 2.2, from: () => (px = onScreen())(tank[5], tank[6]), to: () => px((tank[7] + tank[9]) / 2 - 1.2, (tank[8] + tank[10]) / 2) } },
    { at: 12.8, say: 'Pull the walls in, and the room gets small.', drag: [
      { at: 0.3, take: 1.4, from: () => (px = onScreen())(...wallAt(2, 0.25)), to: ([a]) => [a, px(0, 7.6)[1]] },
      { at: 2.1, take: 1.5, from: () => (px = onScreen())(...wallAt(3, 0.27)), to: ([, b]) => [px(12.6, 0)[0], b] }] },
    { at: 17.07, say: 'Line it with felt, and the ring goes away.', act() { x.cv_material(2, 1); x.cv_took(0); changed(read(x.cv_getTank())); } },
    { at: 21.33, say: 'Now a marble oval, growing to the size of a cathedral.', act() { sized(0.5); pick(6, 3); }, turn: { at: 0.8, take: 5, set: (u) => sized(0.5 * 6 ** u) } },
    { at: 29.87, say: 'Your turn. Drag anything.' },
  ] }) });
window.demo = { show, x, player };
