// Linksma fono muzika meniu languose. Melodija sukurta šiam žaidimui ir sugroja pati planšetė
// (jokių garso failų, autorių teisių ar interneto). Vieną kartą sugeneruojama ir kartojama ratu.
import * as audio from './audio.js';

const SR = 24000, BPM = 126, E = 60 / BPM / 2;        // E – aštuntinės trukmė
const BARS = 16, LOOP = BARS * 8 * E;
const VOL = 0.32, DUCK = 0.08;                         // garsas įprastai ir kai kalba Giliukas

const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const freq = name => 440 * Math.pow(2, (N[name[0]] + (Number(name[1]) + 1) * 12 - 69) / 12);

// 16 taktų po 8 aštuntines: '-' – tęsiama arba pauzė
const MELODY = `
G4 - E4 - G4 - C5 -   | E5 - D5 C5 G4 - - -   | A4 - F4 - A4 - C5 -   | A4 B4 C5 - G4 - - -
G4 - E4 - G4 - C5 -   | E5 - D5 C5 A4 - C5 -  | D5 - D5 E5 D5 - B4 -  | C5 - - E5 C5 - - -
A4 C5 F5 - F5 - E5 D5 | E5 - C5 - G4 - - -    | D5 - B4 - G4 - B4 D5  | E5 D5 C5 - - - E5 -
F5 - F5 E5 D5 - C5 -  | E5 - C5 - A4 - C5 -   | D5 - E5 - D5 - B4 -   | C5 - G4 - C5 - - -`;
const CHORDS = 'C C F C C Am G C F C G C F Am G C'.split(' ');
const TRIADS = { C: ['C3', 'G3', ['E4', 'G4', 'C5']], F: ['F2', 'C3', ['F4', 'A4', 'C5']], G: ['G2', 'D3', ['D4', 'G4', 'B4']], Am: ['A2', 'E3', ['E4', 'A4', 'C5']] };

async function render() {
  const ctx = new OfflineAudioContext(1, Math.ceil((LOOP + 1.2) * SR), SR);
  const out = ctx.createGain(); out.connect(ctx.destination);
  const pluck = (f, t, dur, vol, type = 'triangle') => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.02);
  };
  // marimba: pagrindinis tonas ir trumpas aukštas obertonas
  const marimba = (f, t, vol) => { pluck(f, t, 0.5, vol, 'sine'); pluck(f * 4, t, 0.09, vol * 0.35, 'sine'); pluck(f * 2, t, 0.22, vol * 0.16, 'triangle'); };
  const noise = ctx.createBuffer(1, SR * 0.1, SR), nd = noise.getChannelData(0);
  for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
  const shaker = (t, vol, dur = 0.05) => {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; f.type = 'highpass'; f.frequency.value = 6000;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(out); s.start(t); s.stop(t + dur + 0.02);
  };
  const bars = MELODY.trim().split(/\s*[|\n]\s*/).map(b => b.trim().split(/\s+/));
  bars.forEach((bar, b) => {
    const t0 = b * 8 * E;
    bar.forEach((n, i) => {
      if (n === '-') return;
      const t = t0 + i * E + (i % 2 ? E * 0.12 : 0);          // lengvas siūbavimas
      marimba(freq(n), t, 0.5);
      if (b >= 8) pluck(freq(n) * 2, t, 0.35, 0.07, 'sine');  // antroje dalyje – varpeliai
    });
    const [root, fifth, triad] = TRIADS[CHORDS[b]];
    pluck(freq(root), t0, 0.42, 0.42); pluck(freq(fifth), t0 + 4 * E, 0.42, 0.36);
    for (const i of [2, 6]) triad.forEach((n, k) => pluck(freq(n), t0 + i * E + k * 0.012, 0.2, 0.1));
    if (b % 4 === 3) triad.forEach((n, k) => pluck(freq(n), t0 + 7 * E + k * 0.012, 0.16, 0.08));
    for (let i = 0; i < 8; i++) shaker(t0 + i * E + (i % 2 ? E * 0.12 : 0), i % 4 === 2 ? 0.13 : 0.05, i % 4 === 2 ? 0.09 : 0.04);
  });
  const buf = await ctx.startRendering();
  // paskutinių natų aidą perkeliam į pradžią – ratas susijungia be trūkio
  const d = buf.getChannelData(0), L = Math.round(LOOP * SR);
  for (let i = L; i < d.length; i++) d[i - L] += d[i];
  let peak = 0; for (let i = 0; i < L; i++) peak = Math.max(peak, Math.abs(d[i]));
  const loop = new AudioBuffer({ length: L, numberOfChannels: 1, sampleRate: SR }), ld = loop.getChannelData(0);
  for (let i = 0; i < L; i++) ld[i] = d[i] / peak;
  return loop;
}

let ready = null, enabled = true, wanted = false, cur = null, speaking = false;

export function prepare() { ready = ready || render().catch(() => null); return ready; }

export async function play() {
  wanted = true;
  if (!enabled || cur) return;
  const buf = await prepare();
  if (!buf || !wanted || !enabled || cur) return;
  const c = audio.audioCtx(), src = c.createBufferSource(), g = c.createGain();
  src.buffer = buf; src.loop = true;
  g.gain.setValueAtTime(0.0001, c.currentTime);
  g.gain.setTargetAtTime(speaking ? DUCK : VOL, c.currentTime, 0.4);
  src.connect(g); g.connect(c.destination); src.start();
  cur = { src, g };
}

export function stop() {
  wanted = false;
  if (!cur) return;
  const { src, g } = cur, c = audio.audioCtx();
  cur = null;
  g.gain.cancelScheduledValues(c.currentTime);
  g.gain.setTargetAtTime(0.0001, c.currentTime, 0.1);
  src.stop(c.currentTime + 0.6);
}

export function setEnabled(on) {
  enabled = on;
  if (!on && cur) { const w = wanted; stop(); wanted = w; }
}

export const isPlaying = () => !!cur;

// Kai kalba Giliukas – muzika pritildoma
audio.onSpeaking(on => {
  speaking = on;
  if (cur) { const c = audio.audioCtx(); cur.g.gain.cancelScheduledValues(c.currentTime); cur.g.gain.setTargetAtTime(on ? DUCK : VOL, c.currentTime, on ? 0.08 : 0.35); }
});
