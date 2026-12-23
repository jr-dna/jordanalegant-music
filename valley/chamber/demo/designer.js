// designer.js — works out Tank's reverb as Decay moves, off to the side and in small steps, as the plugin's own timer does.
import { wasm } from './demo.js';
let x, ready, decay = null, going = 0;
const step = () => {
  const p = x.cd_design(decay);
  if (!p) { clearInterval(going); going = 0; return; }
  const plan = x.memory.buffer.slice(p, p + x.cd_planSize()); postMessage({ plan }, [plan]);
};
onmessage = async ({ data: m }) => {
  if (m.wasm) ready = wasm(m.wasm).then((e) => { x = e; });
  await ready;
  if (m.start !== undefined) x.cd_start(m.start);          // (the audio thread made its own first design, for this Decay)
  if (m.decay !== undefined) { decay = m.decay; if (!going) going = setInterval(step, 33); }
};
