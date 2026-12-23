// designer.js — works out a tank whenever it changes, off to the side, as the plugin's own second thread does.
import { wasm } from './demo.js';
let x, ready, rate;
onmessage = async (e) => {
  const m = e.data;
  if (m.wasm) {
    ready = (async () => { x = await wasm(m.wasm); put(m.tank); x.c_settings(...m.settings); x.c_start(rate = m.rate, 0); })();
    await ready; return tell();
  }
  await ready;
  if (m.settings) x.c_settings(...m.settings);
  if (m.tank) { put(m.tank); x.c_setTank(); }
  if (m.rate && m.rate !== rate) x.c_start(rate = m.rate, 0);      // a design belongs to one sample rate
  tell();
};
function put(t) { new Float64Array(x.memory.buffer, x.c_tank(), t.length).set(t); }
function tell() {
  const p = x.cd_design(), plan = p ? x.memory.buffer.slice(p, p + x.cd_planSize()) : null;
  const readout = Array.from(new Float32Array(x.memory.buffer, x.cd_readout(), 13));
  const q = x.cd_paths(), paths = new Float64Array(x.memory.buffer, q, x.cd_pathsLen()).slice();
  postMessage({ plan, rate, readout, paths }, plan ? [plan, paths.buffer] : [paths.buffer]);
}
