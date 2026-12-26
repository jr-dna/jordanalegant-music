// showme.js — "Show me": the demo plays itself for half a minute. A script moves the real controls and says what it's doing.
// Touch any control and it stops there, with everything left where it is.
//   parts() gives { seconds, parts }, where parts is [{ at, say, see, act(), drag: { at, take, from(), to() }, turn: { at, take, set(u) } }]   times in seconds; see: something to keep on the screen; a part's drags and turns count from its own start
import { el } from './demo.js';

const ease = (u) => u * u * (3 - 2 * u), list = (v) => (v ? [].concat(v) : []);
export function showMe({ button, player, canvas, pointer, start, stopped, parts: script }) {
  const label = button.lastElementChild, step = el('step'), hint = el('hint'), hand = el('hand');
  let run = null, parts = [], seconds = 0;
  const say = (t) => { step.textContent = t; step.hidden = !t; hint.hidden = !!t; };
  const state = (s) => { button.dataset.state = s; label.textContent = s === 'showing' ? 'Take over' : s === 'loading' ? 'Loading' : 'Show me'; };
  const lift = () => { if (run && run.held) { pointer('up', ...run.held); run.held = null; } hand.classList.remove('down'); };

  function stop() { if (!run) return; lift(); run = null; hand.hidden = true; say(''); state('stopped'); if (stopped) stopped(); }
  async function go() {
    const mine = run = { part: -1, done: new Set(), held: null };
    ({ parts, seconds } = script()); state('loading'); start(); await player.play();
    if (run !== mine) return;
    if (!player.playing) return stop();                                   // (the note under the buttons says why)
    state('showing'); mine.zero = player.context.currentTime; mine.turn = player.turn;
    see(step.parentElement);
    const frame = () => {
      if (run !== mine) return;
      if (!player.playing || player.turn !== mine.turn) return stop();
      const t = player.context.currentTime - mine.zero;
      if (t >= seconds) return stop();
      while (mine.part + 1 < parts.length && parts[mine.part + 1].at <= t) { finish(mine); const p = parts[++mine.part]; if (p.act) p.act(); mine.turn = player.turn; say(p.say); see(p.see); }
      if (mine.part >= 0) move(mine, t - parts[mine.part].at);
      requestAnimationFrame(frame);
    };
    frame();
  }
  function move(r, t) {
    const p = parts[r.part];
    for (const m of [...list(p.turn), ...list(p.drag)]) {
      if (t < m.at || r.done.has(m)) continue;
      const u = Math.min(1, (t - m.at) / m.take);
      if (m.set) m.set(ease(u));
      else {
        if (!m.a) {
          m.a = m.from(); m.b = m.to(m.a); r.held = m.a; hand.hidden = false; place(m.a); hand.classList.add('down'); pointer('down', ...m.a);
        }
        const at = m.a.map((v, i) => v + (m.b[i] - v) * ease(u)); r.held = at; place(at); pointer('drag', ...at);
      }
      if (u === 1) { r.done.add(m); if (!m.set) { lift(); hand.hidden = true; delete m.a; } }
    }
  }
  const see = (e) => {
    const below = e ? e.getBoundingClientRect().bottom + 8 - innerHeight : 0;
    if (below > 0) scrollBy({ top: below, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  const place = ([x, y]) => { hand.style.transform = `translate(${x}px,${y}px)`; };
  function finish(r) { lift(); hand.hidden = true; for (const p of parts) for (const m of list(p.drag)) delete m.a; }

  button.onclick = () => (run ? stop() : go());
  // anything the visitor touches is theirs from that moment. (Scrolling the page is not touching.)
  const theirs = (e) => { if (run && e.isTrusted && !button.contains(e.target)) stop(); };
  canvas.addEventListener('pointerdown', theirs, true);
  for (const what of ['click', 'input', 'keydown']) canvas.closest('main').addEventListener(what, (e) => { if (e.target.closest('button,input,select,label,canvas') && !(what === 'keydown' && /^(Tab|Shift|Control|Alt|Meta)$/.test(e.key))) theirs(e); }, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden && run) { stop(); player.stop(); } });
  say(''); state('stopped');
  return { stop, get showing() { return !!run; } };
}
