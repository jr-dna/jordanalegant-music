// The weather plays the piano: joins WeatherGen's engine (engine.js), River (upright.wasm) and Marionette's strings (Csound).
{
const $ = (id) => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const LOOK = {   // ink = the sky; piano = age, felt, tone, resonance; strings = Marionette's instrument and level
  snow:         { ink: '30,42,68',  c: '232,240,250', fall: 'snow', piano: [0.05, 0.5, -0.1, 0.5],  ins: 6 },
  fog:          { ink: '58,65,68',  c: '205,214,216', fall: 'mote', piano: [0.2, 0.6, -0.3, 0.55], ins: 6 },
  night:        { ink: '12,12,30',  c: '190,176,240', fall: 'star', piano: [0.05, 0.35, -0.2, 0.5], ins: 6 },
  sunny:        { ink: '84,58,36',  c: '250,212,130', fall: 'mote', piano: [0, 0, 0.05, 0.35],      ins: 4 },
  partlycloudy: { ink: '36,54,84',  c: '170,204,246', fall: 'mote', piano: [0, 0.15, 0, 0.4],       ins: 4 },
  cloudy:       { ink: '42,46,58',  c: '178,190,214', fall: 'mote', piano: [0.1, 0.35, -0.1, 0.45], ins: 6 },
  rain:         { ink: '18,38,50',  c: '140,208,224', fall: 'rain', piano: [0.1, 0.25, -0.05, 0.45], ins: 1 },
  lightstorm:   { ink: '34,26,46',  c: '226,164,130', fall: 'rain', piano: [0.3, 0.1, -0.1, 0.5],   ins: 1 },
  heavystorm:   { ink: '28,20,34',  c: '226,164,130', fall: 'rain', piano: [0.45, 0, -0.1, 0.55],   ins: 1 },
};
const FLATS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
const SHARPS = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
let PC = FLATS; // follows the key signature of the scale being played
const TO_MAJOR = { Lydian: 7, Dorian: 10, major: 0, Phrygian: 8, minor: 3 };
const MODE_NAME = { snow: 'Lydian', fog: 'Dorian', sunny: 'major', partlycloudy: 'major', lightstorm: 'Phrygian', heavystorm: 'Phrygian' };
let mode = 'snow', step = 0, auto = true, started = false, paused = false, places = [], timers = [];
let voice = null, bus = null, pianoOn = null, stringOn = null;
const strings = Array.from({ length: 12 }, () => ({ midi: 60, e: 0, ph: Math.random() * 6 }));
const keyDown = new Float64Array(128);          // until when (page time, s) each key is held down
const falling = [];
const now = () => performance.now() / 1000;

// ---------------------------------------------------------------- weather
function modeOf(sym) {
  const night = /_night$/.test(sym), s = sym.replace(/_.*/, '');
  if (s.includes('thunder')) return s.startsWith('heavy') ? 'heavystorm' : 'lightstorm';
  if (s.includes('snow') || s.includes('sleet')) return 'snow';
  if (s.includes('rain')) return 'rain';
  if (s === 'fog' || s === 'cloudy') return s;
  if (night) return 'night';
  return s === 'partlycloudy' ? 'partlycloudy' : 'sunny';
}
const words = (sym) => { const s = sym.replace(/_.*/, ''), light = s.startsWith('light'), heavy = s.startsWith('heavy');
  const what = s.includes('thunder') ? 'thunderstorm' : s.includes('sleet') ? 'sleet' : s.includes('snow') ? 'snow' : s.includes('rain') ? 'rain' : { fog: 'fog', cloudy: 'cloudy', partlycloudy: 'partly cloudy', fair: 'fair', clearsky: 'clear sky' }[s] || s;
  const t = (light ? 'light ' : heavy ? 'heavy ' : '') + what; return t[0].toUpperCase() + t.slice(1); };
let canAsk = true, asked = 0;
async function live(p) {   // the weather now, where the page is allowed to ask for it; otherwise the saved reading
  if (!canAsk || p.live > Date.now() - 3e5) return p;
  try {
    const r = await fetch(`https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=${p.lat}&lon=${p.lon}`, { signal: AbortSignal.timeout(6000) });
    if (!r.ok) throw 0;
    const ts = (await r.json()).properties.timeseries, e = ts.reduce((a, b) => Math.abs(Date.parse(b.time) - Date.now()) < Math.abs(Date.parse(a.time) - Date.now()) ? b : a), v = e.data.instant.details;
    Object.assign(p, { live: Date.now(), time: e.time, symbol: e.data.next_1_hours.summary.symbol_code, c: v.air_temperature, hum: v.relative_humidity, wind: v.wind_speed, dir: v.wind_from_direction, hpa: v.air_pressure_at_sea_level });
  } catch (e) { canAsk = false; }
  return p;
}
async function setPlace(p) {
  const mine = ++asked; use(p); await live(p); if (mine === asked && p.live) use(p);
}
function use(p) {
  mode = modeOf(p.symbol); 
  const w = { temperature: p.c * 9 / 5 + 32, humidity: p.hum, windspeed: p.wind * 2.23694, pressure: p.hpa * 0.02953, direction: p.dir, conditionCode: 0, conditionText: '' };
  S.weather = w; S.mode = mode; place = p;
  const when = p.live ? 'now' : 'saved ' + new Date(p.time).toLocaleString([], { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  $('sky').textContent = `${words(p.symbol)}, ${Math.round(w.temperature)}°F, ${when}`;
  falling.forEach((f) => { f.dead = true; });
  if (voice) voice.setWeather(w, mode);
  tune(Math.round(p.dir / 360 * 7)); pianoLook(); effects(); if (started && !paused) hear(step);
}
let place = null;
function tune(tr) {   // twelve strings, up the weather's own scale
  const pcs = new Set(SCALES[mode].map((m) => (m + tr) % 12)), root = (mode === 'snow' || mode === 'fog' ? 50 : 48) + tr;
  let m = root, i = 0; while (i < 12) { if (pcs.has(m % 12)) { strings[i].midi = m; strings[i].e *= 0.3; i++; } m++; }
  PC = [7, 2, 9, 4, 11].includes((root + TO_MAJOR[MODE_NAME[mode] || 'minor']) % 12) ? SHARPS : FLATS;
  strings.name = PC[root % 12] + ' ' + (MODE_NAME[mode] || 'minor');
}

// ---------------------------------------------------------------- files, fetched while the page waits for its click
const KEYS = Array.from({ length: 23 }, (_, i) => 41 + 2 * i);
const FILES = [...KEYS.flatMap((k) => [[0, k, 0, `s/s_${k}_0.mp3`], [0, k, 1, `s/s_${k}_1.mp3`], [1, k, 0, `s/r_${k}.mp3`]]), [2, 0, 0, 's/p_on0.mp3'], [3, 0, 0, 's/p_off0.mp3']];
let got = 0;
// on the website the piano, its samples and Prism are sealed to the site, and lock.js opens them; here they are plain files
const get = async (u) => { const r = await fetch(u); if (!r.ok) throw new Error(u); const b = await r.arrayBuffer(); return window.unlock ? window.unlock(b) : b; };
const wasm = get('upright.wasm'), prismWasm = get('prism.wasm'); wasm.catch(() => {}); prismWasm.catch(() => {});
const sounds = []; let next = 0;
const sampleLoad = Promise.all(Array.from({ length: 6 }, async () => { while (next < FILES.length) { const i = next++; sounds[i] = await get(FILES[i][3]); got++; } }));
sampleLoad.catch(() => {});

// ---------------------------------------------------------------- River
let river = null, riverGain = null, riverRoom = null;
async function startRiver() {
  const c = bus.c; await c.audioWorklet.addModule('river-worklet.js');
  const node = new AudioWorkletNode(c, 'upright', { numberOfInputs: 0, outputChannelCount: [2] });
  riverGain = c.createGain(); riverGain.gain.value = 0; riverRoom = c.createGain(); riverRoom.gain.value = 0.008;
  node.connect(riverGain); riverGain.connect(bus.lim); riverGain.connect(riverRoom); riverRoom.connect(bus.revSend); keyPiano();
  let ok, ready; const okP = new Promise((r) => { ok = r; }), readyP = new Promise((r) => { ready = r; });
  node.port.onmessage = (e) => { if (e.data.t === 'wasm-ok') ok(); else if (e.data.t === 'ready') ready(); };
  node.port.postMessage({ t: 'wasm', bytes: await wasm }); await okP; await sampleLoad;
  let i = 0;
  await Promise.all([0, 1, 2].map(async () => { while (i < FILES.length) {
    const j = i++, [kind, key, layer] = FILES[j], ab = await c.decodeAudioData(sounds[j]); sounds[j] = null;
    // cut the MP3 encoder's lead-in, to just before the hammer (as in River's own demo page)
    const A = ab.getChannelData(0), B = ab.getChannelData(ab.numberOfChannels - 1);
    let pk = 0; for (let n = 0; n < A.length; n += 4) pk = Math.max(pk, Math.abs(A[n]), Math.abs(B[n]));
    let s = 0; while (s < A.length && Math.abs(A[s]) < pk * 0.02 && Math.abs(B[s]) < pk * 0.02) s++;
    s = Math.max(0, s - Math.round(c.sampleRate * (kind === 1 ? 0.0005 : 0.0015)));
    const L = A.slice(s), R = B.slice(s);
    node.port.postMessage({ t: 'add', kind, key, layer, rr: 0, L, R }, [L.buffer, R.buffer]);
  } }));
  node.port.postMessage({ t: 'finish' }); await readyP; river = node; pianoLook(); pedal(1);
}
const ev = (type, key, value) => river && river.port.postMessage({ t: 'ev', type, key, value: value || 0, at: 0 });
const pedal = (v) => ev(2, 0, v);
function pianoLook() { if (!river) return; const [age, felt, tone, res] = LOOK[mode].piano;
  river.port.postMessage({ t: 'set', v: [age, felt, tone, res, 0.35, 0.5, 1, 0, 440, 1, 0, 0, 0, 1] }); }

// ---------------------------------------------------------------- Prism: the melody clears its own pitch in the pad, 4 dB
const prism = { node: null, db: 0, hz: 440, level: 0, on: true };
async function startPrism() {
  const c = bus.c; await c.audioWorklet.addModule('prism-worklet.js');
  const node = new AudioWorkletNode(c, 'prism-pad', { numberOfInputs: 2, outputChannelCount: [2] });
  const ready = new Promise((r) => { node.port.onmessage = ({ data: d }) => { if (d.ready) r(); else Object.assign(prism, d); }; });
  node.port.postMessage({ wasm: await prismWasm }); await ready;
  // the pad leaves WeatherGen's own shadow (3 dB) for Prism's, so the two never add up; the textures and the bass stay where they were
  voice.pg.disconnect(); voice.pg.connect(node, 0, 0); node.connect(bus.shadow.output); voice.bg.connect(node, 0, 1); prism.node = node; if (!prism.on) node.port.postMessage({ on: false }); keyPiano();
}
let keyed = false, elsewhere = '';
function keyPiano() { if (prism.node && riverGain && !keyed) { keyed = true; riverGain.connect(prism.node, 0, 1); } }
// the felted piano plays about 10 dB quieter, so its threshold sits lower and both reach the full 4 dB
// Prism listens at the note and cuts there too, or at that note's octave inside the pad when the pad is not playing so low (or so high)
const padSpan = () => { const m = voice && voice.ng ? voice.ng.pad.notes.filter((n) => n != null) : []; return m.length ? [Math.min(...m), Math.max(...m)] : null; };
function duckTo(midi) { const p = padSpan(); if (p) { while (midi < p[0] - 5) midi += 12; while (midi > p[1] + 6) midi -= 12; } return midi; }
const hz = (m) => 440 * 2 ** ((m - 69) / 12);
const duckAt = (midi) => prism.node && prism.node.port.postMessage({ hz: hz(midi), to: hz(duckTo(midi)), thr: LOOK[mode].ins === 6 ? -44 : -40 });

// ---------------------------------------------------------------- Marionette
let csound = null, stringPre = null, stringGain = null;
async function startStrings() {
  const c = bus.c, add = c.audioWorklet.addModule.bind(c.audioWorklet);
  // csound.js carries its worklet as a data: address; the same code is served as a file, which stricter pages allow
  c.audioWorklet.addModule = (u, o) => add(String(u).startsWith('data:') ? 'csound-worklet.js' : u, o);
  const [{ Csound }, orc] = await Promise.all([import('./csound.js'), fetch('marionette.orc.txt').then((r) => r.text())]);
  const cs = await Csound({ audioContext: c, autoConnect: false, useWorker: false });
  for (const o of ['-odac', '-d', '-m0', '-b512', '-B1024']) await cs.setOption(o);
  if (await cs.compileOrc(orc)) throw new Error('orchestra');
  await cs.start();
  stringGain = c.createGain(); stringGain.gain.value = 0;
  const node = await cs.getNode(); node.disconnect();
  // Marionette's plucks start from a burst of noise, so two equal ones can land 15 dB apart: a leveller keeps every answer audible
  stringPre = c.createGain(); const even = c.createDynamicsCompressor(); even.threshold.value = -32; even.knee.value = 6; even.ratio.value = 5; even.attack.value = 0.01; even.release.value = 0.4;
  node.connect(stringPre); stringPre.connect(even); even.connect(stringGain); stringGain.connect(bus.lim);
  await cs.inputMessage('i 99 0 -1'); csound = cs; effects();
}
function effects() { if (!csound || !place) return;
  const cold = clamp((50 - S.weather.temperature) / 60, 0, 1);
  csound.setControlChannel('revtime', LOOK[mode].ins === 6 ? 0.92 : 0.87); csound.setControlChannel('shimmer', 0.12 + 0.2 * cold); }
function answer(midi, vel) {   // the strings that share the note ring with it; a fifth away rings a little
  const near = strings.map((s, i) => { const d = Math.abs(s.midi - midi), pc = d % 12; return { s, i, k: d === 0 ? 1 : pc === 0 ? 0.7 : pc === 7 || pc === 5 ? 0.32 : 0 }; })
    .filter((x) => x.k).sort((a, b) => b.k - a.k).slice(0, 4);
  const len = 13 - 5 * S.weather.humidity / 100;   // damp air, shorter ring
  near.forEach(({ s, i, k }, n) => {
    const v = clamp((0.45 + 0.6 * vel) * k, 0.05, 1), late = 0.06 + n * 0.11;
    csound.inputMessage(`i ${LOOK[mode].ins} ${late.toFixed(2)} ${len.toFixed(1)} ${(440 * 2 ** ((s.midi - 69) / 12)).toFixed(2)} ${v.toFixed(3)} ${((i + 0.5) / 12).toFixed(2)}`);
    setTimeout(() => { s.e = Math.min(1.2, s.e + k * (0.5 + vel * 0.7)); }, late * 1000);
  });
}

// ---------------------------------------------------------------- what the weather plays
const pianoKey = (kind, m) => (kind === 'bass' ? m : m - 12);
onFall = (midi, vel, at, tag) => {
  const f = { key: pianoKey('bell', midi), vel, t0: now(), t1: now() + at - bus.c.currentTime, y: 0.12 + Math.random() * 0.34, sway: Math.random() * 6, big: 0.7 + vel * 0.8, tag };
  falling.push(f); f.born = true; return f;
};
let notes = 0;
onNote = (kind, midi, vel, dur) => {
  if (paused) return;
  const k = pianoKey(kind, midi); notes++;
  if (step > 0 && river) { if (kind !== 'bass') duckAt(k); } else if (kind === 'bell') duckAt(midi);   // whichever instrument has the melody
  if (step > 0 && river) {
    ev(0, k, clamp(kind === 'bell' ? 0.2 + vel * 0.62 : vel, 0.1, 0.9));
    const hold = clamp(dur, 0.35, 1.6); keyDown[k] = now() + hold; strike(show(k), clamp(vel, 0.1, 1)); setTimeout(() => ev(1, k, 0), hold * 1000);
  }
  if (step > 1 && csound && kind !== 'bass') answer(k, vel);
};
onChord = () => { if (river) { pedal(0); setTimeout(() => pedal(1), 180); } };

// ---------------------------------------------------------------- start, layers, pause
const SAY = ['This is the weather alone. Every sound comes from the sky.', 'River joins in. Each note clears its own place in the pad: watch the light part above the key.', () => `Marionette answers. Twelve strings, tuned to the weather’s ${strings.name}.`];
const say = (t) => { $('say').textContent = typeof t === 'function' ? t() : t; };
function hear(s) {
  step = s; const t = bus ? bus.c.currentTime : 0, to = (g, v, sec) => { if (!g) return; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(v, t, sec); };
  document.querySelectorAll('.hear button').forEach((b, i) => { b.classList.toggle('on', i <= s); b.classList.toggle('last', i === s); b.setAttribute('aria-pressed', String(i === s)); });
  if (!bus) return;
  const soft = LOOK[mode].ins === 6;           // measured: felted piano and the ghost strings are far quieter than the rest
  to(riverGain, s > 0 ? (soft ? 11 : 8) : 0, 0.5); to(stringPre, { 6: 25, 4: 40, 1: 10 }[LOOK[mode].ins], 0.3); to(stringGain, s > 1 ? 0.3 : 0, 0.7);
  to(bus.out, OUT_LIFT * [1, 0.5, 0.42][s], 0.8);
  to(voice.bg, s > 0 ? 0.24 : 0.65, 0.6);      // WeatherGen's bell steps back behind the piano
    caption(s);
}
function caption(s) {
  const wait = (s > 0 && !river && pianoOn !== 'failed') ? `the piano, ${Math.round(got / FILES.length * 100)}%` : (s > 1 && !csound && stringOn !== 'failed') ? 'the strings' : '';
  if (s > 0 && pianoOn === 'failed') say(elsewhere || 'The piano could not load here. Try another browser, or reload.');
  else if (s > 1 && stringOn === 'failed') say('The strings could not load here. Try another browser, or reload.');
  else { const t = wait ? `Loading ${wait}` : SAY[s]; if ($('say').textContent !== (typeof t === 'function' ? t() : t)) say(t); }
}
async function begin() {
  if (started) return; started = true; $('go').hidden = true; wake(); $('pause').disabled = false; $('pause').focus({ preventScroll: true });
  bus = ensureBus(); window.audioBus = bus; S.playing = true;
  voice = new Voice(bus, 0); voices.push(voice); voice.weather = S.weather; voice.mode = mode; voice.start(); hear(step);
  startPrism().catch((e) => console.error('Prism', e));
  startRiver().then(() => { pianoOn = 'on'; }, (e) => { pianoOn = 'failed'; elsewhere = /only\.$/.test(e.message) && e.message; console.error('River', e); }).then(() => { hear(step); later(); });
  startStrings().then(() => { stringOn = 'on'; }, (e) => { stringOn = 'failed'; console.error('Marionette', e); }).then(() => { hear(step); later(); });
}
const loading = setInterval(() => { if (pianoOn && stringOn) clearInterval(loading); if (started && !paused) caption(step); }, 300);
function later() {   // left alone, the page brings the piano in and then the strings
  if (!auto) return;
  timers.forEach(clearTimeout); timers = [];
  const since = bus.c.currentTime;
  if (step === 0 && pianoOn === 'on') timers.push(setTimeout(() => { hear(1); later(); }, Math.max(500, (14 - since) * 1000)));
  else if (step === 1 && stringOn === 'on') timers.push(setTimeout(() => hear(2), 18000));
}
document.querySelector('.hear').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; auto = false; timers.forEach(clearTimeout); hear(+b.dataset.s); begin(); });
$('go').onclick = begin;
$('pause').onclick = async () => {
  paused = !paused; wake(); $('pause').textContent = paused ? 'Play' : 'Pause';
  if (paused) { timers.forEach(clearTimeout); falling.length = 0; voice.stop(); ev(4, 0, 0); S.playing = false; bus.guard.disconnect(bus.c.destination); await bus.c.suspend(); }
  else { bus.guard.connect(bus.c.destination); await bus.c.resume(); S.playing = true; voice.start(); setTimeout(() => { hear(step); later(); pedal(1); }, 200); }
};
$('place').onchange = () => { setPlace(places[+$('place').value]); };

// ---------------------------------------------------------------- the picture
// scene.js draws the land, the water and the piano. Here: what it is told, and what moves in front of it.
const cv = $('all'), g = cv.getContext('2d'), black = (k) => [1, 3, 6, 8, 10].includes(k % 12);
let LO = 36, HI = 96, W = 0, H = 0, N = 36, ww = 0, kx = {}, G = null, bits = [], dust = [];
const down = new Float32Array(64), heat = new Float32Array(64), drops = Array.from({ length: 6 }, () => ({ x: 0, y: 0, t: -99, a: 0 })); let nextDrop = 0;
const LAND = { 'Anchorage': [1, 0.85], 'The North': [0.12, 0], 'Sapporo': [0.55, 0.7], 'Bergen, N': [0.8, 0.75], 'Boston, M': [0.1, 0.6], 'Buffalo, ': [0.12, 0.7], 'Lisbon, P': [0.25, 0], 'Denver, C': [1, 0.6], 'Honolulu,': [0.75, 0], 'Sydney, A': [0.18, 0], 'Jakarta, ': [0.3, 0], 'Reykjavík': [0.7, 0] };   // how high the hills are, how thick the firs
const GLOW = { snow: [[0.2, 1, 0.66], [0.2, 0.4, 1]], night: [[0.3, 0.95, 0.62], [0.42, 0.34, 1]], fog: [[0.62, 0.86, 0.78], [0.5, 0.55, 0.8]], sunny: [[1, 0.72, 0.3], [1, 0.38, 0.42]], partlycloudy: [[0.4, 0.75, 1], [1, 0.55, 0.6]], cloudy: [[0.45, 0.65, 1], [0.55, 0.4, 0.85]], rain: [[0.18, 0.78, 0.85], [0.25, 0.35, 0.95]], lightstorm: [[1, 0.5, 0.28], [0.6, 0.22, 0.8]], heavystorm: [[1, 0.42, 0.22], [0.5, 0.18, 0.75]] };
const COVER = { snow: 0.62, fog: 0.8, night: 0.12, sunny: 0.12, partlycloudy: 0.45, cloudy: 0.9, rain: 0.85, lightstorm: 0.92, heavystorm: 1 };
const show = (k) => { while (k < LO) k += 12; while (k > HI) k -= 12; return k; };
const xOf = (m) => { const a = Math.floor(m), f = m - a; return kx[a] === undefined ? (m < LO ? kx[LO] + (m - LO) * ww * 7 / 12 : kx[HI] + (m - HI) * ww * 7 / 12) : kx[a] + ((kx[a + 1] ?? kx[a] + ww) - kx[a]) * f; };
function size() {
  const d = Math.min(2, devicePixelRatio || 1), v = $('view'); W = v.clientWidth; H = v.clientHeight; if (!W || !H) return;
  LO = W < 620 ? 48 : 36; HI = W < 620 ? 84 : 96;
  cv.width = W * d; cv.height = H * d; g.setTransform(d, 0, 0, d, 0, 0);
  const foot = $('foot').offsetHeight, bed = clamp(H * 0.2, 84, 210), ledge = H - foot - bed, shore = ledge - clamp(H * 0.062, 30, 60), hor = shore - clamp(H * 0.13, 46, 130);
  N = 0; for (let k = LO; k <= HI; k++) if (!black(k)) N++; ww = W / N; let x = 0; kx = {};
  for (let k = LO; k <= HI; k++) { if (black(k)) kx[k] = x * ww; else { kx[k] = (x + 0.5) * ww; x++; } }
  G = { hor, shore, ledge, bed, foot, N: [N, 0] }; if (scene.ok) scene.size(W, H, devicePixelRatio || 1, G);
  bits = Array.from({ length: clamp(Math.round(W * hor / 3600), 60, 320) }, () => ({ x: Math.random() * W, y: Math.random() * shore, z: Math.random() ** 2, p: Math.random() * 6 }));
}
// where the sun and the moon stand over that place at the hour of the reading
function heavens(p) {
  const R = Math.PI / 180, d = (p.live ? Date.now() : Date.parse(p.time)) / 864e5 - 10957.5, ga = (357.529 + 0.98560028 * d) * R, L = (280.459 + 0.98564736 * d) + 1.915 * Math.sin(ga) + 0.02 * Math.sin(2 * ga);
  const Lm = 218.316 + 13.176396 * d + 6.289 * Math.sin((134.963 + 13.064993 * d) * R), Bm = 5.128 * Math.sin((93.272 + 13.22935 * d) * R), e = 23.439 * R, gst = (18.697374558 + 24.06570982441908 * d) * 15;
  const at = (l, b) => { const la = l * R, be = b * R, dec = Math.asin(Math.sin(be) * Math.cos(e) + Math.cos(be) * Math.sin(e) * Math.sin(la)), ra = Math.atan2(Math.sin(la) * Math.cos(e) - Math.tan(be) * Math.sin(e), Math.cos(la)), ha = (gst + p.lon) * R - ra, alt = Math.asin(Math.sin(p.lat * R) * Math.sin(dec) + Math.cos(p.lat * R) * Math.cos(dec) * Math.cos(ha));
    return { alt, x: 0.5 + 0.34 * Math.sin(ha) * (p.lat < 0 ? -1 : 1), y: alt < 0 ? alt * 2 : 0.05 + 0.72 * Math.min(1, alt / 1.15) }; };
  const s = at(L, 0), m = at(Lm, Bm); return { alt: s.alt, sun: [s.x, s.y], moon: [m.x, m.y], phase: (((Lm - L) / 360) % 1 + 1) % 1 };
}
let up = null, upFor = 0, flash = 0, nextFlash = 9; const ease = {};
const pads = Array.from({ length: 8 }, () => [0.5, 0, 0.1, 0]); let dipX = 0.5, dipA = 0;
const windX = () => { const d = (S.weather.direction || 0) * Math.PI / 180; return -Math.sin(d) * Math.min(1, S.weather.windspeed / 30); };
const col = (s) => s.split(',').map((v) => v / 255);
function toward(key, v, k) { const o = ease[key]; if (o === undefined) return ease[key] = Array.isArray(v) ? v.slice() : v; if (Array.isArray(v)) { v.forEach((n, i) => { o[i] += (n - o[i]) * k; }); return o; } return ease[key] += (v - o) * k; }
function land(t, dt) {
  if (!up || upFor !== place || place.live) { up = heavens(place); upFor = place; }
  const L = LOOK[mode], k = Math.min(1, dt * 0.9), [relief, trees] = LAND[place.name.slice(0, 9)] || [0.5, 0.5], stormy = mode === 'heavystorm' || mode === 'lightstorm';
  if (stormy && !still && t > nextFlash) { flash = 0.5 + Math.random() * 0.5; nextFlash = t + 9 + Math.random() * 16; } flash *= Math.exp(-dt * 3.2);
  // the pad: the notes WeatherGen is holding now (before the first click, the chord it will open with)
  const ps = voice && voice.ng && voice.ng.pad.voices, chord = CHORDS[mode][0].notes;
  pads.forEach((p, i) => { const v = ps && ps[i], m = ps ? v && v.midi : chord[i], a = m == null ? 0 : ps ? v.g.gain.value / PADBANK_LEVEL : 0.7;
    if (m != null) { const x = xOf(m) / W; p[0] = p[1] < 0.02 ? x : p[0] + (x - p[0]) * Math.min(1, dt * 1.4); } p[1] += (Math.min(1.2, a) * 0.42 - p[1]) * Math.min(1, dt * 2); p[2] = ww * 4.2 / W; });
  const dx = xOf(69 + 12 * Math.log2(prism.hz / 440)) / W; dipX = dipA < 0.05 ? dx : dipX + (dx - dipX) * Math.min(1, dt * 12); dipA += (Math.max(0, -prism.db) / 4 - dipA) * Math.min(1, dt * 14);
  const snowy = mode === 'snow' || S.weather.temperature < 30;
  return { t: still ? 40 : t, alt: toward('alt', up.alt, k), sun: up.sun, moon: up.moon, phase: up.phase, cover: toward('cover', COVER[mode], k), fog: toward('fog', mode === 'fog' ? 1 : mode === 'snow' ? 0.32 : L.fall === 'rain' ? 0.38 : 0.05, k), wet: L.fall === 'rain' ? 1 : 0,
    snow: toward('snow', snowy ? 1 : 0, k), cold: toward('cold', snowy ? 1 : 0, k), wind: clamp(S.weather.windspeed / 30, 0.05, 1), flash: flash, warm: toward('warm', clamp((S.weather.temperature - 45) / 25, 0, 1), k), relief: toward('relief', relief, k), trees, seed: (place.name.length * 1.37) % 5, pulse: 0,
    tint: toward('tint', col(L.c), k), glowA: toward('gA', GLOW[mode][0], k), glowB: toward('gB', GLOW[mode][1], k), pads: pads.flat(), dip: [dipX, ww * 2.6 / W, dipA * 2.1, ww * 1.6 / W],
    cap, lit: 0.25 + 0.75 * showP, drops: drops.flatMap((q) => { const a = t - q.t; return [q.x / W, q.y, a, a < 2.4 ? q.a * (1 - a / 2.4) : 0]; }) };
}
let cap = 0.35;   // snow lying along the top of the piano; it builds while it snows and melts when it doesn't
// soft flakes, drawn once
const flake = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), q = x.createRadialGradient(32, 32, 0, 32, 32, 31); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(0.35, 'rgba(240,247,255,.75)'); q.addColorStop(1, 'rgba(225,238,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 64, 64); return c; })();
function crystal(x, y, r, a, spin, c) {
  g.save(); g.translate(x, y); g.rotate(spin); g.strokeStyle = `rgba(${c},${a})`; g.lineWidth = Math.max(1, r * 0.09); g.lineCap = 'round'; g.beginPath();
  for (let i = 0; i < 6; i++) { g.rotate(Math.PI / 3); g.moveTo(0, r * 0.12); g.lineTo(0, r); for (const [u, l] of [[0.38, 0.2], [0.6, 0.3], [0.8, 0.17]]) { g.moveTo(-r * l * 0.86, r * (u + l * 0.6)); g.lineTo(0, r * u); g.lineTo(r * l * 0.86, r * (u + l * 0.6)); } }
  g.stroke(); g.restore();
}
function glow(x, y, r, a, c) { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(${c},${a})`); q.addColorStop(0.4, `rgba(${c},${a * 0.32})`); q.addColorStop(1, `rgba(${c},0)`); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
let showP = 0, showS = 0, last = now();
function sky(t, dt) {
  const L = LOOK[mode], wx = windX(), end = G.shore;
  if (still) return;
  if (L.fall === 'snow') bits.forEach((b) => { const v = 14 + 74 * b.z; b.y += dt * v; b.x += dt * (wx * 90 * (0.3 + b.z) + Math.sin(t * 0.7 + b.p) * (6 + 12 * b.z)); if (b.y > end) { b.y = -12; b.x = Math.random() * W; } b.x = (b.x + W) % W; const r = 1.3 + b.z * 8; g.globalAlpha = (0.75 - b.z * 0.42) * clamp((end - b.y) / 40, 0, 1); g.drawImage(flake, b.x - r, b.y - r, r * 2, r * 2); });
  else if (L.fall === 'rain') { for (const near of [0, 1]) { g.strokeStyle = `rgba(${L.c},${near ? 0.3 : 0.15})`; g.lineWidth = near ? 1.4 : 0.8; g.beginPath(); bits.forEach((b, i) => { if ((i % 3 === 0) !== !!near) return; b.y += dt * (near ? 1100 : 700); b.x += dt * wx * 260; if (b.y > end) { b.y = -30; b.x = Math.random() * W; } b.x = (b.x + W) % W; const l = near ? 26 : 13; g.moveTo(b.x, b.y); g.lineTo(b.x - wx * l * 0.24, b.y - l); }); g.stroke(); } }
  else if (L.fall === 'mote' && mode !== 'fog') bits.forEach((b, i) => { if (i % 6) return; b.y -= dt * 5; b.x += dt * (4 + wx * 16); if (b.y < 0) b.y = end; b.x = (b.x + W) % W; const r = 1.5 + b.z * 4; g.globalAlpha = 0.22 + 0.2 * Math.sin(t * 0.6 + b.p); g.drawImage(flake, b.x - r, b.y - r, r * 2, r * 2); });
  g.globalAlpha = 1;
}
const landY = (k) => G.ledge + G.bed * (black(k) ? 0.5 : 0.8);
function strike(k, vel) {   // the note lands: the key glows, sparks lift off it, a ring crosses the water behind it
  const i = k - LO; heat[i] = Math.min(1, 0.45 + vel * 0.7); drops[nextDrop] = { x: kx[k], y: G.hor + (G.shore - G.hor) * (0.35 + Math.random() * 0.4), t: now(), a: 0.4 + vel * 0.7 }; nextDrop = (nextDrop + 1) % 6;
  if (still) return; const n = 9 + Math.round(vel * 12);
  for (let j = 0; j < n; j++) dust.push({ x: kx[k] + (Math.random() - 0.5) * ww * 0.7, y: landY(k), vx: (Math.random() - 0.5) * 90, vy: -30 - Math.random() * 130 * (0.5 + vel), a: 1, r: 1 + Math.random() * 2.6 });
}
function notesFalling(t) {
  const L = LOOK[mode], c = L.c, wx = windX();
  for (let i = falling.length - 1; i >= 0; i--) {
    const f = falling[i], k = show(f.key), x1 = kx[k], yEnd = landY(k), y0 = f.y * G.hor + 10, x0 = clamp(x1 - wx * W * 0.12, 20, W - 20);
    if (f.dead || t > f.t1 + 0.6) { falling.splice(i, 1); continue; }
    const u = clamp((t - f.t0) / (f.t1 - f.t0), 0, 1), r = 9 * f.big + 5, age = t - f.t0;
    if (age < 1.3) { const q = age / 1.3; g.strokeStyle = `rgba(${c},${0.5 * (1 - q) ** 2})`; g.lineWidth = 1.2; g.beginPath(); g.arc(x0, y0, 6 + (50 + 70 * f.vel) * (1 - (1 - q) ** 3), 0, 7); g.stroke(); }   // the touch nobody made
    if (t >= f.t1) { if (!f.hit) { f.hit = true; if (step === 0 || !river) strike(k, f.vel * 0.7); } const q = (t - f.t1) / 0.6; glow(x1, yEnd, 34 + 70 * q, 0.7 * (1 - q) ** 2, c); continue; }
    if (still) { glow(x0, y0, 40, 0.7 * (1 - u), c); continue; }
    const w = L.fall === 'rain' ? u ** 3.2 : L.fall === 'star' ? u ** 2 : u ** 1.5, x = x0 + (x1 - x0) * w + (L.fall === 'snow' ? Math.sin(u * 6 + f.sway) * 16 * (1 - u) : 0), y = y0 + (yEnd - y0) * w, a = Math.min(1, age * 4);
    (f.trail || (f.trail = [])).push([x, y]); if (f.trail.length > 16) f.trail.shift();
    f.trail.forEach(([tx, ty], j) => { g.globalAlpha = a * 0.3 * j / f.trail.length; const q = r * 0.4 * j / f.trail.length + 1; g.drawImage(flake, tx - q, ty - q, q * 2, q * 2); }); g.globalAlpha = 1;
    glow(x, y, r * 4.2, 0.42 * a, c);
    if (L.fall === 'snow') crystal(x, y, r * 1.35, a, f.sway + u * 1.6, c);
    else if (L.fall === 'mote') { g.globalAlpha = a; g.drawImage(flake, x - r * 0.8, y - r * 0.8, r * 1.6, r * 1.6); g.globalAlpha = 1; }
    else { const len = (L.fall === 'star' ? 130 : 60) * w + 8, nx = (x1 - x0) / Math.max(40, yEnd - y0), q = g.createLinearGradient(x, y, x - nx * len, y - len); q.addColorStop(0, `rgba(${c},1)`); q.addColorStop(1, `rgba(${c},0)`); g.strokeStyle = q; g.lineWidth = r * 0.34; g.lineCap = 'round'; g.beginPath(); g.moveTo(x, y); g.lineTo(x - nx * len, y - len); g.stroke(); }
  }
}
function sparks(dt) {
  const c = LOOK[mode].c; for (let i = dust.length - 1; i >= 0; i--) { const p = dust[i]; p.vy += dt * 70; p.vx *= 1 - dt * 1.4; p.x += (p.vx + windX() * 30) * dt; p.y += p.vy * dt; p.a -= dt * 0.75; if (p.a <= 0) { dust.splice(i, 1); continue; } g.fillStyle = `rgba(${c},${p.a * p.a})`; g.beginPath(); g.arc(p.x, p.y, p.r * p.a, 0, 7); g.fill(); }
}
function plainPiano() {   // only where the browser has no WebGL 2
  const c = LOOK[mode].c, q = g.createLinearGradient(0, 0, 0, G.shore), i = LOOK[mode].ink; q.addColorStop(0, '#060912'); q.addColorStop(1, `rgb(${i})`); g.fillStyle = q; g.fillRect(0, 0, W, G.shore); g.fillStyle = '#0c0a0c'; g.fillRect(0, G.shore, W, H);
  for (const b of [false, true]) for (let k = LO; k <= HI; k++) if (black(k) === b) { const w = b ? ww * 0.6 : ww - 1, h = G.bed * (b ? 0.63 : 1), d = down[k - LO]; g.fillStyle = b ? '#121115' : `rgb(${232 - 30 * d},${226 - 28 * d},${212 - 26 * d})`; g.fillRect(kx[k] - w / 2, G.ledge, w, h); g.fillStyle = `rgba(${c},${heat[k - LO] * 0.5})`; g.fillRect(kx[k] - w / 2, G.ledge, w, h); }
}
let lowered = 0;
function drawStrings(t, dt) {   // Marionette's twelve, let down out of the sky, one to a key
  lowered += ((showS > 0.02 ? 1 : 0) - lowered) * Math.min(1, dt * 1.1); if (lowered < 0.004) return;
  const mid = (G.shore + G.ledge) / 2; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '13px "DM Mono",monospace';
  strings.forEach((s, i) => {
    s.e *= Math.exp(-dt / 2.6); const k = show(s.midi), x1 = kx[k], y1 = G.ledge + 5, x0 = W / 2 + (x1 - W / 2) * 0.62, e = s.e * showS, amp = still ? 0 : Math.min(8, W / 70) * Math.min(1, e), dropd = clamp(lowered * 1.25 - i * 0.02, 0, 1), yb = y1 * dropd;
    const vib = Math.sin(t * (22 + i * 1.7) + s.ph), v2 = Math.sin(t * (39 + i * 2.3)), lit = Math.min(1, e * 1.25);
    g.beginPath(); for (let j = 0; j <= 36; j++) { const u = j / 36, a = amp * (Math.sin(Math.PI * u) * vib + 0.4 * Math.sin(3 * Math.PI * u) * v2); g.lineTo(x0 + (x1 - x0) * u * dropd + a, yb * u); }
    const line = (a) => { const q = g.createLinearGradient(0, 0, 0, yb); q.addColorStop(0, 'rgba(140,228,206,0)'); q.addColorStop(0.3, `rgba(170,232,216,${a * 0.6})`); q.addColorStop(1, `rgba(196,246,232,${a})`); return q; };
    if (lit > 0.02) { g.strokeStyle = line(lit * 0.2); g.lineWidth = 10; g.stroke(); g.strokeStyle = line(lit * 0.32); g.lineWidth = 4; g.stroke(); }
    g.strokeStyle = line((0.26 + 0.74 * lit) * Math.min(1, lowered * 1.4)); g.lineWidth = 0.9 + lit * 0.9; g.stroke();
    if (dropd > 0.98) {
      if (lit > 0.03) glow(x1, y1, 26, lit * 0.6, '140,228,206'); g.fillStyle = `rgba(196,246,232,${0.45 + 0.55 * lit})`; g.beginPath(); g.arc(x1, y1, 2.2 + lit * 1.4, 0, 7); g.fill();
      const a = W < 620 ? clamp(lit * 2 - 0.2, 0, 1) : 0.5 + 0.5 * lit; if (a > 0.02) { g.fillStyle = `rgba(200,244,232,${a})`; g.fillText(PC[s.midi % 12], x1, mid + (black(k) ? -1 : 1) * Math.min(11, (G.ledge - G.shore) * 0.26)); }
    }
  });
}
function frame() {
  const t = now(), dt = Math.min(0.1, t - last); last = t; requestAnimationFrame(frame); if (!G || document.hidden) return;
  const pOn = step > 0 && pianoOn === 'on', sOn = step > 1 && stringOn === 'on';
  showP += ((pOn ? 1 : 0) - showP) * Math.min(1, dt * 1.1); showS += ((sOn ? 1 : 0) - showS) * Math.min(1, dt * 1.6);
  cap = clamp(cap + dt * (mode === 'snow' ? 0.006 : -0.12), 0, 1);
  down.fill(0, HI - LO + 1); for (let k = 0; k < 128; k++) if (keyDown[k] > t) aim[show(k) - LO] = 1;
  for (let i = 0; i <= HI - LO; i++) { down[i] += (aim[i] - down[i]) * Math.min(1, dt * (aim[i] ? 24 : 10)); heat[i] *= Math.exp(-dt / 0.75); aim[i] = 0; }
  g.clearRect(0, 0, W, H); const s = land(t, dt); if (scene.ok) scene.draw(s, down, heat); else plainPiano();
  sky(t, dt); drawStrings(t, dt); notesFalling(t); sparks(dt);
  if ($('about').open) $('dip').textContent = prism.on ? `${Math.abs(prism.db) < 0.05 ? '0.0' : prism.db.toFixed(1).replace('-', '−')} dB at ${PC[Math.round(69 + 12 * Math.log2(prism.hz / 440)) % 12]}` : 'off';
}
const aim = new Float32Array(64);
// left alone, the words step back and leave the picture
let idle = 0; const wake = () => { document.body.classList.remove('idle'); clearTimeout(idle); idle = setTimeout(() => { if (started && !paused && !$('about').open && !document.querySelector(':focus-visible')) document.body.classList.add('idle'); }, 6000); };
['pointermove', 'pointerdown', 'keydown', 'focusin'].forEach((e) => addEventListener(e, wake));
$('prism').onchange = (e) => { prism.on = e.target.checked; if (prism.node) prism.node.port.postMessage({ on: prism.on }); };
const full = $('full'); if (!document.fullscreenEnabled) full.hidden = true; full.onclick = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(() => { full.hidden = true; }); };
document.addEventListener('fullscreenchange', () => { full.textContent = document.fullscreenElement ? 'Leave full screen' : 'Full screen'; });

// ---------------------------------------------------------------- open
hear(0); say('Nobody touches the keys. The sky picks every note.');
document.querySelectorAll('.hear button').forEach((b) => b.classList.remove('on', 'last'));
fetch('weather.json').then((r) => r.json()).then((list) => {
  places = list; list.forEach((p, i) => $('place').add(new Option(p.name, i))); use(list[0]); live(list[0]).then((p) => { if (p.live && +$('place').value === 0) use(p); });
  new ResizeObserver(size).observe($('view')); new ResizeObserver(size).observe($('foot')); size(); frame();
}).catch((e) => { console.error(e); $('sky').textContent = 'The weather did not load. Reload the page.'; });
window.demo = { get state() { return { step, mode, pianoOn, stringOn, notes, falling: falling.length, strings }; }, hear, bus: () => bus, nodes: () => ({ prism, voice, riverGain, stringGain, csound }), stop: () => { voice.stop(); } };
}
