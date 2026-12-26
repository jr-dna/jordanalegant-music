// tour.js — the guided tour: a recording of the plugin, with its sound on and off as two recordings that run in step.
// The sound is the clock; the picture follows it.
import { el, bytes, choice } from './demo.js';

const T = await (await fetch('tour.json')).json(), video = el('film'), button = el('t-play'), note = el('t-note');
let ctx = null, bufs = null, gains = null, nodes = [], at = 0, began = 0, playing = false, turn = 0, on = true, chapter = -1, row = -1;

const now = () => playing ? Math.min(T.seconds, Math.max(at, at + ctx.currentTime - began)) : at;
const heardNow = () => Math.max(0, now() - (playing ? ctx.outputLatency || ctx.baseLatency || 0 : 0));

function state(s) {
  button.dataset.state = s; button.lastElementChild.textContent = { loading: 'Loading', playing: 'Pause', paused: at > 0 ? 'Resume' : 'Play the tour' }[s];
  button.setAttribute('aria-label', button.lastElementChild.textContent); el('film-box').dataset.state = s;
}
function open() {
  if (navigator.audioSession) navigator.audioSession.type = 'playback';
  ctx = window.early?.ctx || new (window.AudioContext || window.webkitAudioContext)();
  ctx.onstatechange = () => { if (playing && ctx.state !== 'running') pause(); };     // a phone call, or another app
  gains = [0, 1].map(() => { const g = ctx.createGain(); g.connect(ctx.destination); return g; }); mix(0);
}
function mix(ramp = 0.02) { gains?.forEach((g, i) => { const v = (i === 0) === on ? 1 : 0; g.gain.cancelScheduledValues(ctx.currentTime); ramp ? g.gain.setTargetAtTime(v, ctx.currentTime, ramp / 3) : g.gain.value = v; }); }
const load = () => bufs ??= Promise.all((T.single ? ['tour-on.mp3'] : ['tour-on.mp3', 'tour-off.mp3']).map(async (n) => ctx.decodeAudioData(await bytes(n)))).catch((e) => { bufs = null; throw e; });
function quiet() { nodes.forEach((n) => { n.onended = null; n.stop(); }); nodes = []; }

async function play(from = at) {
  const mine = ++turn; quiet(); playing = false; at = from >= T.seconds - 0.05 ? 0 : from; note.textContent = ''; state('loading'); show();
  document.dispatchEvent(new CustomEvent('sounding', { detail: 'tour' }));
  try {
    if (!ctx) open();
    const going = ctx.resume(); video.currentTime = at;
    video.play().catch(() => {});                                                    // (asked for inside the press, which phones insist on)
    const two = await load(); await going;
    if (mine !== turn) return;
    began = ctx.currentTime + 0.06; video.currentTime = at;
    nodes = two.map((b, i) => { const s = ctx.createBufferSource(); s.buffer = b; s.connect(gains[i]); s.start(began, at); return s; });
    playing = true; state('playing'); requestAnimationFrame(frame);
  } catch (e) { if (mine !== turn) return; console.error(e); video.pause(); state('paused'); note.textContent = 'The tour didn\u2019t load. Check the connection, then press Play again.'; }
}
function pause() { if (playing) at = now(); turn++; playing = false; quiet(); video.pause(); video.playbackRate = 1; state('paused'); show(); }

let last = 0;
function frame(t) {
  if (!playing) return;
  if (now() >= T.seconds - 0.02) { pause(); at = 0; state('paused'); button.lastElementChild.textContent = 'Play again'; return show(true); }
  requestAnimationFrame(frame); show();
  if (t - last > 200 && !video.seeking) {                                            // keep the picture with the sound
    last = t; const off = video.currentTime - heardNow();
    if (video.paused) video.play().catch(() => {});
    if (Math.abs(off) > 0.4) { video.currentTime = heardNow() + 0.05; video.playbackRate = 1; } else video.playbackRate = Math.abs(off) < 0.03 ? 1 : 1 - Math.max(-0.12, Math.min(0.12, off));
  }
}
const list = el('chapters'), chapters = T.chapters.map((c, i) => {
  const li = document.createElement('li'), b = document.createElement('button'), n = document.createElement('span'), bar = document.createElement('i'), to = (T.chapters[i + 1] || { at: T.seconds }).at;
  b.type = 'button'; n.textContent = c.title; const time = document.createElement('small'); time.textContent = `${Math.floor(c.at / 60)}:${String(Math.floor(c.at % 60)).padStart(2, '0')}`;
  b.append(n, time, bar); b.onclick = () => play(c.at); li.append(b); list.append(li); return { ...c, to, b, bar };
});
function show(ended) {
  const t = heardNow(); let c = 0, r = 0;
  while (c + 1 < chapters.length && chapters[c + 1].at <= t + 0.02) c++;
  while (r + 1 < T.keys.length && T.keys[r + 1][0] <= t) r++;
  chapters.forEach((k, i) => { k.bar.style.transform = `scaleX(${ended ? 1 : Math.max(0, Math.min(1, (t - k.at) / (k.to - k.at)))})`; });
  if (ended) return;
  if (c !== chapter) { chapter = c; el('say').textContent = chapters[c].say; chapters.forEach((k, i) => i === c ? k.b.setAttribute('aria-current', 'true') : k.b.removeAttribute('aria-current')); }
  if (r !== row) { row = r; el('what').textContent = T.keys[r][1]; el('value').textContent = T.keys[r][2]; }
}
button.onclick = () => playing || button.dataset.state === 'loading' ? pause() : play();
el('film-box').onclick = (e) => { if (e.target !== button) button.click(); };
if (T.single) el('t-on').hidden = true;                                              // (an instrument has no "off")
else choice(el('t-on'), [[true, el('t-on').dataset.name + ' on'], [false, 'Off']], true, (v) => { on = v; if (ctx) mix(); });
document.addEventListener('sounding', (e) => { if (e.detail !== 'tour' && (playing || button.dataset.state === 'loading')) pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && playing) pause(); });
state('paused'); show();
if (window.early?.play) play();                                                      // (Play was pressed while this was loading)
window.tour = { now, play, pause, video, get ctx() { return ctx; }, get gains() { return gains; } };
