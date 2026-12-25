// The piano, its samples and Prism are sealed to this site. This opens them (lock.wasm) as they arrive.
window.unlock = (() => {
  const stub = { wasi_snapshot_preview1: new Proxy({}, { get: () => () => 0 }), env: { emscripten_notify_memory_growth() {} } };
  const lock = fetch('lock.wasm').then((r) => r.arrayBuffer()).then((b) => WebAssembly.instantiate(b, stub)).then(({ instance: { exports: x } }) => {
    if (x._initialize) x._initialize(); new Uint8Array(x.memory.buffer, x.l_host(), 128).set(new TextEncoder().encode(location.hostname.slice(0, 120) + '\0')); return x; });
  let line = Promise.resolve();
  return (file) => { const turn = line.then(async () => { const x = await lock, n = file.byteLength;
      new Uint8Array(x.memory.buffer, x.l_buf(n), n).set(new Uint8Array(file)); const got = x.l_open();
      if (!got) throw new Error('This page plays on jordanalegant.music only.'); return new Uint8Array(x.memory.buffer, x.l_data(), got).slice().buffer; });
    line = turn.catch(() => {}); return turn; };
})();
