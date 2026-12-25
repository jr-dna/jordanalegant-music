// VALLEY Upright mock-up: the audio thread. It runs UprightCore.h (compiled to upright.wasm), exactly as the plugin will.
class UprightProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.x = null; this.ready = false; this.q = []; this.n = 0;
    this.port.onmessage = (e) => this.msg(e.data);
  }
  async msg(d) {
    if (d.t === 'wasm') {
      const stub = { wasi_snapshot_preview1: { fd_close: () => 0, fd_write: () => 0, fd_seek: () => 0 }, env: { emscripten_notify_memory_growth: () => {} } };
      const { instance } = await WebAssembly.instantiate(d.bytes, stub);
      this.x = instance.exports; this.x._initialize(); this.x.up_init(sampleRate);
      this.port.postMessage({ t: 'wasm-ok' });
    } else if (d.t === 'add') {
      const x = this.x, n = d.L.length, pl = x.up_alloc(n), pr = x.up_alloc(n);
      new Float32Array(x.memory.buffer, pl, n).set(d.L);
      new Float32Array(x.memory.buffer, pr, n).set(d.R);
      x.up_add(d.kind, d.key, d.layer, d.rr, pl, pr, n, sampleRate);
      x.up_free(pl); x.up_free(pr);
      this.port.postMessage({ t: 'added' });
    } else if (d.t === 'finish') {
      this.x.up_finish(); this.ready = true;
      this.port.postMessage({ t: 'ready', mb: this.x.memory.buffer.byteLength / 1e6 });
    } else if (d.t === 'set') {
      if (this.x) this.x.up_set(...d.v);
    } else if (d.t === 'ev') {
      this.q.push(d);
    } else if (d.t === 'clear') {
      this.q = this.q.filter((e) => !e.at);
    }
  }
  process(_in, outs) {
    const o = outs[0];
    if (!this.ready) return true;
    const x = this.x, now = currentFrame + 128;
    if (this.q.length) {
      const keep = [];
      for (const e of this.q) {
        if (!e.at || e.at <= now) x.up_event(e.type, e.key, e.value); else keep.push(e);
      }
      this.q = keep;
    }
    x.up_render(128);
    const b = x.memory.buffer;
    o[0].set(new Float32Array(b, x.up_left(), 128));
    if (o[1]) o[1].set(new Float32Array(b, x.up_right(), 128));
    if (++this.n % 6 === 0) {
      const g = new Float32Array(b, x.up_glow(), 88).slice();
      const msg = { t: 'glow', g, v: x.up_voices(), p: x.up_pedal() };
      if (this.n % 120 === 0) msg.tr = new Float32Array(x.memory.buffer, x.up_traits(), 176).slice();
      this.port.postMessage(msg);
    }
    return true;
  }
}
registerProcessor('upright', UprightProcessor);
