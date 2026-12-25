// Prism on the audio thread: input 0 is the pad, input 1 the melody that keys it. One Shadow band, up to 4 dB, listening at each melody note and cutting there or at its octave inside the pad.
class PrismPad extends AudioWorkletProcessor {
  constructor() {
    super(); this.x = null; this.want = 440; this.cut = 440; this.on = 1; this.thr = -44; this.n = 0; this.glide = 1 - Math.exp(-128 / (0.02 * sampleRate));
    this.port.onmessage = async ({ data: d }) => {
      if (d.wasm) {
        const stub = { wasi_snapshot_preview1: { fd_close: () => 0, fd_write: () => 0, fd_seek: () => 0, proc_exit: () => {} }, env: { emscripten_notify_memory_growth: () => {} } };
        const { instance } = await WebAssembly.instantiate(d.wasm, stub), x = instance.exports; if (x._initialize) x._initialize(); x.pr_start(sampleRate);
        const at = (p) => new Float32Array(x.memory.buffer, p, 128); this.io = [at(x.pr_io(0)), at(x.pr_io(1))]; this.key = [at(x.pr_key(0)), at(x.pr_key(1))]; this.x = x; this.port.postMessage({ ready: 1 });
      }
      if (d.hz) { this.listen = d.hz; this.want = d.to; this.thr = d.thr; }
      if ('on' in d) this.on = d.on ? 1 : 0;
    };
  }
  process([pad, key], [out]) {
    const x = this.x;
    for (let c = 0; c < 2; c++) { const p = pad[c] || pad[0]; if (!x) { if (p) out[c].set(p); continue; }
      if (p) this.io[c].set(p); else this.io[c].fill(0); const k = key[c] || key[0]; if (k) this.key[c].set(k); else this.key[c].fill(0); }
    if (!x) return true;
    this.cut *= (this.want / this.cut) ** this.glide;                  // the dip slides to a new pitch, so it never clicks
    x.pr_set(this.on, this.listen || this.want, this.cut, 1, -4, this.thr, 25, 700); x.pr_run();
    out[0].set(this.io[0]); out[1].set(this.io[1]);
    if (++this.n % 6 === 0) this.port.postMessage({ db: x.pr_db(), hz: this.cut, level: x.pr_level() });
    return true;
  }
}
registerProcessor('prism-pad', PrismPad);
