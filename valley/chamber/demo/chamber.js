// chamber.js — the Cloud Chamber demo page. The picture, the touch handling and the sound are the plugin's own C++ (chamber.wasm).
import { el, bytes, wasm, draw, stage, look, Player, choice, sources, slider, playButton } from './demo.js';
import { showMe } from './showme.js';

const SOURCES = [['U-238', '4.47 billion years'], ['Pu-239', '24,110 years'], ['Rn-222', '3.8 days'], ['Am-241', '432 years'], ['Sr-90', '28.8 years'], ['Cs-137', '30.1 years'], ['Co-60', '5.27 years'], ['Track', '']];
const PRESETS = [[0, 'First Light'], [2, 'Dotted Orbit'], [4, 'Chain Reaction'], [5, 'Drum Tracker'], [6, 'Sling Shot'], [8, 'Shimmer Tank'], [9, 'Stutter Tank']];
const BPM = { piano: 56.25, piece: 56.25, drums: 56.25, claps: 120, 'voice-cello': 84, voice: 84, cello: 84, own: 120 }, GRAIN = ['1/64', '1/32', '1/16', '1/8', '1/4'];
const DECAY = 0, CRIT = 1, FIELD = 2, TIME = 3, MIX = 4, MODE = 6, SYNC = 7;
const LOUD = { 0: 0.6, 2: 0.5, 4: 0.6, 5: 0.55, 6: 0.6, 8: 0.55, 9: 0.4 };     // Mix, per preset: higher here than in the app, so that the echoes are easy to hear on any speaker
const file = bytes('chamber.wasm'), x = await wasm((await file).slice(0)), seed = (Math.random() * 2 ** 31) | 0;
const params = () => new Float32Array(x.memory.buffer, x.c_params(), 8), layout = () => new Uint8Array(x.memory.buffer, x.c_layout(), x.c_layoutSize()).slice();
const recall = (v) => { x.c_preset(v); params()[MIX] = LOUD[v]; };
recall(4);                                                                 // three sources near each other: there is something to see at once
let on = true, theme = 1, detector = false, preset = 4;

const player = new Player({
  kind: 'chamber', wasm: file, options: () => ({ params: params().slice(), layout: layout(), seed }), heard,
  opened: () => { player.send({ on, params: params().slice(), layout: layout(), bpm: BPM[player.source] }); designer.postMessage({ start: atOpen, decay: params()[DECAY] }); },
  sources: { piano: null, piece: null, drums: null, claps: null, 'voice-cello': null, voice: null, cello: null } });
let atOpen = params()[DECAY];
const options = player.options; player.options = () => { atOpen = params()[DECAY]; return options(); };
const designer = new Worker('designer.js', { type: 'module' });
designer.postMessage({ wasm: await file });
designer.onmessage = ({ data }) => player.send(data, [data.plan]);
const send = () => { player.send({ params: params().slice() }); if (player.node) designer.postMessage({ decay: params()[DECAY] }); };

// ---- the picture
const seen = () => { x.cv_look(detector ? 2 : theme); if (window.looks) window.looks.set(detector ? 2 : theme); };
x.cv_start(1, seed); x.cv_layout(1); x.ch_bpm(BPM.piano);
let back = null, backAt = -1;
const slow = () => {                                                       // the mist and the glows: drawn at half size every few frames, as the plugin does
  const v = x.b_version();
  if (v !== backAt) {
    const w = x.b_width(), h = x.b_height(); backAt = v;
    if (!back || back.width !== w || back.height !== h) { back = document.createElement('canvas'); back.width = w; back.height = h; }
    const g = back.getContext('2d', { alpha: false }); g.setTransform(1, 0, 0, 1, 0, 0); g.save(); draw(g, x, null, true); g.restore();
  }
  return back;
};
const canvas = el('chamber'); let last = 0, rates = 0;
stage(canvas, {
  size: (w, h) => { x.cv_size(w, h); last = 0; },
  tick(t, g) {
    if (t - last < 30) return; last = t;                                   // thirty pictures a second, as the plugin's
    x.cv_tick(t); draw(g, x, slow);
    if (x.cv_took(0)) { x.cv_getLayout(); player.send({ layout: layout() }); notes(); if (!fresh) choosePreset(-1); fresh = false; }
    if (x.cv_took(1)) { canUndo(); }
    if (t - rates > 1000) { rates = t; const [a, b, c] = new Float32Array(x.memory.buffer, x.cv_rates(), 3); el('events').textContent = `${Math.round(a + b + c)} a second`; }
  },
});
let fresh = true, before = null, deaf = 0;                                    // before: what Reset took away
const bare = () => { const d = new DataView(x.memory.buffer, x.c_layout(), x.c_layoutSize()); for (let i = 0; i < 10; i++) if (i < 6 ? d.getInt8(16 * i) >= 0 : d.getInt8(16 * i)) return false; return true; };
function canUndo() { el('undo').hidden = !x.cv_canUndo() && !before; }
function heard(m) {
  if (m.clock === undefined) return;
  if (performance.now() < deaf) { m.n = 0; m.ended = null; }                 // (news from before the Reset)
  if (m.n) new Uint8Array(x.memory.buffer, x.c_events(), m.events.byteLength).set(new Uint8Array(m.events));
  if (m.ended) new Uint32Array(x.memory.buffer, x.c_ended(), m.ended.length).set(m.ended);
  x.cv_hear(m.n, m.ended ? m.ended.length : 0, m.clock, m.beat, m.level);
}

// ---- fingers. One on a source or magnet moves it, two turn and zoom the view, a tap (or a short hold) on the floor drops
// something, and a swipe over the floor still scrolls the page.
const DOWN = 0, DRAG = 1, UP = 2, GONE = 3, HOVER = 4, LEAVE = 5, DOUBLE = 6;
const at = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
const held = new Map(); let tap = null, number = 0;
canvas.addEventListener('touchstart', (e) => { if (e.touches.length > 1 || x.cv_grabs(...at(e.changedTouches[0]), 1)) e.preventDefault(); }, { passive: false });
canvas.addEventListener('touchmove', (e) => { if (e.cancelable && held.size && (held.size > 1 || !x.cv_pending())) e.preventDefault(); }, { passive: false });
canvas.addEventListener('pointerdown', (e) => {
  if (e.button > 0) return;
  canvas.setPointerCapture(e.pointerId); const p = at(e), finger = e.pointerType === 'mouse' ? 0 : 1, id = number = (number + 1) % 1000;
  held.set(e.pointerId, { id, finger, p }); x.cv_pointer(DOWN, id, ...p, finger);
  if (tap && held.size === 1 && e.timeStamp - tap.t < 350 && Math.hypot(p[0] - tap.p[0], p[1] - tap.p[1]) < 20) { x.cv_pointer(DOUBLE, id, ...p, finger); tap = null; } else tap = { t: e.timeStamp, p };
});
canvas.addEventListener('pointermove', (e) => {
  const h = held.get(e.pointerId), p = at(e);
  if (!h) { if (e.pointerType === 'mouse' && !show.showing) { x.cv_pointer(HOVER, 0, ...p, 0); canvas.style.cursor = x.cv_grabs(...p, 0) ? 'pointer' : 'crosshair'; } return; }
  if (h.finger && held.size === 1 && x.cv_pending()) { if (Math.hypot(p[0] - h.p[0], p[1] - h.p[1]) > 10) { x.cv_pointer(GONE, h.id, ...p, 1); held.delete(e.pointerId); } return; }
  x.cv_pointer(DRAG, h.id, ...p, h.finger);
});
const up = (what) => (e) => { const h = held.get(e.pointerId); if (!h) return; held.delete(e.pointerId); x.cv_pointer(what, h.id, ...at(e), h.finger); };
canvas.addEventListener('pointerup', up(UP)); canvas.addEventListener('pointercancel', up(GONE));
canvas.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && !held.size) x.cv_pointer(LEAVE, 0, 0, 0, 0); });
canvas.addEventListener('wheel', (e) => { if (!e.ctrlKey) return; e.preventDefault(); x.cv_wheel(...at(e), 0, Math.exp(-e.deltaY * 0.01), 1); }, { passive: false });   // a trackpad's pinch

// ---- the controls
const round = { from: (v) => Math.round(v * 100) / 100, to: (v) => v }, pc = (v) => `${Math.round(v * 100)} %`;
const slide = (id, k, o) => slider(el(id), el('o-' + id), { ...round, ...o }, (v) => { params()[k] = v; send(); choosePreset(-1); notes(); });
const life = (v) => 0.6 + v * 6.8, tank = () => params()[MODE] >= 0.5;
const s = {
  decay: slide('decay', DECAY, { words: (v) => `${life(v).toFixed(1)} s`, reset: 0.55 }),
  crit: slide('crit', CRIT, { words: (v) => `k ${v.toFixed(2)}`, reset: 0.25 }),
  field: slide('field', FIELD, { from: (v) => Math.round((v * 2 - 1) * 100) / 100, to: (v) => (v + 1) / 2, words: (v) => `${v > 0.004 ? '+' : v < -0.004 ? '\u2212' : ''}${Math.abs(v).toFixed(2)}`, reset: 0.35 }),
  time: slide('time', TIME, { words: (v) => tank() ? GRAIN[Math.round(v * 4)] : `${(0.4 + 2.4 * v).toFixed(1)} s`, reset: 0.5 }),
  sync: slide('sync', SYNC, { words: (v) => v < 0.005 ? 'free' : v > 0.995 ? 'on the beat' : pc(v), reset: 0 }),
  mix: slide('mix', MIX, { words: pc, reset: 0.6 }),
};
let dropping = 0; const mouse = matchMedia('(pointer: fine)').matches, tapIt = mouse ? 'Click' : 'Tap';
const drop = choice(el('drop'), [[0, 'Source'], [1, 'Trap magnet'], [2, 'Sling magnet']], 0, (v) => { x.cv_drop(v, -1); dropping = v; notes(); });
const element = choice(el('element'), SOURCES.map(([n], i) => [i, n]), 5, (v) => { x.cv_drop(0, v); drop.set(dropping = 0); notes(); });
const mode = choice(el('mode'), [[0, 'Chamber'], [1, 'Tank']], 0, (v) => { params()[MODE] = v; send(); choosePreset(-1); refresh(); });
const presets = choice(el('presets'), PRESETS, preset, (v) => {
  recall(v); before = null; fresh = true; x.cv_layout(1); send(); player.send({ layout: layout() }); choosePreset(v); refresh();
  if (v === 5 && !['drums', 'claps', 'own'].includes(player.source)) { source.set('drums'); pick('drums'); }                 // (this one follows drums)
});
function choosePreset(v) { preset = v; presets.set(v); }
function refresh() {
  const p = params(); s.decay.set(p[DECAY]); s.crit.set(p[CRIT]); s.field.set(p[FIELD]); s.time.set(p[TIME]); s.sync.set(p[SYNC]); s.mix.set(p[MIX]); mode.set(tank() ? 1 : 0); element.set(x.cv_kind()); notes();
}
function notes() {
  const p = params(), k = x.cv_kind();
  el('hint').textContent = !dropping && bare() ? `The chamber is empty. ${tapIt} the floor to drop a source.` : [`${tapIt} the floor to drop a source, or pick a magnet to make its echoes repeat. ${mouse ? 'The round buttons turn it and zoom.' : 'Two fingers zoom and turn it.'}`,
    `${tapIt} near a source to drop a trap. Trails it catches repeat evenly.`, `${tapIt} near a source to drop a sling. Trails it catches repeat, spreading out.`][dropping];
  el('n-decay').textContent = `half-life ${(life(p[DECAY]) * (1 - 0.5 ** 0.8)).toFixed(1)} s`;
  el('l-time').textContent = tank() ? 'Grain' : 'Time'; el('n-time').textContent = tank() ? `of a note at ${Math.round(BPM[player.source])} bpm` : 'the longest echo';
  el('n-drop').textContent = `then ${tapIt.toLowerCase()} the floor`;
  el('n-element').textContent = SOURCES[k][1] ? `half-life ${SOURCES[k][1]}` : 'fires with the sound\u2019s own hits';
}
const SONG = [['voice-cello', 'Together'], ['voice', 'Voice'], ['cello', 'Cello']];
const source = sources([['piano', 'Piano and drums', [['piano', 'Piano'], ['piece', 'Full piece'], ['drums', 'Drums'], ['claps', 'Claps']]], ['song', 'Voice and cello', SONG]], 'piano', player, pick);
function pick(v, going) { el('credit').hidden = !SONG.some(([n]) => n === v); player.source = v; player.send({ bpm: BPM[v] }); x.ch_bpm(BPM[v]); notes(); if (!going) player.choose(v); }
const onOff = choice(el('on'), [[true, 'Cloud Chamber on'], [false, 'Off']], true, (v) => { on = v; player.send({ on }); });
window.looks = choice(el('look'), [[0, 'Light'], [1, 'Dark'], [2, 'Detector']], 1, (v) => { detector = v === 2; document.documentElement.dataset.theme = v ? 'dark' : 'light'; seen(); });
look((dark) => { theme = dark ? 1 : 0; if (!dark) detector = false; seen(); });
// ---- Reset: the chamber is emptied, and what's still ringing stops. The music and the knobs stay as they are, and Undo brings it all back.
el('undo').onclick = () => {
  if (x.cv_canUndo() || !before) return x.cv_undo();
  const b = before; before = null; new Uint8Array(x.memory.buffer, x.c_layout(), b.layout.length).set(b.layout); fresh = true; x.cv_layout(1); player.send({ layout: layout() }); choosePreset(b.preset); canUndo(); notes();
};
el('reset').onclick = () => {
  x.cv_getLayout(); const was = layout(), kind = x.cv_kind(), full = !bare();
  empty(); if (full) before = { layout: was, preset };
  x.cv_start(1, seed); seen(); x.cv_size(canvas.clientWidth, canvas.clientHeight); backAt = -1; last = 0;          // (a new picture: no trails left in the air)
  x.cv_drop(0, kind); drop.set(dropping = 0); choosePreset(-1); canUndo(); deaf = performance.now() + 200;
  player.send({ clear: 1 + (Math.random() * 2 ** 30 | 0), layout: layout() }); notes();
};
playButton(el('play'), el('note'), player);
refresh();

// ---- "Show me": the demo playing itself. Each part starts with a bar of the music (4.27 s).
const BAR = 51200 * 4 / 48000;
const place = (o, layoutToo) => { Object.assign(params(), o); if (layoutToo) { fresh = true; x.cv_layout(1); player.send({ layout: layout() }); } send(); refresh(); };
const empty = () => {                                                  // no sources and no magnets: ten places, sixteen bytes each, the kind first
  const d = new DataView(x.memory.buffer, x.c_layout(), x.c_layoutSize());
  for (let i = 0; i < 10; i++) { d.setInt8(16 * i, i < 6 ? -1 : 0); d.setFloat32(16 * i + 4, 0, true); d.setFloat32(16 * i + 8, 0, true); d.setFloat32(16 * i + 12, 1, true); }
};
const spot = (u, v) => () => [canvas.clientWidth * u, canvas.clientHeight * v];
const take = (what, kind) => { x.cv_drop(what, kind); drop.set(dropping = what); if (kind >= 0) element.set(kind); notes(); };
const turn = (k, slide, a, b, when = 0.6, long = 2.6) => ({ at: when, take: long, set: (u) => { params()[k] = a + (b - a) * u; slide.set(params()[k]); send(); notes(); } });
const parts = [
  { say: 'This is the dry piano, in an empty chamber.' },
  { say: 'Drop in a source. Every trail it throws is an echo.', act() { take(0, 2); }, drag: { at: 0.3, take: 0.15, from: spot(0.44, 0.52), to: spot(0.44, 0.52) } },
  { say: 'Drop in another. Each element decays its own way.', act() { take(0, 4); }, drag: { at: 0.3, take: 0.15, from: spot(0.64, 0.6), to: spot(0.64, 0.6) } },
  { say: 'A trap is a magnet. It catches a trail, and it repeats evenly.', act() { take(1, -1); }, drag: { at: 0.3, take: 1, from: spot(0.32, 0.64), to: spot(0.4, 0.64) } },
  { say: 'Turn up Criticality, and echoes set off more echoes.', turn: turn(CRIT, s.crit, 0.05, 0.85) },
  { say: 'Turn up Sync, and they land on the beat.', turn: turn(SYNC, s.sync, 0, 1, 0.3, 1.4) },
  { say: 'Switch to Tank, and the trails open a reverb.', act() { recall(8); fresh = true; x.cv_layout(1); player.send({ layout: layout() }); send(); choosePreset(8); refresh(); } },
  { say: 'The lows are on its floor, and the highs at the top.' },
  { say: 'Your turn. Drop something in.', act() { take(0, 5); } },
].map((p, i) => ({ ...p, at: i * BAR }));
const show = showMe({
  button: el('show'), player, canvas, parts: () => ({ parts, seconds: parts.length * BAR }),
  pointer(what, a, b) { x.cv_pointer({ down: DOWN, drag: DRAG, up: UP }[what], 1001, a, b, 0); if (what === 'up') x.cv_pointer(LEAVE, 0, 0, 0, 0); },
  start() {
    on = true; onOff.set(true); player.send({ on }); x.c_preset(0); empty(); before = null; choosePreset(-1); source.set('piano'); el('credit').hidden = true; player.source = 'piano'; player.send({ bpm: BPM.piano }); x.ch_bpm(BPM.piano);
    place({ [DECAY]: 0.45, [CRIT]: 0.05, [FIELD]: 0.1, [TIME]: 0.45, [MIX]: 0.6, [MODE]: 0, [SYNC]: 0 }, true);
  },
});
window.demo = { show, x, player };
