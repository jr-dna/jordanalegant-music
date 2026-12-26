// demo.js — what both demo pages share: loading an engine, drawing the plugin's picture, playing the loops, and the controls.
export const el = (id) => document.getElementById(id);

export async function wasm(bytes) {
  let x;
  const time = (a, b, p) => { new DataView(x.memory.buffer).setBigUint64(p, BigInt(Math.round(performance.now() * 1e6)), true); return 0; };
  const { instance } = await WebAssembly.instantiate(bytes, {
    wasi_snapshot_preview1: new Proxy({}, { get: (_, k) => k === 'clock_time_get' ? time : () => 0 }),
    env: { emscripten_notify_memory_growth() {}, text_width: (at, len, size, weight, kern) => width(decoder.decode(new Uint8Array(x.memory.buffer, at, len)), size, weight, kern) } });
  x = instance.exports; x._initialize();
  return x;
}
export async function bytes(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url + ' ' + r.status);
  return r.arrayBuffer();
}

// ---- the plugin's own drawing, call by call, on a canvas
const face = '-apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, Roboto, sans-serif';
const TAU = Math.PI * 2, decoder = new TextDecoder();
let ruler = null;
function width(t, size, weight, kern) {
  ruler = ruler || document.createElement('canvas').getContext('2d');
  ruler.font = `${weight} ${size * 0.84}px ${face}`; return ruler.measureText(t).width + kern * size * t.length; }
export function draw(g, x, water, back, named) {                    // back: a cached layer's drawing instead of the picture's; named: may take a word over from the picture
  const f = new Float32Array(x.memory.buffer, back ? x.b_cmds() : x.v_cmds(), back ? x.b_cmdsLen() : x.v_cmdsLen()), n = f.length;
  const text = !back && x.v_textLen() ? new Uint8Array(x.memory.buffer, x.v_text(), x.v_textLen()) : null;
  const W = g.canvas.width, H = g.canvas.height;
  let paint = '#000', last = -1, i = 0;
  const use = () => { g.fillStyle = paint; };
  const trace = () => {
    let k = f[i++]; g.beginPath();
    while (k-- > 0) { const o = f[i], px = f[i + 1], py = f[i + 2]; i += 3; if (o === 0) g.moveTo(px, py); else if (o === 1) g.lineTo(px, py); else g.closePath(); }
  };
  g.lineCap = 'butt'; g.lineJoin = 'miter';
  while (i < n) switch (f[i++]) {
    case 1: { const key = (((f[i] << 16) | (f[i + 1] << 8) | f[i + 2]) * 256) + f[i + 3]; if (key !== last) { last = key; paint = `rgba(${f[i]},${f[i + 1]},${f[i + 2]},${(f[i + 3] / 255).toFixed(4)})`; } i += 4; break; }
    case 2: {
      const [radial, x1, y1, x2, y2] = f.subarray(i, i + 5), c = f.subarray(i + 5, i + 13); i += 13; last = -1;
      const q = radial ? g.createRadialGradient(x1, y1, 0, x1, y1, Math.max(0.01, Math.hypot(x2 - x1, y2 - y1))) : g.createLinearGradient(x1, y1, x2, y2);
      q.addColorStop(0, `rgba(${c[0]},${c[1]},${c[2]},${c[3] / 255})`); q.addColorStop(1, `rgba(${c[4]},${c[5]},${c[6]},${c[7] / 255})`); paint = q; break; }
    case 3: use(); g.fillRect(f[i], f[i + 1], f[i + 2], f[i + 3]); i += 4; break;
    case 4: use(); g.beginPath(); g.ellipse(f[i] + f[i + 2] / 2, f[i + 1] + f[i + 3] / 2, Math.abs(f[i + 2] / 2), Math.abs(f[i + 3] / 2), 0, 0, TAU); g.fill(); i += 4; break;
    case 5: g.strokeStyle = paint; g.lineWidth = f[i + 4]; g.beginPath(); g.ellipse(f[i] + f[i + 2] / 2, f[i + 1] + f[i + 3] / 2, Math.abs(f[i + 2] / 2), Math.abs(f[i + 3] / 2), 0, 0, TAU); g.stroke(); i += 5; break;
    case 6: g.strokeStyle = paint; g.lineWidth = f[i + 4]; g.beginPath(); g.moveTo(f[i], f[i + 1]); g.lineTo(f[i + 2], f[i + 3]); g.stroke(); i += 5; break;
    case 7: trace(); use(); g.fill(); break;
    case 8: {
      g.strokeStyle = paint; g.lineWidth = f[i++]; g.lineJoin = f[i++] ? 'round' : 'miter'; g.lineCap = f[i++] ? 'round' : 'butt';
      const k = f[i++]; if (k) { g.setLineDash(Array.from(f.subarray(i, i + k))); i += k; }
      trace(); g.stroke(); if (k) g.setLineDash([]); g.lineCap = 'butt'; g.lineJoin = 'miter'; break; }
    case 9: {
      const [tx, ty, align, mid, size, weight, kern, tab, at, len] = f.subarray(i, i + 10); i += 10;
      const word = decoder.decode(text.slice(at, at + len)); if (named && named(word, tx, ty)) break;
      use(); const px = size * 0.84;                                   // JUCE measures a font by its whole height
      g.font = `${weight} ${px}px ${face}`; if ('letterSpacing' in g) g.letterSpacing = (kern * size) + 'px';
      g.textAlign = ['left', 'center', 'right'][align]; g.textBaseline = mid ? 'middle' : 'alphabetic';
      g.fillText(word, tx, ty); break; }
    case 10: if (water) g.drawImage(water(), f[i], f[i + 1], f[i + 2], f[i + 3]); i += 4; break;
    case 11: use(); g.beginPath(); g.roundRect ? g.roundRect(f[i], f[i + 1], f[i + 2], f[i + 3], f[i + 4]) : g.rect(f[i], f[i + 1], f[i + 2], f[i + 3]); g.fill(); i += 5; break;
    case 12: g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = `rgb(${f[i]},${f[i + 1]},${f[i + 2]})`; g.fillRect(0, 0, W, H); g.restore(); i += 3; break;
    case 13: g.save(); break;
    case 14: g.restore(); break;
    case 15: g.transform(f[i], f[i + 1], f[i + 2], f[i + 3], f[i + 4], f[i + 5]); i += 6; break;
    case 16: g.beginPath(); g.rect(f[i], f[i + 1], f[i + 2], f[i + 3]); g.clip(); i += 4; break;
    case 17: { use(); let k = f[i++]; while (k-- > 0) { g.fillRect(f[i], f[i + 1], f[i + 2], f[i + 3]); i += 4; } break; }
    case 18: {
      const [radial, x1, y1, x2, y2] = f.subarray(i, i + 5); let k = f[i + 5]; i += 6; last = -1;
      const q = radial ? g.createRadialGradient(x1, y1, 0, x1, y1, Math.max(0.01, Math.hypot(x2 - x1, y2 - y1))) : g.createLinearGradient(x1, y1, x2, y2);
      while (k-- > 0) { q.addColorStop(f[i], `rgba(${f[i + 1]},${f[i + 2]},${f[i + 3]},${f[i + 4] / 255})`); i += 5; } paint = q; break; }
    default: return;
  }
}

// a canvas that keeps its size in step with the page, draws only while it can be seen, and takes fingers without
// stopping the page from scrolling anywhere that has nothing to hold
export function stage(canvas, { size, tick, grabs, pointer }) {
  const g = canvas.getContext('2d', { alpha: false });
  let seen = true, w = 0, h = 0, scale = 1;
  const fit = () => {
    const r = canvas.getBoundingClientRect(), s = Math.min(3, window.devicePixelRatio || 1);
    if (!r.width || (Math.round(r.width) === w && Math.round(r.height) === h && s === scale)) return;
    w = Math.round(r.width); h = Math.round(r.height); scale = s;
    canvas.width = Math.round(w * s); canvas.height = Math.round(h * s); size(w, h);
  };
  new ResizeObserver(fit).observe(canvas); fit();
  new IntersectionObserver((e) => { seen = e[e.length - 1].isIntersecting; }).observe(canvas);
  const frame = (t) => { requestAnimationFrame(frame); if (!seen || !w) return; g.setTransform(scale, 0, 0, scale, 0, 0); tick(t, g); };
  requestAnimationFrame(frame);
  if (!pointer) return;                                                // (a page that takes fingers its own way)

  const at = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  let held = null, tap = null, took = false;
  canvas.addEventListener('touchstart', (e) => { const p = at(e.changedTouches[0]); if (took || grabs(...p)) e.preventDefault(); }, { passive: false });
  canvas.addEventListener('pointerdown', (e) => {
    if (held !== null || e.button > 0) return;
    held = e.pointerId; canvas.setPointerCapture(held); const p = at(e); took = grabs(...p);
    if (tap && e.timeStamp - tap.t < 350 && Math.hypot(p[0] - tap.p[0], p[1] - tap.p[1]) < 14) { pointer('double', ...p); tap = null; } else tap = { t: e.timeStamp, p };
    pointer('down', ...p);
  });
  canvas.addEventListener('pointermove', (e) => { const p = at(e); if (held === e.pointerId) pointer('drag', ...p); else if (held === null && e.pointerType === 'mouse') pointer('move', ...p); });
  const up = (e) => { if (held !== e.pointerId) return; held = null; took = false; pointer('up', ...at(e)); };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
  canvas.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') pointer('enter', ...at(e)); });
  canvas.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse') pointer('leave', ...at(e)); });
}

// light or dark, as the page is
export function look(tell) {
  const m = matchMedia('(prefers-color-scheme: dark)'), root = document.documentElement;
  const now = () => { const t = root.dataset.theme; tell(t === 'dark' || (t !== 'light' && m.matches)); };
  m.addEventListener('change', now); new MutationObserver(now).observe(root, { attributes: true, attributeFilter: ['data-theme'] }); now();
}

// ---- the sound. Nothing starts until Play is pressed.
export class Player {
  constructor({ kind, wasm, options, sources, heard, opened }) {
    Object.assign(this, { kind, wasm, options, sources, heard, opened });
    this.source = Object.keys(sources)[0]; this.playing = false; this.ready = {};
  }
  send(m, move) { if (this.node) this.node.port.postMessage(m, move || []); }
  open() {
    if (this.opening) return this.opening;
    if (navigator.audioSession) navigator.audioSession.type = 'playback';       // iPhone: play even with the ringer switched off
    const c = this.context = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive', sampleRate: 48000 });
    c.onstatechange = () => { if (c.state !== 'running' && this.playing && c.state !== 'closed') this.pausedByPhone(); };
    return this.opening = (async () => {
      await c.audioWorklet.addModule('worklet.js');
      this.node = new AudioWorkletNode(c, 'valley-demo', { numberOfInputs: 0, outputChannelCount: [2], processorOptions: { kind: this.kind, site: location.hostname, wasm: await this.wasm, ...this.options() } });
      this.node.port.onmessage = (e) => { if (e.data.locked) { this.playing = false; return this.state('locked'); } if (e.data.gap) return this.gap?.(); if (e.data.low < 1) this.limited = Math.min(this.limited || 1, e.data.low); this.heard(e.data); };
      this.node.onprocessorerror = () => { this.playing = false; this.state('error'); };
      this.node.connect(c.destination); this.opened(c.sampleRate);        // (anything moved while it loaded is sent again)
    })();
  }
  pausedByPhone() { this.playing = false; this.send({ play: null }); this.state('stopped'); }
  fetch(name) {
    return this.ready[name] || (this.ready[name] = (async () => {
      const files = [name, this.sources[name]].filter(Boolean);           // the loop, and the one that keys it
      const got = await Promise.all(files.map(async (n) => WebAssembly.Module.customSections(await WebAssembly.compile(await bytes(n + '.wasm')), 'loop')[0]));
      files.forEach((n, i) => this.send({ loop: { name: n, file: got[i] } }, [got[i]]));
    })().catch((e) => { delete this.ready[name]; throw e; }));
  }
  async play() {
    const turn = this.turn = (this.turn || 0) + 1;
    this.playing = true; this.state('loading'); document.dispatchEvent(new CustomEvent('sounding', { detail: 'demo' }));
    try {
      const opened = this.open(), going = this.context.resume();
      await opened; await this.fetch(this.source); await going;
      if (turn !== this.turn || !this.playing) return;
      this.send({ play: this.source, key: this.sources[this.source] }); this.state('playing');
    } catch (e) { console.error(e); if (turn === this.turn) { this.playing = false; this.state('error'); } }
  }
  stop() { this.turn = (this.turn || 0) + 1; this.playing = false; this.send({ play: null }); this.state('stopped'); }
  // the visitor's own sound. It is read and played on this device; nothing is sent anywhere.
  async own(file) {
    this.stop(); const turn = this.turn; this.state('loading');
    try {
      if (file.size > 80e6) throw 'big';
      const going = this.open(), first = Object.keys(this.sources)[0]; this.context.resume(); await going; await this.fetch(first);
      const got = await this.context.decodeAudioData(await file.arrayBuffer()).catch(() => { throw 'kind'; });
      const n = Math.min(got.length, 48000 * 180), l = got.getChannelData(0), r = got.numberOfChannels > 1 ? got.getChannelData(1) : l, pcm = new Int16Array(2 * n);
      let top = 0; for (let i = 0; i < n; i++) top = Math.max(top, Math.abs(l[i]), Math.abs(r[i]));
      const g = 32767 / Math.max(1, top);                                  // (a file that goes over full scale is brought back under it)
      for (let i = 0; i < n; i++) { pcm[2 * i] = Math.round(l[i] * g); pcm[2 * i + 1] = Math.round(r[i] * g); }
      if (turn !== this.turn) return false;
      this.send({ own: pcm }, [pcm.buffer]); this.ready.own = Promise.resolve(); this.source = 'own'; this.cut = got.length > n;
      await Promise.race([this.context.resume(), new Promise((go) => setTimeout(go, 800))]);
      if (this.context.state === 'running') this.play(); else this.state('stopped');     // (some phones want a press of Play after the file list)
      return true;
    } catch (e) { if (turn === this.turn) this.state(e === 'big' || e === 'kind' ? e : 'error'); if (typeof e !== 'string') console.error(e); return false; }
  }
  choose(name) { this.source = name; if (this.playing) this.play(); }
}

// ---- controls
export function choice(root, items, value, tell) {
  const buttons = items.map(([v, label]) => {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.setAttribute('role', 'radio');
    b.onclick = () => { set(v); tell(v); }; root.append(b); return [v, b];
  });
  root.setAttribute('role', 'radiogroup');
  root.addEventListener('keydown', (e) => {
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (!d) return;
    e.preventDefault(); const i = buttons.findIndex(([, b]) => b === document.activeElement), b = buttons[(i + d + buttons.length) % buttons.length][1]; b.focus(); b.click();
  });
  function set(v) {
    let any = false;
    for (const [k, b] of buttons) { const on = k === v; any = any || on; b.setAttribute('aria-checked', on); b.tabIndex = on ? 0 : -1; }
    if (!any) buttons[0][1].tabIndex = 0;
  }
  set(value); return { set };
}
// a slider of 0 to 1, with the plugin's own scale and words
export function slider(input, output, { from, to, words, reset }, tell) {
  input.min = 0; input.max = 1; input.step = 0.001;
  const show = (v) => { const t = words(v); output.textContent = t; input.setAttribute('aria-valuetext', t); input.style.setProperty('--at', input.value); };
  const set = (v) => { input.value = to(v); show(v); };
  input.addEventListener('input', () => { const v = from(+input.value); show(v); tell(v); });
  if (reset !== undefined) input.addEventListener('dblclick', () => { set(reset); tell(reset); });
  return { set };
}
export function playButton(button, note, player) {
  const said = { loading: 'Loading', playing: 'Stop' };
  player.state = (s) => {
    button.dataset.state = said[s] ? s : 'stopped'; button.lastElementChild.textContent = said[s] || 'Play';
    note.textContent = s === 'big' ? 'That file is too big for the demo. Try one under 80 MB.' : s === 'kind' ? 'Your browser can\u2019t read that file. Try an MP3, M4A or WAV.' : s === 'locked' ? 'This demo only plays on jordanalegant.music.' : s === 'error' ? 'The sound didn\u2019t start. Check the connection, then press Play again.' : '';
  };
  document.addEventListener('sounding', (e) => { if (e.detail !== 'demo' && player.playing) player.stop(); });
  button.onclick = () => player.playing ? player.stop() : player.play();
}

// the choice of sounds, with "Your own" at the end
// groups: [[kind, label, items]]: a switch between kinds of music, and a row of sounds for each. Or just the items, for one row.
export function sources(groups, value, player, pick) {
  const one = typeof groups[0][2] === 'undefined'; if (one) groups = [['', '', groups]];
  const first = el('source'), input = document.createElement('input'), row = document.createElement('div'), name = document.createElement('b'), other = document.createElement('button'), say = document.createElement('p'), quiet = document.createElement('p'), gap = document.createElement('div');
  quiet.className = 'quiet'; quiet.textContent = 'The short silences are on purpose: about a second, every 30 to 40 seconds. The app doesn\u2019t have them.';
  gap.id = 'gap'; gap.setAttribute('role', 'status'); document.body.append(gap); let gone = 0;
  player.gap = () => { gap.textContent = 'This silence is on purpose. It\u2019s only in the demo, not in the app.'; gap.className = 'up'; clearTimeout(gone); gone = setTimeout(() => { gap.className = ''; }, 4500); };
  let last = value, has = false, kind = groups.find((g) => g[2].some(([v]) => v === value))[0];
  input.type = 'file'; input.accept = 'audio/*,.mp3,.m4a,.wav,.aif,.aiff,.flac,.ogg'; input.hidden = true; input.setAttribute('aria-label', 'Choose a sound');
  other.type = 'button'; other.textContent = 'Choose another'; row.id = 'own'; row.hidden = true; row.append(name, other, quiet, say); el('note').after(input, row);
  const ask = () => { player.open().catch(() => {}); player.context.resume(); input.value = ''; input.click(); };
  const rows = Object.fromEntries(groups.map(([k, , items]) => {
    const root = k === kind ? first : first.cloneNode(false); if (root !== first) { root.removeAttribute('id'); root.hidden = true; first.after(root); }
    root.classList.add('source');
    const r = { root, last: items[0][0], has: (v) => items.some(([n]) => n === v) };
    r.set = choice(root, [...items, ['own', 'Your own']], value, (v) => {
      if (v === 'own' && !has) { show(last); return ask(); }
      show(v); pick(v);
    }).set;
    return [k, r];
  }));
  const kinds = one ? null : choice(el('kind'), groups.map(([k, label]) => [k, label]), kind, (k) => { kind = k; show(rows[k].last); pick(last); });
  function show(v) {
    last = v; row.hidden = v !== 'own';
    if (v !== 'own') { kind = Object.keys(rows).find((k) => rows[k].has(v)); rows[kind].last = v; }
    for (const k in rows) { rows[k].root.hidden = k !== kind; rows[k].set(v); }
    if (kinds) kinds.set(kind);
  }
  other.onclick = ask;
  input.onchange = async () => {
    const f = input.files[0]; if (!f || !await player.own(f)) return;
    has = true; show('own'); name.textContent = f.name;
    say.textContent = `${player.cut ? 'This plays the first three minutes. ' : ''}Your sound stays on this device.`;
    pick('own', true);
  };
  show(value);
  return { set: show };
}
