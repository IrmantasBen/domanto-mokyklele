// Garsas: iš anksto sugeneruotos lietuviškos frazės (audio/pack.bin), tėvų įrašai ir sintezuoti efektai.
import { pick } from './data.js';

let ctx = null;
let phrases = {};
let index = null;
let pack = null;
let extraReady = Promise.resolve();   // viktorinos ir juokelių balsai kraunami fone
let textsReady = Promise.resolve();   // tik jų tekstai (įkeliami daug greičiau)
const decoded = new Map();
const MAX_DECODED = 150;              // iškoduotas garsas užima daug atminties – laikom tik paskutines frazes
let current = null;          // groja dabar: { src, resolve }
let seq = 0;                 // sekos numeris – naujas say() nutraukia seną
let recordings = [];         // tėvų įrašyti pagyrimai (AudioBuffer)
let ltVoice = null;
let captionEl = null;
let speakingListeners = new Set();
let phraseListeners = new Set();

export function audioCtx() {
  if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
  return ctx;
}

// Naršyklė garsą leidžia tik po palietimo, o grįžus į programėlę gali būti jį pristabdžiusi
['pointerup', 'touchend', 'click'].forEach(ev =>
  addEventListener(ev, () => { if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); }, { capture: true, passive: true }));

export async function initAudio() {
  phrases = await fetch('data/phrases.json').then(r => r.json());
  try {
    const [idx, buf] = await Promise.all([
      fetch('audio/index.json').then(r => { if (!r.ok) throw 0; return r.json(); }),
      fetch('audio/pack.bin').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }),
    ]);
    index = idx; pack = buf;
  } catch { index = null; pack = null; }
  if ('speechSynthesis' in window) {
    const findLt = () => { ltVoice = speechSynthesis.getVoices().find(v => /^lt[-_]/i.test(v.lang)) || null; };
    findLt();
    speechSynthesis.addEventListener?.('voiceschanged', findLt);
  }
}

// Antras balsų paketas (didesnis): netrukdo žaidimui pasileisti
export function loadExtra() {
  textsReady = (async () => {
    try { phrases = { ...await fetch('data/phrases-extra.json').then(r => r.json()), ...phrases }; } catch {}
  })();
  extraReady = (async () => {
    await textsReady;
    try {
      const [idx, buf] = await Promise.all([
        fetch('audio/extra.json').then(r => { if (!r.ok) throw 0; return r.json(); }),
        fetch('audio/extra.bin').then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }),
      ]);
      const add = {};
      for (const id in idx) add[id] = [...idx[id], buf];
      index = { ...add, ...(index || {}) };
    } catch {}
  })();
  return extraReady;
}

export const ready = () => extraReady;     // kai įkelti ir antro paketo tekstai bei balsai
export const texts = () => textsReady;     // kai galima rodyti antro paketo tekstus

export function hasVoicePack() { return !!index; }
export function hasVoice(id) { return !!(index && index[id]); }
export function phraseText(id) { return phrases[id] || ''; }
export function setCaptionElement(el) { captionEl = el; }
export function onSpeaking(fn) { speakingListeners.add(fn); return () => speakingListeners.delete(fn); }
function emitSpeaking(on) { speakingListeners.forEach(f => f(on)); if (!on) emitPhrase(null); }
// Praneša, kuri frazė pradedama sakyti (null – baigta)
export function onPhrase(fn) { phraseListeners.add(fn); return () => phraseListeners.delete(fn); }
function emitPhrase(id) { phraseListeners.forEach(f => f(id)); }

export function unlockAudio() {
  const c = audioCtx();
  if (c.state !== 'running') c.resume();
  // tylus "buferis" iOS/Android atrakinimui
  const b = c.createBuffer(1, 1, 22050), s = c.createBufferSource();
  s.buffer = b; s.connect(c.destination); s.start(0);
}

// Randa, kur frazėje prasideda ir baigiasi garsas (generatorius palieka tylos)
function trim(buf) {
  const d = buf.getChannelData(0), sr = buf.sampleRate;
  let a = 0, b = d.length - 1;
  while (a < b && Math.abs(d[a]) < 0.012) a++;
  while (b > a && Math.abs(d[b]) < 0.006) b--;
  if (a < b) { buf.from = Math.max(0, a / sr - 0.05); buf.len = Math.min(buf.duration, b / sr + 0.12) - buf.from; }
  return buf;
}

async function getBuffer(id) {
  if (decoded.has(id)) { const hit = decoded.get(id); decoded.delete(id); decoded.set(id, hit); return hit; }
  if (!index || !index[id]) return null;
  const [off, len, src = pack] = index[id];
  const p = audioCtx().decodeAudioData(src.slice(off, off + len)).then(trim).catch(() => null);
  decoded.set(id, p);
  if (decoded.size > MAX_DECODED) decoded.delete(decoded.keys().next().value);
  return p;
}

// Iš anksto dekoduoja frazes (kad žaidime nebūtų pauzių)
export function preload(ids) { ids.forEach(id => getBuffer(id)); }

function playBuffer(buf, token) {
  return new Promise(resolve => {
    if (token !== seq) return resolve();
    const c = audioCtx();
    const src = c.createBufferSource();
    src.buffer = buf;
    src.connect(c.destination);
    current = { src, resolve };
    const done = () => { clearTimeout(guard); if (current && current.src === src) current = null; resolve(); };
    // jei garsas pristabdytas, 'ended' neateitų ir žaidimas užstrigtų
    const guard = setTimeout(() => { try { src.stop(); } catch {} done(); }, buf.duration * 1000 + 1500);
    src.onended = done;
    if (c.state !== 'running') c.resume().catch(() => {});
    src.start(0, buf.from || 0, buf.len || buf.duration);
  });
}

function speakFallback(text, token) {
  return new Promise(resolve => {
    if (token !== seq) return resolve();
    if (ltVoice && 'speechSynthesis' in window) {
      const u = new SpeechSynthesisUtterance(text);
      u.voice = ltVoice; u.lang = ltVoice.lang; u.rate = 0.9;
      u.onend = u.onerror = () => resolve();
      current = { resolve, synth: true };
      speechSynthesis.speak(u);
    } else {
      // nėra balso – tik užrašas, palaukiam tiek, kiek truktų pasakyti
      const t = setTimeout(resolve, Math.min(3500, 600 + text.length * 55));
      current = { resolve, timer: t };
    }
  });
}

function showCaption(text) {
  if (!captionEl) return;
  if (text) { captionEl.textContent = text; captionEl.classList.add('show'); }
  else captionEl.classList.remove('show');
}

export function stop() {
  seq++;
  if (current) {
    try { current.src?.stop(); } catch {}
    if (current.synth) speechSynthesis.cancel();
    if (current.timer) clearTimeout(current.timer);
    const r = current.resolve; current = null; r?.();
  }
  showCaption('');
  emitSpeaking(false);
}

// Pasako vieną ar kelias frazes iš eilės. Grąžina Promise, kai baigia (arba nutraukiama).
export async function say(...ids) {
  stop();
  const token = seq;
  const list = ids.flat().filter(Boolean);
  emitSpeaking(true);
  for (const id of list) {
    if (token !== seq) return;
    if (id instanceof AudioBuffer) { showCaption(''); await playBuffer(id, token); continue; }
    if (!hasVoice(id)) { await extraReady; if (token !== seq) return; }
    const text = phrases[id];
    if (!text) console.warn('Nėra frazės:', id);
    showCaption(text || '');
    emitPhrase(id);
    const buf = await getBuffer(id);
    if (token !== seq) return;
    if (buf) await playBuffer(buf, token);
    else if (text) await speakFallback(text, token);
  }
  if (token === seq) { showCaption(''); emitSpeaking(false); }
}

// ---- pagyrimai ----
export function setRecordings(bufs) { recordings = bufs; }
let okCount = 0;
export function praiseId() {
  okCount++;
  if (recordings.length && Math.random() < 0.35) return pick(recordings);
  if (okCount % 3 === 0) return 'okd:' + (1 + Math.floor(Math.random() * 4));
  return 'ok:' + (1 + Math.floor(Math.random() * 8));
}
export const tryAgainId = () => 'no:' + (1 + Math.floor(Math.random() * 4));
export const endId = () => 'end:' + (1 + Math.floor(Math.random() * 3));

// ---- efektai (sintezuoti, be failų) ----
function tone(freq, start, dur, type = 'sine', vol = 0.18, slideTo = null) {
  const c = audioCtx(), t = c.currentTime + start;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(c.destination);
  o.start(t); o.stop(t + dur + 0.05);
}
export const sfx = {
  note(freq, dur = 0.38) { tone(freq, 0, dur, 'triangle', 0.24); tone(freq * 2, 0, dur * 0.6, 'sine', 0.07); },
  tap() { tone(660, 0, 0.08, 'triangle', 0.12); },
  pop() { tone(500, 0, 0.12, 'sine', 0.22, 1200); },
  good() { tone(784, 0, 0.12, 'triangle'); tone(1047, 0.1, 0.2, 'triangle'); },
  laugh() { [0, 1, 2, 3, 4].forEach(i => tone(560 - i * 32, i * 0.14, 0.1, 'triangle', 0.16, 400 - i * 24)); },
  bad() { tone(220, 0, 0.18, 'sawtooth', 0.06, 160); },
  flip() { tone(900, 0, 0.06, 'triangle', 0.1, 600); },
  count(n = 0) { tone(440 * Math.pow(2, Math.min(n, 20) / 12), 0, 0.15, 'triangle', 0.14); },
  sparkle() { [1319, 1568, 2093, 2637].forEach((f, i) => tone(f, i * 0.06, 0.18, 'sine', 0.08)); },
  tada() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, i === 3 ? 0.5 : 0.16, 'triangle', 0.16)); },
  snap() { tone(1200, 0, 0.05, 'square', 0.06); tone(1800, 0.04, 0.08, 'triangle', 0.08); },
  bell() { [988, 1319].forEach((f, i) => tone(f, i * 0.16, 0.5, 'sine', 0.14)); },
  // vedlių „balsai“ pasirinkimo lange
  giliukas() { [1319, 1568, 2093].forEach((f, i) => tone(f, i * 0.07, 0.16, 'sine', 0.1)); },
  robotas() { [880, 660, 990, 740].forEach((f, i) => tone(f, i * 0.11, 0.09, 'square', 0.05)); },
  dinozauras() { tone(170, 0, 0.55, 'sawtooth', 0.12, 70); tone(120, 0.05, 0.5, 'square', 0.05, 55); },
  masinyte() { [0, 0.22].forEach(t => { tone(440, t, 0.15, 'square', 0.06); tone(554, t, 0.15, 'square', 0.05); }); },
  suniukas() { [0, 0.24].forEach(t => tone(620, t, 0.13, 'sawtooth', 0.1, 260)); },
  kaciukas() { tone(620, 0, 0.22, 'triangle', 0.14, 980); tone(980, 0.2, 0.34, 'triangle', 0.14, 520); },
};
