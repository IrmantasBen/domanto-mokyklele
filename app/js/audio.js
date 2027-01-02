// Garsas: iš anksto sugeneruotos lietuviškos frazės (audio/pack.bin), tėvų įrašai ir sintezuoti efektai.
import { pick } from './data.js';
import { WRAPS } from './opus.js';

let ctx = null;
let phrases = {};
let index = null;
let pack = null;
let extraReady = Promise.resolve();   // viktorinos ir juokelių balsai kraunami fone
let textsReady = Promise.resolve();   // tik jų tekstai (įkeliami daug greičiau)
const decoded = new Map();
const IOS = /iP(ad|hone|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const MAX_DECODED = IOS ? 70 : 150;   // iškoduotas garsas užima daug atminties – laikom tik paskutines frazes (iOS jos duoda mažiau)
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
function wake() { try { if (ctx && ctx.state !== 'running') ctx.resume()?.catch(() => {}); } catch {} }
['pointerup', 'touchend', 'click'].forEach(ev => addEventListener(ev, wake, { capture: true, passive: true }));
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') wake(); });

// Žaidimas niekada nelaukia garso be galo: jei per ms nesulaukiama – tęsiama be jo (anksčiau mygtukai tada „užstrigdavo“)
const LATE = Symbol('late');
const within = (p, ms) => new Promise(r => { const t = setTimeout(r, ms, LATE); Promise.resolve(p).then(v => { clearTimeout(t); r(v); }, () => { clearTimeout(t); r(null); }); });
let stuck = 0;                        // kiek kartų iš eilės garso nesulaukta – tada laukiama trumpiau
// Garso sistema nustojo veikti (pasitaiko iOS po skambučio ar kitos programėlės): kuriama nauja, ją pažadina kitas palietimas
function renew() {
  const old = ctx; ctx = null;
  try { old?.close()?.catch(() => {}); } catch {}
  try { audioCtx(); wake(); } catch {}
}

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
    await Promise.all(['extra', 'more'].map(async n => { try { phrases = { ...await fetch(`data/phrases-${n}.json`).then(r => r.json()), ...phrases }; } catch {} }));
  })();
  // extra – iki 1.16.0 sukurtos frazės (65 MB), more – vėlesnės: atskirai, kad atnaujinant nereikėtų iš naujo siųsti didžiojo failo
  extraReady = (async () => {
    await textsReady;
    await Promise.all(['extra', 'more'].map(async n => {
      try {
        const [idx, buf] = await Promise.all([
          fetch(`audio/${n}.json`).then(r => { if (!r.ok) throw 0; return r.json(); }),
          fetch(`audio/${n}.bin`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }),
        ]);
        const add = {};
        for (const id in idx) add[id] = [...idx[id], buf];
        index = { ...add, ...(index || {}) };
      } catch {}
    }));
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
  try {
    const c = audioCtx();
    wake();
    // tylus "buferis" iOS/Android atrakinimui
    const b = c.createBuffer(1, 1, 22050), s = c.createBufferSource();
    s.buffer = b; s.connect(c.destination); s.start(0);
  } catch (e) { console.warn('Garsas neįsijungė:', e); }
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

// Iššifruoja garso failą (seniau naršyklės rezultatą grąžindavo tik per funkcijas, todėl priimami abu būdai)
export const decodeData = ab => new Promise((ok, no) => { audioCtx().decodeAudioData(ab, ok, no)?.then(ok, no); });
// Tėvų balso įrašas (Blob) -> garsas, kurį priima say()
export const decode = async blob => trim(await decodeData(await blob.arrayBuffer()));

// Balso įrašas: jei įrenginys Ogg neatidaro (senesnė iOS), bandoma kita „dėžutė“ (js/opus.js); tikusi įsimenama
let wraps = ['ogg', 'webm', 'caf'];
async function decodeClip(ab) {
  let err;
  for (const w of [...wraps]) {
    try {
      const buf = await decodeData(w === 'ogg' ? ab.slice(0) : WRAPS[w](ab));
      if (wraps[0] !== w) wraps = [w, ...wraps.filter(x => x !== w)];
      return buf;
    } catch (e) { err = e; }
  }
  throw err;
}
export const voiceFormat = () => wraps[0];
export const clip = id => getBuffer(id);
export function setVoiceFormats(list) { wraps = list; decoded.clear(); }      // bandymams

function getBuffer(id) {
  if (decoded.has(id)) { const hit = decoded.get(id); decoded.delete(id); decoded.set(id, hit); return hit; }
  if (!index || !index[id]) return null;
  const [off, len, src = pack] = index[id];
  const p = decodeClip(src.slice(off, off + len)).then(trim).catch(() => { if (decoded.get(id) === p) decoded.delete(id); return null; });
  decoded.set(id, p);
  if (decoded.size > MAX_DECODED) decoded.delete(decoded.keys().next().value);
  return p;
}

// Iš anksto dekoduoja frazes (kad žaidime nebūtų pauzių)
export function preload(ids) { ids.forEach(id => getBuffer(id)); }

function playBuffer(buf, token) {
  return new Promise(resolve => {
    if (token !== seq) return resolve();
    const len = buf.len || buf.duration;
    let c, src, guard, check, t0;
    const done = () => { clearTimeout(guard); clearTimeout(check); if (current && current.src === src) current = null; resolve(); };
    const quit = () => { try { src.stop(); } catch {} done(); };
    try {
      c = audioCtx(); src = c.createBufferSource();
      src.buffer = buf;
      src.connect(c.destination);
      current = { src, resolve: done };
      src.onended = done;
      wake();
      src.start(0, buf.from || 0, len);
      t0 = c.currentTime;
    } catch (e) { console.warn('Garsas nesuskambo:', e); renew(); guard = setTimeout(done, Math.min(1600, len * 1000)); current = { resolve: done }; return; }
    // jei garsas pristabdytas, 'ended' neateitų ir žaidimas užstrigtų
    guard = setTimeout(quit, len * 1000 + 1200);
    // garso laikrodis stovi – nelaukiama visos frazės, tik tiek, kad vaikas pamatytų užrašą
    check = setTimeout(() => {
      if (c.currentTime > t0) return;
      const dead = c.state === 'running';
      clearTimeout(guard); guard = setTimeout(() => { if (c.currentTime > t0) { guard = setTimeout(quit, len * 1000 + 400); return; } quit(); if (dead) renew(); }, Math.min(1300, len * 700));
    }, 700);
  });
}

// quick – balsas turėjo būti, bet nesuskambo: užrašas rodomas trumpiau, kad vaikas nelauktų
function speakFallback(text, token, quick) {
  return new Promise(resolve => {
    if (token !== seq) return resolve();
    if (ltVoice && 'speechSynthesis' in window) {
      const u = new SpeechSynthesisUtterance(text);
      u.voice = ltVoice; u.lang = ltVoice.lang; u.rate = 0.9;
      const t = setTimeout(resolve, 2500 + text.length * 110);          // jei telefonas nepraneštų, kad baigė
      u.onend = u.onerror = () => { clearTimeout(t); resolve(); };
      current = { resolve, synth: true, timer: t };
      speechSynthesis.speak(u);
    } else {
      // nėra balso – tik užrašas, palaukiam tiek, kiek truktų pasakyti
      const t = setTimeout(resolve, Math.min(quick ? 1500 : 3500, 600 + text.length * 55));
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

let packLate = false;
// Pasako vieną ar kelias frazes iš eilės. Grąžina Promise, kai baigia (arba nutraukiama).
export async function say(...ids) {
  stop();
  const token = seq;
  const list = ids.flat().filter(Boolean);
  emitSpeaking(true);
  for (const id of list) {
    if (token !== seq) return;
    if (id instanceof AudioBuffer) { showCaption(id.caption || ''); emitPhrase(id); await playBuffer(id, token); continue; }
    if (!hasVoice(id)) {                                                // didysis paketas dar kraunamas – šiek tiek palaukiama, o paskui tik užrašas
      packLate = await within(extraReady, packLate ? 250 : 3000) === LATE;
      if (token !== seq) return;
    }
    const text = phrases[id];
    if (!text) console.warn('Nėra frazės:', id);
    showCaption(text || '');
    emitPhrase(id);
    let buf = await within(getBuffer(id), stuck ? 600 : 2000);
    if (buf === LATE) { buf = null; decoded.delete(id); if (++stuck === 2) renew(); } else if (buf) stuck = 0;
    if (token !== seq) return;
    if (buf) await playBuffer(buf, token);
    else if (text) await speakFallback(text, token, packLate || hasVoice(id));
  }
  if (token === seq) { showCaption(''); emitSpeaking(false); }
}

// ---- tėvų įrašyti pagyrimai (kada kuris pagyrimas skamba – js/praise.js) ----
export function setRecordings(bufs) { recordings = bufs; }
export const getRecordings = () => recordings;

// ---- efektai (sintezuoti, be failų) ----
// Efektas niekada negali sustabdyti žaidimo: sugedus garsui tiesiog nutylima
const quiet = fn => (...a) => { try { fn(...a); } catch (e) { if (!quiet.told) { quiet.told = true; console.warn('Efektas nesuskambo:', e); } } };
const tone = quiet((freq, start, dur, type = 'sine', vol = 0.18, slideTo = null) => {
  const c = audioCtx(), t = c.currentTime + start;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(c.destination);
  o.start(t); o.stop(t + dur + 0.05);
});
let noise = null;
const hiss = quiet((start, dur, type, freq, vol) => {
  const c = audioCtx(), t = c.currentTime + start, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
  if (!noise) { noise = c.createBuffer(1, c.sampleRate * 1.5, c.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
  s.buffer = noise; f.type = type; f.frequency.value = freq;
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(c.destination);
  s.start(t); s.stop(t + dur + 0.02);
});
// Muzikos studijos instrumentai
const DRUMS = {
  kick() { tone(150, 0, 0.26, 'sine', 0.6, 46); tone(900, 0, 0.02, 'triangle', 0.1); },
  snare() { hiss(0, 0.17, 'bandpass', 1900, 0.4); tone(230, 0, 0.1, 'triangle', 0.2, 150); },
  hat() { hiss(0, 0.06, 'highpass', 7500, 0.22); },
  clap() { [0, 0.018, 0.04].forEach(t => hiss(t, t ? 0.1 : 0.03, 'bandpass', 1300, 0.4)); },
  tomhi() { tone(290, 0, 0.3, 'sine', 0.42, 170); },
  tomlo() { tone(170, 0, 0.4, 'sine', 0.5, 90); },
  cymbal() { hiss(0, 1.2, 'highpass', 5200, 0.26); tone(5400, 0, 0.5, 'square', 0.012); },
  cow() { tone(587, 0, 0.2, 'square', 0.07); tone(845, 0, 0.2, 'square', 0.07); },
};
export const drum = name => DRUMS[name]();
const VOICES = {
  piano(f, d) { tone(f, 0, d, 'triangle', 0.3); tone(f * 2, 0, d * 0.6, 'sine', 0.09); tone(f * 3, 0, d * 0.25, 'sine', 0.04); },
  bells(f, d) { tone(f * 2, 0, d * 1.6, 'sine', 0.2); tone(f * 6, 0, d * 0.4, 'sine', 0.05); tone(f * 10.8, 0, 0.12, 'sine', 0.03); },
  robot(f, d) { tone(f, 0, d * 0.8, 'square', 0.07); tone(f * 1.006, 0, d * 0.8, 'square', 0.06); },
  cat(f, d) { tone(f * 0.94, 0, d * 0.45, 'sawtooth', 0.07, f * 1.12); tone(f * 1.12, d * 0.36, d * 0.7, 'triangle', 0.2, f * 0.86); },
};
export const INSTRUMENTS = Object.keys(VOICES);
export const playNote = (inst, freq, dur = 0.7) => VOICES[inst](freq, dur);

// Plojimai: daug trumpų pliaukštelėjimų, kurie pamažu nutyla
function clapping(start, sec, vol) { for (let t = 0; t < sec; t += 0.035 + Math.random() * 0.05) hiss(start + t, 0.05, 'bandpass', 1000 + Math.random() * 1100, vol * (1 - 0.7 * t / sec)); }
// Teisingo atsakymo garsiukai – kaskart kitoks
const GOOD = [
  () => { tone(784, 0, 0.12, 'triangle'); tone(1047, 0.1, 0.2, 'triangle'); },
  () => [659, 784, 1047].forEach((f, i) => tone(f, i * 0.08, i === 2 ? 0.24 : 0.1, 'triangle', 0.16)),
  () => { tone(1047, 0, 0.3, 'sine', 0.15); tone(1568, 0.09, 0.42, 'sine', 0.13); tone(3136, 0.09, 0.16, 'sine', 0.03); },
  () => { tone(420, 0, 0.12, 'sine', 0.2, 1050); tone(1319, 0.13, 0.22, 'triangle', 0.13); },
  () => [523, 659, 784, 1047].forEach((f, i) => { tone(f, i * 0.055, 0.14, 'sine', 0.2); tone(f * 4, i * 0.055, 0.04, 'sine', 0.03); }),
  () => { [784, 988].forEach(f => tone(f, 0, 0.1, 'square', 0.035)); [1047, 1319].forEach(f => tone(f, 0.11, 0.24, 'square', 0.035)); },
];
// Raundo pabaigos fanfaros
const TADA = [
  () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.11, i === 3 ? 0.5 : 0.16, 'triangle', 0.16)),
  () => { [[523, 0, 0.1], [523, 0.13, 0.1], [523, 0.26, 0.1], [698, 0.39, 0.22], [784, 0.6, 0.55]].forEach(([f, t, d]) => { tone(f, t, d, 'triangle', 0.15); tone(f * 1.25, t, d, 'triangle', 0.08); }); },
  () => { [523, 587, 659, 784, 880, 1047, 1175, 1319].forEach((f, i) => tone(f, i * 0.05, 0.22, 'sine', 0.12)); [1047, 1319, 1568].forEach(f => tone(f, 0.45, 0.7, 'triangle', 0.08)); },
];
export const sfx = {
  note(freq, dur = 0.38) { tone(freq, 0, dur, 'triangle', 0.24); tone(freq * 2, 0, dur * 0.6, 'sine', 0.07); },
  tap() { tone(660, 0, 0.08, 'triangle', 0.12); },
  pop() { tone(500, 0, 0.12, 'sine', 0.22, 1200); },
  good() { pick(GOOD)(); },
  // teisingų atsakymų serija: kylanti melodija ir plojimai
  cheer() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.07, i === 4 ? 0.4 : 0.12, 'triangle', 0.15)); clapping(0.1, 1.1, 0.14); },
  clapping(sec = 1.6) { clapping(0, sec, 0.16); },
  laugh() { [0, 1, 2, 3, 4].forEach(i => tone(560 - i * 32, i * 0.14, 0.1, 'triangle', 0.16, 400 - i * 24)); },
  bad() { tone(220, 0, 0.18, 'sawtooth', 0.06, 160); },
  flip() { tone(900, 0, 0.06, 'triangle', 0.1, 600); },
  count(n = 0) { tone(440 * Math.pow(2, Math.min(n, 20) / 12), 0, 0.15, 'triangle', 0.14); },
  sparkle() { [1319, 1568, 2093, 2637].forEach((f, i) => tone(f, i * 0.06, 0.18, 'sine', 0.08)); },
  tada(stars = 2) { pick(TADA)(); if (stars >= 3) clapping(0.45, 1.9, 0.15); },
  snap() { tone(1200, 0, 0.05, 'square', 0.06); tone(1800, 0.04, 0.08, 'triangle', 0.08); },
  bell() { [988, 1319].forEach((f, i) => tone(f, i * 0.16, 0.5, 'sine', 0.14)); },
  munch() { hiss(0, 0.09, 'bandpass', 900, 0.3); tone(180, 0, 0.09, 'triangle', 0.12, 120); },
  splash() { hiss(0, 0.45, 'bandpass', 1100, 0.32); hiss(0.05, 0.3, 'highpass', 3000, 0.1); tone(420, 0.02, 0.2, 'sine', 0.12, 140); },
  pour() { [0, 1, 2, 3, 4, 5].forEach(i => tone(300 + i * 55, i * 0.12, 0.12, 'sine', 0.09, 420 + i * 70)); },
  chirp(f = 700) { tone(f, 0, 0.12, 'triangle', 0.16, f * 1.5); tone(f * 1.35, 0.14, 0.2, 'triangle', 0.15, f * 0.95); },      // augintinio „balsas“
  fart() { [0, 0.06, 0.13, 0.19, 0.27, 0.36].forEach((t, i) => tone(128 - i * 9, t, 0.08, 'sawtooth', 0.15, 84 - i * 6)); tone(70, 0.44, 0.2, 'sawtooth', 0.12, 118); },      // augintinio išdaigoms
  hic() { tone(300, 0, 0.09, 'sine', 0.26, 920); hiss(0.08, 0.04, 'bandpass', 1400, 0.14); },
  boing() { tone(180, 0, 0.32, 'triangle', 0.2, 520); tone(520, 0.12, 0.26, 'sine', 0.12, 240); },
  crack() { [0, 0.09, 0.22].forEach(t => { hiss(t, 0.05, 'highpass', 2600, 0.35); tone(1500, t, 0.04, 'square', 0.05, 700); }); },
  scrub() { hiss(0, 0.12, 'bandpass', 3200, 0.1); },
  chick() { [0, 0.16, 0.34, 0.46].forEach(t => tone(2100, t, 0.08, 'triangle', 0.14, 3000)); },      // antro lygio išdaigoms
  frog() { [0, 0.3].forEach(t => { for (let i = 0; i < 5; i++) tone(170 + i * 20, t + i * 0.045, 0.045, 'square', 0.08, 130 + i * 20); }); },
  kiss() { tone(900, 0, 0.1, 'sine', 0.2, 2200); hiss(0.08, 0.05, 'highpass', 3000, 0.22); },
  buzz() { [0, 0.28].forEach(t => { tone(215, t, 0.26, 'sawtooth', 0.09, 250); tone(222, t, 0.26, 'sawtooth', 0.07, 240); }); },
  ring() { for (let i = 0; i < 9; i++) tone(i % 2 ? 1760 : 2093, i * 0.06, 0.055, 'square', 0.05); },
  burp() { [0, 0.08, 0.16, 0.24, 0.32, 0.4, 0.48].forEach((t, i) => tone(96 + (i % 2) * 22, t, 0.09, 'sawtooth', 0.2, 74)); hiss(0.05, 0.5, 'bandpass', 300, 0.3); },
  snore() { hiss(0, 0.7, 'bandpass', 240, 0.34); tone(82, 0, 0.7, 'sawtooth', 0.07, 62); hiss(0.95, 0.5, 'highpass', 2600, 0.05); },
  grow() { tone(110, 0, 0.9, 'triangle', 0.24, 520); tone(220, 0.1, 0.8, 'sine', 0.12, 1040); },
  // vedlių „balsai“ pasirinkimo lange
  giliukas() { [1319, 1568, 2093].forEach((f, i) => tone(f, i * 0.07, 0.16, 'sine', 0.1)); },
  robotas() { [880, 660, 990, 740].forEach((f, i) => tone(f, i * 0.11, 0.09, 'square', 0.05)); },
  dinozauras() { tone(170, 0, 0.55, 'sawtooth', 0.12, 70); tone(120, 0.05, 0.5, 'square', 0.05, 55); },
  masinyte() { [0, 0.22].forEach(t => { tone(440, t, 0.15, 'square', 0.06); tone(554, t, 0.15, 'square', 0.05); }); },
  suniukas() { [0, 0.24].forEach(t => tone(620, t, 0.13, 'sawtooth', 0.1, 260)); },
  kaciukas() { tone(620, 0, 0.22, 'triangle', 0.14, 980); tone(980, 0.2, 0.34, 'triangle', 0.14, 520); },
  zuikis() { [0, 0.2, 0.4].forEach((t, i) => tone(260 + i * 70, t, 0.16, 'sine', 0.22, 620 + i * 120)); },
  lape() { [0, 0.15, 0.3].forEach(t => tone(980, t, 0.1, 'sawtooth', 0.06, 1500)); tone(1300, 0.46, 0.18, 'triangle', 0.1, 800); },
  meskiukas() { tone(150, 0, 0.4, 'sawtooth', 0.09, 110); tone(165, 0.42, 0.34, 'sawtooth', 0.09, 125); tone(82, 0, 0.7, 'triangle', 0.16, 70); },
  panda() { [0, 0.2, 0.4].forEach(t => { hiss(t, 0.09, 'bandpass', 1500, 0.32); tone(240, t, 0.08, 'triangle', 0.1, 150); }); },
  pingvinas() { [0, 0.22].forEach(t => { tone(330, t, 0.16, 'sawtooth', 0.09, 420); tone(660, t, 0.16, 'square', 0.025, 830); }); tone(420, 0.44, 0.26, 'sawtooth', 0.09, 300); },
  peleda() { tone(392, 0, 0.2, 'sine', 0.24, 370); tone(370, 0.32, 0.55, 'sine', 0.26, 330); },
  varle() { [0, 0.34].forEach(t => { for (let i = 0; i < 5; i++) tone(190 + i * 22, t + i * 0.04, 0.04, 'square', 0.08, 150 + i * 22); }); },
  vienaragis() { [1047, 1319, 1568, 2093, 2637, 3136].forEach((f, i) => tone(f, i * 0.06, 0.3, 'sine', 0.08)); tone(900, 0.42, 0.4, 'triangle', 0.07, 1300); },
  drakonas() { tone(210, 0, 0.3, 'sawtooth', 0.1, 120); hiss(0.18, 0.6, 'bandpass', 700, 0.34); hiss(0.2, 0.5, 'highpass', 2600, 0.09); },
  ateivis() { [0, 0.16, 0.32, 0.48].forEach((t, i) => tone(i % 2 ? 1250 : 620, t, 0.17, 'sine', 0.14, i % 2 ? 620 : 1250)); },
  traktorius() { [0, 0.13, 0.26, 0.39, 0.52].forEach(t => { tone(88, t, 0.1, 'sawtooth', 0.16, 62); hiss(t, 0.05, 'bandpass', 420, 0.22); }); tone(370, 0.7, 0.22, 'square', 0.05); tone(466, 0.7, 0.22, 'square', 0.04); },
  herojus() { [[392, 0, 0.12], [523, 0.13, 0.12], [659, 0.26, 0.12], [784, 0.39, 0.42]].forEach(([f, t, d]) => { tone(f, t, d, 'sawtooth', 0.07); tone(f / 2, t, d, 'triangle', 0.12); }); },
};
