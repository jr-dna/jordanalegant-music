// worklet.js — the audio thread: runs the plugin's own engine (compiled from its C++), which plays the page's loops through itself.
const B = 128, ONE = 1602;                                             // (blocks it takes the engine to unpack one of our 34-second loops)
const load = (bytes) => {
  let x;
  const time = (a, b, p) => { new DataView(x.memory.buffer).setBigUint64(p, BigInt(Math.round(currentTime * 1e9)), true); return 0; };
  x = new WebAssembly.Instance(new WebAssembly.Module(bytes), {
    wasi_snapshot_preview1: new Proxy({}, { get: (_, k) => k === 'clock_time_get' ? time : () => 0 }),
    env: { emscripten_notify_memory_growth() {}, text_width: () => 0 } }).exports;
  x._initialize();
  return x;
};

class Demo extends AudioWorkletProcessor {
  constructor(o) {
    super();
    const p = o.processorOptions, x = this.x = load(p.wasm);
    this.cistern = p.kind === 'cistern'; this.chamber = p.kind === 'chamber'; this.slots = { own: 4 }; this.files = {}; this.left = {}; this.next = undefined; this.resting = true; this.quiet = 0; this.count = 0;
    new Uint8Array(x.memory.buffer, x.l_host(), 128).set(Array.from(p.site.slice(0, 120), (c) => c.charCodeAt(0) & 127));
    if (this.cistern) {
      this.f64(x.c_tank(), p.tank.length).set(p.tank);
      x.c_settings(...p.settings); x.c_start(sampleRate, 1); x.ca_levels(...p.levels, 1);
    } else if (this.chamber) {
      this.put(x.c_params(), p.params); this.put(x.c_layout(), p.layout); x.ch_start(sampleRate, p.seed);
    } else {
      this.f32(x.p_params(), p.params.length).set(p.params); x.pa_start(sampleRate);
      this.scope = new Float32Array(1024); this.scopeLen = 0;
    }
    this.port.onmessage = (e) => this.hear(e.data);
  }
  f32(p, n) { return new Float32Array(this.x.memory.buffer, p, n); }
  f64(p, n) { return new Float64Array(this.x.memory.buffer, p, n); }
  put(p, v) { new Uint8Array(this.x.memory.buffer, p, v.byteLength).set(new Uint8Array(v.buffer || v, v.byteOffset || 0, v.byteLength)); }
  // the engine holds four loops: a fifth takes the place of the one heard longest ago
  seat(name) {
    const x = this.x, seats = Object.keys(this.slots).filter((n) => n !== 'own');
    if (this.slots[name] !== undefined) { const at = this.slots[name]; if (name !== 'own') { delete this.slots[name]; this.slots[name] = at; } return; }
    if (seats.length === 4) this.clear(seats.shift());
    const slot = [0, 1, 2, 3].find((n) => !seats.some((s) => this.slots[s] === n));
    const file = this.files[name], p = x.l_file(slot, file.byteLength); new Uint8Array(x.memory.buffer, p, file.byteLength).set(new Uint8Array(file));
    this.slots[name] = slot; this.left[name] = ONE;
    if (!x.l_open(slot)) this.port.postMessage({ locked: true });
  }
  clear(name) { this.x.l_file(this.slots[name], 0); delete this.slots[name]; delete this.left[name]; }
  // The engine unpacks its loops in turn, by place. Any still unpacking ahead of the one that's wanted gives up its place, and is laid in again when it's next picked.
  first(names) {
    const x = this.x, last = Math.max(-1, ...names.filter((n) => this.left[n] > 0).map((n) => this.slots[n]));
    const ahead = Object.keys(this.left).filter((n) => this.left[n] > 0 && this.slots[n] < last && !names.includes(n));
    if (!ahead.length) return true;
    if (!this.fading) { this.fading = true; x.l_play(-1, -1); }           // (what's playing fades out first; asked for once, as each asking starts the fade again)
    if (!x.l_stopped()) return false;
    ahead.forEach((n) => this.clear(n)); return true;
  }
  hear(m) {
    const x = this.x;
    if (m.loop) { this.files[m.loop.name] = m.loop.file; this.seat(m.loop.name); }
    if (m.own) {                                                          // the visitor's file: stereo, 16 bits
      const p = x.l_own(m.own.length / 2);
      if (p) { new Int16Array(x.memory.buffer, p, m.own.length).set(m.own); x.l_ownReady(); } else this.port.postMessage({ locked: true });
    }
    if (m.play) { this.seat(m.play); if (m.key) this.seat(m.key); }
    if (m.play !== undefined) { this.next = m.play; this.key = m.key; this.resting = false; this.quiet = 0; if (m.play === null) { x.l_play(-1, -1); this.next = undefined; this.fading = false; } }
    if (m.on !== undefined) x.l_on(m.on ? 1 : 0);
    if (m.tank) { this.f64(x.c_tank(), m.tank.length).set(m.tank); x.c_setTank(); }
    if (m.settings) x.c_settings(...m.settings);
    if (m.levels) x.ca_levels(...m.levels, 0);
    if (m.plan) {
      const p = x.ca_planBuffer();
      new Uint8Array(x.memory.buffer, p, m.plan.byteLength).set(new Uint8Array(m.plan));
      x.ca_plan(p);
    }
    if (m.clear) { if (this.resting) x.ch_start(sampleRate, m.clear); else { this.wipe = 0; this.wipeSeed = m.clear; } }     // the echoes still ringing go too
    if (m.layout) { this.put(x.c_layout(), m.layout); x.ch_layout(); }
    if (m.bpm) x.ch_bpm(m.bpm);
    if (m.params && this.chamber) this.put(x.c_params(), m.params);
    else if (m.params) this.f32(x.p_params(), m.params.length).set(m.params);
  }
  // Everything still ringing stops: the sound dips for a moment, and in the dip the engine starts afresh (starting takes it longer than one block).
  wiping(L, R) {
    const FADE = 10, HUSH = 8, k = this.wipe++;
    for (let i = 0; i < B; i++) { const t = k + i / B, g = k < FADE ? 1 - t / FADE : Math.max(0, (t - FADE - HUSH) / FADE); L[i] *= g; if (R !== L) R[i] *= g; }
    if (k === FADE + 2) this.x.ch_start(sampleRate, this.wipeSeed);
    if (k === 2 * FADE + HUSH - 1) this.wipe = undefined;
  }
  process(_, outputs) {
    const L = outputs[0][0], R = outputs[0][1] || L, x = this.x;
    if (this.resting) return true;
    if (this.next !== undefined && this.first([this.next, this.key].filter(Boolean))) {
      const s = this.slots[this.next], k = this.key ? this.slots[this.key] : -1;
      if (x.l_ready(s) && (k < 0 || x.l_ready(k))) { x.l_play(s, k); this.next = undefined; this.fading = false; }
    }
    const wet = x.d_block(B);
    let turn; for (const n in this.left) if (this.left[n] > 0 && (turn === undefined || this.slots[n] < this.slots[turn])) turn = n;
    if (turn !== undefined) this.left[turn]--;
    if (this.buf !== x.memory.buffer) {
      this.buf = x.memory.buffer; const out = x.ca_out || x.pa_out;
      this.l = this.f32(out(0), B); this.r = this.f32(out(1), B); if (x.pa_scope) this.mono = this.f32(x.pa_scope(), B);
    }
    L.set(this.l); R.set(this.r);
    if (this.wipe !== undefined) this.wiping(L, R);
    if (x.l_gap() !== this.gap) { this.gap = x.l_gap(); if (this.gap) this.port.postMessage({ gap: true }); }     // a silence in the visitor's own sound begins
    if (this.scope) { this.scope.set(this.mono, this.scopeLen); this.scopeLen += B; }
    this.count += B;
    if (this.count >= sampleRate / 60) {
      this.count = 0; const low = x.l_low();
      if (this.cistern) this.port.postMessage({ totals: Array.from(this.f64(x.ca_totals(), 5)), low });
      else if (this.chamber) {
        const n = x.ca_events(), e = x.ca_ended(), at = x.c_events(), [clock, beat, level] = this.f64(x.ca_clock(), 4);
        this.port.postMessage({ events: n ? x.memory.buffer.slice(at, at + n * x.c_eventSize()) : null, n, ended: e ? new Uint32Array(x.memory.buffer, x.c_ended(), e).slice() : null, clock, beat, level, low });
      } else { this.port.postMessage({ scope: this.scope.slice(0, this.scopeLen), meters: Array.from(this.f32(x.pa_meters(), 6)), low }); this.scopeLen = 0; }
    }
    // nothing left ringing: stop working until the next Play
    if (this.next === undefined && x.l_stopped() && wet < 1e-7) { this.quiet += B; if (this.quiet > sampleRate) this.resting = true; } else this.quiet = 0;
    return true;
  }
}
registerProcessor('valley-demo', Demo);
