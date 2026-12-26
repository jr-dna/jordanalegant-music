// worklet.js — the audio thread: runs the plugin's own engine (compiled from its C++), which plays the page's loops through itself.
const B = 128, ONE = 1602;                                             // (blocks it takes an engine to unpack one of our 34-second loops)
const load = (code) => {
  let x;
  const time = (a, b, p) => { new DataView(x.memory.buffer).setBigUint64(p, BigInt(Math.round(currentTime * 1e9)), true); return 0; };
  x = new WebAssembly.Instance(code, {
    wasi_snapshot_preview1: new Proxy({}, { get: (_, k) => k === 'clock_time_get' ? time : () => 0 }),
    env: { emscripten_notify_memory_growth() {}, text_width: () => 0 } }).exports;
  x._initialize();
  return x;
};

class Demo extends AudioWorkletProcessor {
  constructor(o) {
    super();
    const p = o.processorOptions, code = new WebAssembly.Module(p.wasm), x = this.x = load(code);
    this.cistern = p.kind === 'cistern'; this.chamber = p.kind === 'chamber'; this.slots = { own: 4 }; this.loops = 0; this.next = undefined; this.resting = true; this.quiet = 0; this.count = 0;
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
    // several parts at once (Prism's Shadow page): one engine plays the pair that Shadow works on, two more play the rest beside it
    this.parts = {}; this.crew = [this.x]; this.held = [[], [], []]; this.want = null; this.ready = false; this.owed = [0, 0, 0];
    this.lead = 1; this.leadTo = 1; this.rest = 0; this.restTo = 0;
    this.enlist = () => {
      while (this.crew.length < 3) {
        const y = load(code); new Uint8Array(y.memory.buffer, y.l_host(), 128).set(Array.from(p.site.slice(0, 120), (c) => c.charCodeAt(0) & 127));
        y.pa_start(sampleRate); y.l_on(0); this.crew.push(y);
      }
    };
    this.port.onmessage = (e) => this.hear(e.data);
  }
  // want: [[processed, what keys it], [part, part], [part]]. What plays fades out, the parts are laid in while it's quiet, and all start on one sample.
  mix(want) {
    this.crew.forEach((x) => x.l_play(-1, -1)); this.next = undefined; this.want = want; this.ready = false; this.resting = false; this.quiet = 0;
  }
  lay(i, names) {                                                       // puts parts in an engine, keeping any it already has; returns their places
    const x = this.crew[i], held = this.held[i], room = i ? 2 : 4;
    return names.map((name) => {
      let at = held.indexOf(name); if (at >= 0) return at;
      for (at = 0; at < room && held[at] !== undefined; at++); if (at === room) at = held.findIndex((n) => !names.includes(n));
      const file = this.parts[name], q = x.l_file(at, file.byteLength); new Uint8Array(x.memory.buffer, q, file.byteLength).set(new Uint8Array(file));
      if (!x.l_open(at)) this.port.postMessage({ locked: true });
      held[at] = name; this.owed[i] += ONE; return at;
    });
  }
  start() {
    if (!this.crew.every((x) => x.l_stopped())) return;
    if (!this.ready) { if (this.want.length > 1) this.enlist(); this.ready = this.want.map((names, i) => this.lay(i, names)); return; }
    // an engine unpacks its loops in turn, a little with each block, so hurry it while nothing sounds: only the last may still be unpacking when it starts
    for (let n = 48, i = 0; i < this.ready.length; i++) while (this.owed[i] > ONE - 200 && n-- > 0) { this.crew[i].d_block(B); this.owed[i]--; }
    if (!this.ready.every((at, i) => this.owed[i] <= ONE - 200 && at.every((k) => this.crew[i].l_ready(k)))) return;
    this.ready.forEach((at, i) => this.crew[i].l_play(at[0], at[1] ?? -1)); this.want = null;
  }
  f32(p, n) { return new Float32Array(this.x.memory.buffer, p, n); }
  f64(p, n) { return new Float64Array(this.x.memory.buffer, p, n); }
  put(p, v) { new Uint8Array(this.x.memory.buffer, p, v.byteLength).set(new Uint8Array(v.buffer || v, v.byteOffset || 0, v.byteLength)); }
  hear(m) {
    const x = this.x;
    if (m.part) this.parts[m.part.name] = m.part.file;
    if (m.mix) this.mix(m.mix);
    if (m.rest !== undefined) { this.restTo = m.rest; this.leadTo = m.lead; }
    if (m.loop) {
      const { name, file } = m.loop, slot = this.slots[name] ?? (this.slots[name] = this.loops++);
      const p = x.l_file(slot, file.byteLength); new Uint8Array(x.memory.buffer, p, file.byteLength).set(new Uint8Array(file));
      if (!x.l_open(slot)) this.port.postMessage({ locked: true });
    }
    if (m.own && !this.held[0].length) for (const name in this.parts) { this.lay(0, [name]); break; }
    if (m.own) {                                                          // the visitor's file: stereo, 16 bits
      const p = x.l_own(m.own.length / 2);
      if (p) { new Int16Array(x.memory.buffer, p, m.own.length).set(m.own); x.l_ownReady(); } else this.port.postMessage({ locked: true });
    }
    if (m.play !== undefined) { this.want = null; for (let i = 1; i < this.crew.length; i++) this.crew[i].l_play(-1, -1); this.next = m.play; this.key = m.key; this.resting = false; this.quiet = 0; if (m.play === null) { x.l_play(-1, -1); this.next = undefined; } }
    if (m.on !== undefined) x.l_on(m.on ? 1 : 0);
    if (m.tank) { this.f64(x.c_tank(), m.tank.length).set(m.tank); x.c_setTank(); }
    if (m.settings) x.c_settings(...m.settings);
    if (m.levels) x.ca_levels(...m.levels, 0);
    if (m.plan) {
      const p = x.ca_planBuffer();
      new Uint8Array(x.memory.buffer, p, m.plan.byteLength).set(new Uint8Array(m.plan));
      x.ca_plan(p);
    }
    if (m.layout) { this.put(x.c_layout(), m.layout); x.ch_layout(); }
    if (m.bpm) x.ch_bpm(m.bpm);
    if (m.params && this.chamber) this.put(x.c_params(), m.params);
    else if (m.params) this.f32(x.p_params(), m.params.length).set(m.params);
  }
  process(_, outputs) {
    const L = outputs[0][0], R = outputs[0][1] || L, x = this.x;
    if (this.resting) return true;
    if (this.next !== undefined) {
      const s = this.slots[this.next], k = this.key ? this.slots[this.key] : -1;
      if (x.l_ready(s) && (k < 0 || x.l_ready(k))) { x.l_play(s, k); this.next = undefined; }
    }
    if (this.want) this.start();
    const wet = x.d_block(B); for (let i = 0; i < this.crew.length; i++) if (this.owed[i] > 0) this.owed[i]--;
    if (this.buf !== x.memory.buffer) {
      this.buf = x.memory.buffer; const out = x.ca_out || x.pa_out;
      this.l = this.f32(out(0), B); this.r = this.f32(out(1), B); if (x.pa_scope) this.mono = this.f32(x.pa_scope(), B);
    }
    L.set(this.l); R.set(this.r);
    if (x.l_gap() !== this.gap) { this.gap = x.l_gap(); if (this.gap) this.port.postMessage({ gap: true }); }     // a silence in the visitor's own sound begins
    const lead = this.lead, rest = this.rest;
    if (lead !== 1 || this.leadTo !== 1) for (let i = 0; i < B; i++) { const g = lead + (this.leadTo - lead) * 0.03 * i / B; L[i] *= g; R[i] *= g; }
    this.lead += (this.leadTo - lead) * 0.03; this.rest += (this.restTo - rest) * 0.03;
    for (let k = 1; k < this.crew.length; k++) {
      const y = this.crew[k]; y.d_block(B);
      const l = new Float32Array(y.memory.buffer, y.pa_out(0), B), r = new Float32Array(y.memory.buffer, y.pa_out(1), B);
      for (let i = 0; i < B; i++) { const g = rest + (this.restTo - rest) * 0.03 * i / B; L[i] += g * l[i]; R[i] += g * r[i]; }
    }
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
    if (this.next === undefined && !this.want && this.crew.every((y) => y.l_stopped()) && wet < 1e-7) { this.quiet += B; if (this.quiet > sampleRate) this.resting = true; } else this.quiet = 0;
    return true;
  }
}
registerProcessor('valley-demo', Demo);
