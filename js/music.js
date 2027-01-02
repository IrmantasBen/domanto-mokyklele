// Fono muzika meniu languose. Vaikas pasirenka vieną iš įrašytų melodijų (TRACKS, nuo 1.18.0) arba savo sukurtą muzikos studijoje.
// Įrašai: Kevin MacLeod (incompetech.com), licencija CC BY 4.0 – autorius privalo būti nurodytas (CREDIT, rodomas melodijų lange ir nustatymuose).
// Failai – app/music (sutrumpinti iki ~2 min.), veikia ir be interneto. Atmintyje laikoma tik grojama melodija (viena užima apie 40 MB).
// TUNES – planšetės sugrojamos melodijos: jų pritarimas naudojamas vaiko kūriniui, o pačios groja tik tada, jei įrašo įkelti nepavyksta.
import * as audio from './audio.js';

const SR = 24000, TAIL = 3;                            // TAIL – kiek sekundžių dar aidi paskutinės natos
const VOL = 0.32, DUCK = 0.08;                         // garsas įprastai ir kai kalba vedlys
const LOUD = 0.105;                                    // vidutinis visų melodijų garsumas (RMS), kad perjungus netaptų garsiau

const N = { C: 0, 'C#': 1, D: 2, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, B: 11 };
const freq = name => 440 * Math.pow(2, (N[name.slice(0, -1)] + (Number(name.slice(-1)) + 1) * 12 - 69) / 12);
// Akordas: žemas pagrindas, kvinta ir trys viršutinės natos
const TRIADS = {
  C: ['C3', 'G3', ['E4', 'G4', 'C5']], F: ['F2', 'C3', ['F4', 'A4', 'C5']], G: ['G2', 'D3', ['D4', 'G4', 'B4']],
  Am: ['A2', 'E3', ['E4', 'A4', 'C5']], D: ['D3', 'A3', ['F#4', 'A4', 'C5']],
};

// Melodijos taktas – 8 aštuntinės: nata, '-' tęsiama, '.' pauzė. Akordas – taktui arba pusei takto (C/G).
// tr – kiek pustonių pakelti, swing – siūbavimas, calm – rami (šokiui netinka).
export const TUNES = [
  { id: 'saule', name: 'Saulėta diena', icon: '☀️', color: '#FFD970', bpm: 126, swing: 0.12, band: sunny,
    chords: 'C C F C C Am G C F C G C F Am G C',
    melody: `
G4 - E4 - G4 - C5 -   | E5 - D5 C5 G4 - - -   | A4 - F4 - A4 - C5 -   | A4 B4 C5 - G4 - - -
G4 - E4 - G4 - C5 -   | E5 - D5 C5 A4 - C5 -  | D5 - D5 E5 D5 - B4 -  | C5 - - E5 C5 - - -
A4 C5 F5 - F5 - E5 D5 | E5 - C5 - G4 - - -    | D5 - B4 - G4 - B4 D5  | E5 D5 C5 - - - E5 -
F5 - F5 E5 D5 - C5 -  | E5 - C5 - A4 - C5 -   | D5 - E5 - D5 - B4 -   | C5 - G4 - C5 - - -` },
  { id: 'kosmosas', name: 'Kosmoso kelionė', icon: '🚀', color: '#B9B4FF', bpm: 108, band: space,
    chords: 'Am F C G Am F C G F G C Am F G C G',
    melody: `
A4 - C5 - E5 - - -    | C5 - A4 - C5 - - -    | G4 - C5 - E5 - D5 C5  | D5 - - - B4 - - -
A4 - C5 - E5 - - -    | F5 - E5 - C5 - A4 -   | G4 - C5 - D5 - E5 -   | D5 - - - - - . .
A5 - F5 - C5 - F5 -   | G5 - D5 - B4 - D5 -   | E5 - C5 - G4 - C5 -   | E5 - - D5 C5 - A4 -
A4 - C5 - F5 - A5 -   | G5 - - - D5 - - -     | E5 - D5 - C5 - - -    | B4 - C5 - D5 - - .` },
  { id: 'lenktynes', name: 'Lenktynės', icon: '🏎️', color: '#FFA9A0', bpm: 152, tr: 2, band: race,
    chords: 'C C F F G G C C Am F C G Am F G C',
    melody: `
C5 C5 . E5 - G5 - .   | G5 E5 C5 E5 G5 - - .  | A5 A5 . F5 - C5 - .   | A5 G5 F5 E5 F5 - - .
G5 G5 . D5 - B4 - .   | B4 C5 D5 E5 F5 - D5 . | E5 E5 . C5 - G4 - .   | C5 - G4 - C5 - - .
E5 - C5 E5 - C5 A4 -  | F5 - C5 F5 - C5 A4 -  | E5 - C5 E5 - C5 G4 -  | D5 - B4 D5 - B4 G4 -
A4 B4 C5 D5 E5 - C5 - | F5 E5 D5 C5 A4 - C5 - | B4 C5 D5 E5 F5 G5 D5 - | E5 - D5 - C5 - - .` },
  { id: 'dziungles', name: 'Džiunglių būgnai', icon: '🦜', color: '#A9E5A0', bpm: 112, tr: -3, band: jungle,
    chords: 'C C F C C Am G C F C F G C Am G C',
    melody: `
C5 . A4 C5 . D5 E5 .  | G4 . A4 C5 . A4 G4 .  | A4 . C5 A4 . C5 D5 .  | E5 . D5 C5 . A4 G4 .
C5 . A4 C5 . D5 E5 .  | E5 . G5 E5 . D5 C5 .  | D5 . E5 D5 . C5 B4 .  | C5 . . C5 C5 . . .
A5 . G5 A5 . F5 C5 .  | G5 . E5 G5 . E5 C5 .  | A4 . C5 A4 . C5 F5 .  | D5 . B4 D5 . B4 G4 .
C5 C5 . E5 E5 . G5 .  | A5 . G5 E5 . D5 C5 .  | D5 . D5 E5 . D5 B4 .  | C5 . G4 . C5 . . .` },
  { id: 'vakaras', name: 'Ramus vakaras', icon: '🌙', color: '#A9C6F2', bpm: 88, calm: true, band: musicBox,
    chords: 'C F/C F/C G/C C/F C/G C/F C/G C F/C F/C G/C',
    melody: `
C5 - C5 - G5 - G5 -   | A5 - A5 - G5 - - -    | F5 - F5 - E5 - E5 -   | D5 - D5 - C5 - - -
G5 - G5 - F5 - F5 -   | E5 - E5 - D5 - - -    | G5 - G5 - F5 - F5 -   | E5 - E5 - D5 - - -
C5 - C5 - G5 - G5 -   | A5 - A5 - G5 - - -    | F5 - F5 - E5 - E5 -   | D5 - D5 - C5 - - -` },
  { id: 'ziema', name: 'Žiemos varpeliai', icon: '⛄', color: '#CFE9F7', bpm: 184, band: winter,
    chords: 'C C C C F C D G C C C C F C G C',
    melody: `
E5 - E5 - E5 - - -    | E5 - E5 - E5 - - -    | E5 - G5 - C5 - - D5   | E5 - - - - - - -
F5 - F5 - F5 - - F5   | F5 - E5 - E5 - E5 E5  | E5 - D5 - D5 - E5 -   | D5 - - - G5 - - -
E5 - E5 - E5 - - -    | E5 - E5 - E5 - - -    | E5 - G5 - C5 - - D5   | E5 - - - - - - -
F5 - F5 - F5 - - F5   | F5 - E5 - E5 - E5 E5  | G5 - G5 - F5 - D5 -   | C5 - - - - - - -` },
];

// ---------- vaiko sukurta melodija (įrašoma muzikos studijoje, js/studio.js) ----------
export const OWN = 'mano';
const CHORD_NOTES = { C: 'CEG', F: 'FAC', G: 'GBD', Am: 'ACE' };
// Akordai parenkami pagal takto natas; pradžia ir pabaiga linksta prie pagrindinio
const chordFor = (bar, i, n) => Object.keys(CHORD_NOTES).map(c => {
  let last = null, sum = c === 'C' ? (i === 0 || i === n - 1 ? 2.5 : 0.4) : 0;
  bar.forEach((x, k) => { if (x === '.') last = null; else if (x !== '-') last = x[0]; if (last && CHORD_NOTES[c].includes(last)) sum += k % 4 ? 1 : 1.6; });
  return [sum, c];
}).sort((a, b) => b[0] - a[0])[0][1];
// song: { bpm, band – kurios melodijos pritarimas, bars: ['C4 - E4 - …', …] }
export function buildOwn(song) {
  const base = TUNES.find(t => t.id === song.band) || TUNES[0], cells = song.bars.map(b => b.split(' '));
  return { id: OWN, name: 'Mano melodija', icon: '🎼', color: '#FFC9E3', bpm: song.bpm, swing: base.swing, calm: base.calm, band: base.band,
    chords: cells.map((b, i) => chordFor(b, i, cells.length)).join(' '), melody: song.bars.join(' | ') };
}
export const CREDIT = 'Muzika: Kevin MacLeod (incompetech.com), licencija CC BY 4.0';
// title – kūrinio pavadinimas, vol – garso daugiklis (kad visi skambėtų vienodai garsiai), cut – pabaiga užtildoma (įrašas sutrumpintas), spare – atsarginė iš TUNES
export const TRACKS = [
  { id: 'carefree', name: 'Giedra diena', icon: '☀️', color: '#FFD970', title: 'Carefree', vol: 1.56, cut: true, spare: 'saule' },
  { id: 'glitter', name: 'Blizgučiai', icon: '✨', color: '#FFC2E2', title: 'Glitter Blast', vol: .75, cut: true, spare: 'kosmosas' },
  { id: 'monkeys', name: 'Beždžionėlės', icon: '🐒', color: '#F2C79A', title: 'Monkeys Spinning Monkeys', vol: 1.27, cut: false, spare: 'lenktynes' },
  { id: 'riley', name: 'Linksma iškyla', icon: '🧺', color: '#A9E5A0', title: 'Life of Riley', vol: 1.07, cut: true, spare: 'saule' },
  { id: 'island', name: 'Salos šventė', icon: '🌴', color: '#9FE3DC', title: 'Island Meet and Greet', vol: .71, cut: true, spare: 'dziungles' },
  { id: 'teddy', name: 'Meškučių valsas', icon: '🧸', color: '#E9CBA7', title: 'Teddy Bear Waltz', vol: 1.12, cut: true, spare: 'saule' },
  { id: 'victoria', name: 'Muzikinė dėžutė', icon: '🌙', color: '#A9C6F2', title: 'Melodie Victoria', vol: .62, cut: true, calm: true, spare: 'vakaras' },
  { id: 'jingle', name: 'Žiemos varpeliai', icon: '⛄', color: '#CFE9F7', title: 'Jingle Bells', vol: 1.54, cut: false, spare: 'ziema' },
];
// Iki 1.18.0 pasirinkta melodija keičiama panašios nuotaikos įrašu
const WAS = { saule: 'carefree', kosmosas: 'glitter', lenktynes: 'monkeys', dziungles: 'island', vakaras: 'victoria', ziema: 'jingle' };
let own = null;
export function setOwn(song) {
  own = song ? buildOwn(song) : null;
  delete ready[OWN];
  if (cur?.id === OWN) fade();
}
export const ownTune = () => own;

const byId = id => (id === OWN && own) || TRACKS.find(t => t.id === (WAS[id] || id)) || TRACKS[0];

// ---------- instrumentai ----------
function studio(ctx, out) {
  const env = (node, t, dur, vol) => {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    node.connect(g); g.connect(out);
  };
  const pluck = (f, t, dur, vol, type = 'triangle') => {
    const o = ctx.createOscillator();
    o.type = type; o.frequency.value = f;
    env(o, t, dur, vol); o.start(t); o.stop(t + dur + 0.02);
  };
  const noise = ctx.createBuffer(1, SR * 0.3, SR), nd = noise.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const hiss = (t, vol, dur, type, f0) => {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; f.type = type; f.frequency.value = f0;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + dur + 0.02);
  };
  const drop = (t, f0, f1, dur, vol) => {                // būgnas: greitai žemėjantis tonas
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.6);
    env(o, t, dur, vol); o.start(t); o.stop(t + dur + 0.02);
  };
  return {
    pluck,
    // marimba: pagrindinis tonas ir trumpas aukštas obertonas
    marimba(f, t, vol) { pluck(f, t, 0.5, vol, 'sine'); pluck(f * 4, t, 0.09, vol * 0.35, 'sine'); pluck(f * 2, t, 0.22, vol * 0.16, 'triangle'); },
    chime(f, t, vol, dur = 1.3) { pluck(f, t, dur, vol, 'sine'); pluck(f * 3, t, dur * 0.35, vol * 0.22, 'sine'); pluck(f * 5.4, t, 0.12, vol * 0.1, 'sine'); },
    // sintezatorius: švelnintas „kvadratas“, nata laikoma tiek, kiek parašyta
    synth(f, t, dur, vol, cut = 2200) {
      const lp = ctx.createBiquadFilter(), g = ctx.createGain();
      lp.type = 'lowpass'; lp.frequency.value = cut;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.015);
      g.gain.setValueAtTime(vol, t + Math.max(0.02, dur * 0.7)); g.gain.linearRampToValueAtTime(0.0001, t + dur);
      for (const d of [-4, 4]) { const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = f; o.detune.value = d; o.connect(lp); o.start(t); o.stop(t + dur + 0.02); }
      lp.connect(g); g.connect(out);
    },
    shaker: (t, vol, dur = 0.05) => hiss(t, vol, dur, 'highpass', 6000),
    snare(t, vol) { hiss(t, vol, 0.13, 'bandpass', 1900); drop(t, 220, 150, 0.09, vol * 0.5); },
    kick: (t, vol) => drop(t, 140, 48, 0.2, vol),
    tom: (t, f, vol) => drop(t, f * 1.5, f, 0.26, vol),
    clave: (t, vol) => pluck(2300, t, 0.05, vol, 'sine'),
    sleigh(t, vol) { hiss(t, vol, 0.11, 'highpass', 7000); pluck(5200, t, 0.1, vol * 0.3, 'sine'); pluck(6900, t, 0.08, vol * 0.22, 'sine'); },
  };
}

// ---------- pritarimas ----------
// Kiekviena „grupė“ gauna: s – instrumentai, at(i) – i-osios aštuntinės laikas, E – jos trukmė,
// notes – [i, dažnis, kiek aštuntinių tęsti], ch(i) – [pagrindas, kvinta, [viršus]] dažniais, b – takto numeris.
function sunny({ s, at, notes, ch, b }) {
  for (const [i, f] of notes) { s.marimba(f, at(i), 0.5); if (b >= 8) s.pluck(f * 2, at(i), 0.35, 0.07, 'sine'); }   // antroje dalyje – varpeliai
  const [root, fifth, tri] = ch(0), chord = (i, d, v) => tri.forEach((f, k) => s.pluck(f, at(i) + k * 0.012, d, v));
  s.pluck(root, at(0), 0.42, 0.42); s.pluck(fifth, at(4), 0.42, 0.36);
  chord(2, 0.2, 0.1); chord(6, 0.2, 0.1); if (b % 4 === 3) chord(7, 0.16, 0.08);
  for (let i = 0; i < 8; i++) s.shaker(at(i), i % 4 === 2 ? 0.13 : 0.05, i % 4 === 2 ? 0.09 : 0.04);
}
function space({ s, at, E, notes, ch, b }) {
  for (const [i, f, n] of notes) {
    s.synth(f, at(i), n * E * 0.95, 0.13, 1800);
    s.pluck(f, at(i) + 3 * E, 0.3, 0.09, 'sine'); s.pluck(f, at(i) + 6 * E, 0.3, 0.04, 'sine');                       // aidas
  }
  const [root, , tri] = ch(0);
  [0, 1, 2, 1, 0, 1, 2, 1].forEach((k, i) => s.pluck(tri[k] * 2, at(i), 0.24, 0.06));
  for (const i of [0, 3, 4, 6, 7]) s.pluck(root, at(i), 0.3, i ? 0.22 : 0.34);
  s.kick(at(0), 0.5); s.kick(at(4), 0.45);
  if (b >= 4) { s.snare(at(2), 0.12); s.snare(at(6), 0.12); }
  for (const i of [1, 3, 5, 7]) s.shaker(at(i), 0.06);
}
function race({ s, at, E, notes, ch, b }) {
  for (const [i, f, n] of notes) { s.synth(f, at(i), n * E * 0.85, 0.15, 2800); s.pluck(f, at(i), 0.12, 0.12); }
  const [root, fifth, tri, minor] = ch(0), top = minor ? root * 2 : root * 2 ** (9 / 12);
  [root, root, fifth, fifth, top, top, fifth, fifth].forEach((f, i) => s.pluck(f, at(i), 0.2, 0.4));                  // žingsniuojantis bosas
  for (const i of [2, 6]) tri.forEach(f => s.pluck(f, at(i), 0.12, 0.07));
  s.kick(at(0), 0.55); s.kick(at(4), 0.55); s.snare(at(2), 0.22); s.snare(at(6), 0.22);
  if (b % 4 === 3) { s.snare(at(5), 0.14); s.snare(at(7), 0.18); }
  for (let i = 0; i < 8; i++) s.shaker(at(i), i % 2 ? 0.04 : 0.08, 0.04);
}
function jungle({ s, at, notes, ch, b }) {
  for (const [i, f] of notes) { s.marimba(f, at(i), 0.42); if (b >= 8) s.marimba(f / 2, at(i), 0.16); }
  const [root, fifth, tri] = ch(0);
  for (const [i, f] of [[0, root], [3, fifth], [6, root]]) s.marimba(f, at(i), 0.4);
  for (const i of [2, 5]) tri.forEach(f => s.pluck(f, at(i), 0.12, 0.05));
  for (const i of [0, 3, 6]) s.tom(at(i), 82, 0.42);
  s.tom(at(4), 130, 0.26); s.tom(at(5), 165, 0.22); if (b % 4 === 3) { s.tom(at(2), 165, 0.24); s.tom(at(7), 130, 0.3); }
  for (const i of [2, 4, 7]) s.clave(at(i), 0.07);
  for (let i = 0; i < 8; i++) s.shaker(at(i), i % 2 ? 0.07 : 0.04);
}
function musicBox({ s, at, notes, ch, b }) {
  for (const [i, f, n] of notes) s.chime(f, at(i), 0.36, 0.9 + n * 0.25);
  for (const h of [0, 4]) {
    const [root, fifth, tri] = ch(h);
    s.pluck(root, at(h), 1.1, 0.24, 'sine');
    [tri[0], fifth * 2, tri[0]].forEach((f, k) => s.pluck(f, at(h + k + 1), 0.6, 0.09, 'sine'));
  }
  if (b % 4 === 3) ch(4)[2].forEach((f, k) => s.chime(f * 4, at(6) + k * 0.16, 0.05, 0.9));                             // žvaigždučių mirktelėjimas
}
function winter({ s, at, notes, ch, b }) {
  for (const [i, f, n] of notes) { s.chime(f, at(i), 0.36, 0.5 + n * 0.12); if (b >= 8) s.chime(f * 2, at(i), 0.09, 0.5); }
  const [root, fifth, tri] = ch(0);
  s.pluck(root, at(0), 0.3, 0.4); s.pluck(fifth, at(4), 0.3, 0.34);
  for (const i of [2, 6]) tri.forEach(f => s.pluck(f, at(i), 0.16, 0.09));
  for (const i of [0, 2, 4, 6]) s.sleigh(at(i), i % 4 ? 0.1 : 0.16);
}

// ---------- sugeneravimas ----------
export const barsOf = t => t.melody.trim().split(/\s*[|\n]\s*/).map(b => b.trim().split(/\s+/));
const PART = 4;                                        // po tiek taktų generuojama vienu metu: gabalais – kelis kartus greičiau
async function render(tune) {
  const E = 30 / tune.bpm, bars = barsOf(tune), L = Math.round(bars.length * 8 * E * SR), d = new Float32Array(L), jobs = [];
  for (let b = 0; b < bars.length; b += PART) jobs.push(renderPart(tune, bars, b, E));
  // gabalai sudedami į vieną; paskutinių natų aidas perkeliamas į pradžią – ratas susijungia be trūkio
  (await Promise.all(jobs)).forEach((p, k) => { const from = Math.round(k * PART * 8 * E * SR); for (let i = 0; i < p.length; i++) d[(from + i) % L] += p[i]; });
  let sum = 0, peak = 0; for (let i = 0; i < L; i++) { sum += d[i] * d[i]; peak = Math.max(peak, Math.abs(d[i])); }
  const k = Math.min(LOUD * (tune.calm ? 0.8 : 1) / Math.sqrt(sum / L), 1.6 / peak);
  const loop = new AudioBuffer({ length: L, numberOfChannels: 1, sampleRate: SR }), ld = loop.getChannelData(0);
  for (let i = 0; i < L; i++) ld[i] = d[i] * k;
  return loop;
}
async function renderPart(tune, bars, first, E) {
  const part = bars.slice(first, first + PART), up = 2 ** ((tune.tr || 0) / 12), chords = tune.chords.split(' ');
  const ctx = new OfflineAudioContext(1, Math.round((part.length * 8 * E + TAIL) * SR), SR), out = ctx.createGain(); out.connect(ctx.destination);
  const s = studio(ctx, out);
  part.forEach((bar, k) => {
    const b = first + k, at = i => (k * 8 + i) * E + (i % 2 ? E * (tune.swing || 0) : 0), notes = [];
    bar.forEach((n, i) => { if (n === '-') { if (notes.length) notes[notes.length - 1][2]++; } else if (n !== '.') notes.push([i, freq(n) * up, 1]); });
    const half = chords[b].split('/');
    const ch = i => { const name = half[i >= 4 ? half.length - 1 : 0], [r, f, t] = TRIADS[name]; return [freq(r) * up, freq(f) * up, t.map(n => freq(n) * up), name.endsWith('m')]; };
    tune.band({ s, at, E, notes, ch, b });
  });
  return (await ctx.startRendering()).getChannelData(0);
}

// ---------- grojimas ----------
let chosen = TRACKS[0].id, target = chosen, enabled = true, wanted = false, cur = null, speaking = false;
const ready = {}, pos = {};                            // pos – kur kuri melodija nutilo: grįžus į meniu grojama toliau, o ne iš pradžių

const FADE = 3.5;
async function load(t) {
  const res = await fetch(`music/${t.id}.mp3`);
  if (!res.ok) throw new Error('nėra ' + t.id);
  const buf = await audio.decodeData(await res.arrayBuffer());
  const n = Math.round(FADE * buf.sampleRate), from = buf.length - n;
  if (t.cut) for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) d[from + i] *= ((n - i) / n) ** 1.6; }
  return buf;
}
const spare = t => render(TUNES.find(x => x.id === t.spare));
export function prepare(id = chosen) {
  const t = byId(id);
  for (const k in ready) if (k !== t.id && k !== OWN) delete ready[k];                       // kitos melodijos atmintyje nelaikomos
  return (ready[t.id] ||= (t.id === OWN ? render(t) : load(t).catch(() => spare(t))).catch(() => { delete ready[t.id]; return null; }));
}

export const tuneId = () => chosen;
export function setTune(id) {
  chosen = byId(id).id; delete pos[chosen];                                                   // pasirinkta melodija pradedama nuo pradžių
  if (wanted) play();
}

// lively – prašoma linksmos (šokiui): vietoj ramios melodijos grojama pirmoji
export async function play(lively = false) {
  wanted = true;
  const id = target = lively && byId(chosen).calm ? TRACKS[0].id : chosen;
  if (cur && cur.src.context !== audio.audioCtx()) cur = null;                                // garso sistema buvo sukurta iš naujo (js/audio.js renew)
  if (!enabled || cur?.id === id) return;
  fade();
  const buf = await prepare(id);
  if (!buf || !wanted || !enabled || cur || target !== id) return;
  const c = audio.audioCtx(), src = c.createBufferSource(), g = c.createGain();
  src.buffer = buf; src.loop = true;
  const k = byId(id).vol || 1, from = pos[id] || 0;
  g.gain.setValueAtTime(0.0001, c.currentTime);
  g.gain.setTargetAtTime((speaking ? DUCK : VOL) * k, c.currentTime, 0.4);
  src.connect(g); g.connect(c.destination); src.start(0, from);
  cur = { src, g, id, k, t0: c.currentTime - from, len: buf.duration };
}

function fade() {
  if (!cur) return;
  const { src, g, id, t0, len } = cur, c = src.context;
  cur = null; pos[id] = (c.currentTime - t0) % len;
  g.gain.cancelScheduledValues(c.currentTime);
  g.gain.setTargetAtTime(0.0001, c.currentTime, 0.1);
  src.stop(c.currentTime + 0.6);
}
export function stop() { wanted = false; fade(); }

export function setEnabled(on) {
  enabled = on;
  if (!on) fade();
}

export const isPlaying = () => !!cur;
export const playing = () => cur?.id || null;

// Kai kalba vedlys – muzika pritildoma
audio.onSpeaking(on => {
  speaking = on;
  if (cur) { const c = cur.src.context; cur.g.gain.cancelScheduledValues(c.currentTime); cur.g.gain.setTargetAtTime((on ? DUCK : VOL) * cur.k, c.currentTime, on ? 0.08 : 0.35); }
});
