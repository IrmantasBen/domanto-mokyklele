// Muzikos studija: pianinas su spalvotais klavišais, būgnai ir vaiko sukurta melodija, kuri gali groti pradžios lange.
// Dainelės ir ritmo žaidimas – js/games/tunes.js.
import * as audio from './audio.js';
import * as store from './store.js';
import * as music from './music.js';
import { GAME_INFO } from './data.js';
import { el, button, animate, burst, confetti, overlay } from './ui.js';
import { mascot } from './mascots.js';

const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export const freqOf = n => 440 * 2 ** ((STEP[n[0]] + (Number(n[1]) + 1) * 12 - 69) / 12);
export const KEY_COLOR = { C: '#F2343B', D: '#FF8A1F', E: '#F5C400', F: '#7FCB3A', G: '#14A9A0', A: '#3D6BFF', B: '#B04FE0' };
const SOLFA = { C: 'do', D: 're', E: 'mi', F: 'fa', G: 'sol', A: 'la', B: 'si' };
// Balti klavišai nuo–iki, pvz., keysBetween('C4', 'E5')
export function keysBetween(a, b) {
  const out = [], idx = n => 'CDEFGAB'.indexOf(n[0]) + 7 * n[1];
  for (let i = idx(a); i <= idx(b); i++) out.push('CDEFGAB'[i % 7] + Math.floor(i / 7));
  return out;
}

// Klaviatūra: galima groti keliais pirštais ir braukti. onPress(nata, klavišas), onRelease(nata)
export function piano(names, onPress, onRelease = () => {}) {
  const node = el('div', 'piano-keys'), keys = {}, held = new Map();
  for (const n of names) {
    const k = el('div', 'pkey', `<i></i><span>${SOLFA[n[0]]}</span>`);
    k.dataset.n = n; k.style.setProperty('--c', KEY_COLOR[n[0]]);
    node.appendChild(k); keys[n] = k;
  }
  const at = e => document.elementFromPoint(e.clientX, e.clientY)?.closest?.('.pkey');
  const set = (id, k) => {
    const old = held.get(id);
    if (old === k) return;
    if (old) { held.delete(id); if (![...held.values()].includes(old)) old.classList.remove('down'); onRelease(old.dataset.n); }
    if (k && node.contains(k)) { held.set(id, k); k.classList.add('down'); onPress(k.dataset.n, k); }
  };
  node.addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); try { node.setPointerCapture(e.pointerId); } catch {} set(e.pointerId, e.target.closest('.pkey')); });
  node.addEventListener('pointermove', e => { if (held.has(e.pointerId)) { const k = at(e); if (k) set(e.pointerId, k); } });
  ['pointerup', 'pointercancel'].forEach(ev => node.addEventListener(ev, e => set(e.pointerId, null)));
  return { node, keys, flash(n, ms = 300) { const k = keys[n]; k.classList.add('down'); setTimeout(() => k.classList.remove('down'), ms); } };
}

// ---------- studijos langas ----------
export function showStudio(app) {
  if (!app.enter('world theme-studio', 'world', app.hub)) return;
  const top = el('div', 'world-top'), grid = el('div', 'game-grid n4');
  top.append(button('round home', '<span>⬅</span>', app.back), el('h2', 'world-title', '🎹 Muzikos studija'));
  [['Pianinas', '🎹', () => showPiano(app)], ['Būgnai', '🥁', () => showDrums(app)], [GAME_INFO.song[0], GAME_INFO.song[1], () => app.levels('song')], [GAME_INFO.rhythm[0], GAME_INFO.rhythm[1], () => app.levels('rhythm')]]
    .forEach(([title, icon, go], i) => {
      const t = button('game-tile', '', () => { audio.sfx.tap(); go(); });
      t.style.setProperty('--c', ['#3D6BFF', '#F2711C', '#B04FE0', '#14A9A0'][i]); t.style.animationDelay = i * 0.06 + 's';
      t.append(app.icon(icon, 'gt-icon'), el('span', 'gt-title', title));
      grid.appendChild(t);
    });
  app.screen.append(top, grid);
  audio.say('wd:studio');
}

// ---------- pianinas ir melodijos įrašymas ----------
const VOICE_ICONS = { piano: '🎹', bells: '🔔', robot: '🤖', cat: '🐱' };
const MAX_SEC = 30;
export function showPiano(app) {
  if (!app.enter('studio theme-studio', 'studio', () => showStudio(app))) return;
  const { screen } = app;
  let alive = true, inst = 'piano', rec = null, take = null, timers = [];
  const top = el('div', 'world-top'), sounds = el('div', 'st-sounds'), roll = el('div', 'st-roll'), acts = el('div', 'st-acts');
  audio.INSTRUMENTS.forEach(id => {
    const b = button('tool' + (id === inst ? ' on' : ''), VOICE_ICONS[id], () => { inst = id; sounds.querySelectorAll('.on').forEach(x => x.classList.remove('on')); b.classList.add('on'); audio.playNote(id, freqOf('C5')); });
    b.dataset.id = id; sounds.appendChild(b);
  });
  const m = mascot('small'), off = audio.onSpeaking(on => m.classList.toggle('talking', on));

  const dot = n => { const d = el('i'); d.style.background = KEY_COLOR[n[0]]; d.style.setProperty('--h', ('CDEFGAB'.indexOf(n[0]) + 7 * (n[1] - 4)) * 7 + '%'); roll.appendChild(d); while (roll.children.length > 40) roll.firstChild.remove(); };
  const kb = piano(keysBetween('C4', 'E5'), n => {
    audio.playNote(inst, freqOf(n)); dot(n); hop();
    if (rec) { const t = performance.now(); if (!rec.length) rec.t0 = t; rec.push({ n, t: t - rec.t0, d: 0.2 * 1000 }); if (rec.length > 120) toggle(); }
  }, n => { if (rec) { const last = rec.findLast ? rec.findLast(x => x.n === n) : [...rec].reverse().find(x => x.n === n); if (last) last.d = performance.now() - rec.t0 - last.t; } });
  function hop() { m.classList.remove('hop'); void m.offsetWidth; m.classList.add('hop'); }

  const recBtn = button('st-btn rec', '<span></span>', () => toggle()), playBtn = button('st-btn', '▶', () => replay()), keepBtn = button('st-btn keep', '🎵', () => keep());
  recBtn.dataset.act = 'rec'; playBtn.dataset.act = 'play'; keepBtn.dataset.act = 'keep';
  const status = () => { recBtn.classList.toggle('on', !!rec); [playBtn, keepBtn].forEach(b => b.classList.toggle('dim', !take)); keepBtn.classList.toggle('ready', !!take && !rec); };
  const quiet = () => { timers.forEach(clearTimeout); timers = []; };
  function toggle() {
    quiet(); audio.stop();
    if (rec) { take = rec.length >= 4 ? rec : take; const short = rec.length < 4; rec = null; status(); audio.sfx.snap(); audio.say(short ? 'stu:short' : 'stu:done'); return; }
    rec = []; roll.innerHTML = ''; audio.sfx.tap(); status();
    timers.push(setTimeout(() => { if (alive && rec) toggle(); }, MAX_SEC * 1000));
  }
  function replay() {
    if (!take || rec) { audio.sfx.bad(); if (!rec) audio.say('stu:first'); return; }
    quiet(); audio.stop(); roll.innerHTML = '';
    take.forEach(x => timers.push(setTimeout(() => { if (!alive) return; audio.playNote(inst, freqOf(x.n)); kb.flash(x.n, 220); dot(x.n); hop(); }, x.t)));
  }
  function keep() {
    if (!take || rec) { audio.sfx.bad(); if (!rec) audio.say('stu:first'); return; }
    quiet(); audio.stop();
    chooseBand(app, take);
  }
  acts.append(recBtn, playBtn, keepBtn);
  top.append(button('round home', '<span>⬅</span>', app.back), m, sounds, acts);
  screen.append(top, roll, kb.node);
  audio.setCaptionElement(null);
  screen._cleanup = () => { alive = false; quiet(); off(); music.stop(); };
  status();
  audio.say('stu:piano');
}

// Laisvai pagrota melodija sulyginama į taktus: tempas parenkamas pagal dažniausią tarpą tarp natų
export function toSong(take, band = 'saule') {
  const gaps = take.slice(1).map((x, i) => x.t - take[i].t).filter(g => g > 60).sort((a, b) => a - b);
  let beat = gaps[Math.floor(gaps.length / 2)] || 500;
  while (beat < 380) beat *= 2;
  while (beat > 800) beat /= 2;
  const E = beat / 2, cells = [];
  let last = -1;
  take.forEach((x, i) => {
    const pos = Math.max(last + 1, Math.round(x.t / E));
    if (pos >= 128) return;
    for (let p = last + 1; p < pos; p++) cells[p] ??= '.';
    cells[pos] = x.n; last = pos;
    const next = take[i + 1] ? Math.round(take[i + 1].t / E) : Infinity, len = Math.max(1, Math.min(4, Math.round(x.d / E), next - pos));
    for (let p = pos + 1; p < pos + len; p++) { cells[p] = '-'; last = p; }
  });
  while (cells.length % 8) cells.push('.');
  let bars = Array.from({ length: cells.length / 8 }, (_, b) => cells.slice(b * 8, b * 8 + 8).join(' '));
  if (bars.length === 3) bars.push(bars[2]);
  const one = bars;
  while (bars.length < 4) bars = [...bars, ...one];
  return { bpm: Math.round(60000 / beat), band, bars };
}

// Kas pritars melodijai? Pasirinkus iškart girdima, o ✔ ją išsaugo kaip foninę
function chooseBand(app, take) {
  const { o, card, close } = overlay('band'), row = el('div', 'band-row'), on = store.getState().settings.music, saved = store.getState().song;
  let song = null;
  const pick = (id, b) => {
    row.querySelectorAll('.on').forEach(x => x.classList.remove('on')); b.classList.add('on');
    song = toSong(take, id);
    music.stop(); music.setOwn(song); music.setTune(music.OWN); music.play();
  };
  music.TUNES.forEach(t => { const b = button('band-card', t.icon, () => { audio.stop(); audio.sfx.tap(); pick(t.id, b); }); b.dataset.id = t.id; b.style.setProperty('--c', t.color); row.appendChild(b); });
  const back = () => { music.stop(); music.setOwn(saved); music.setTune(store.getState().settings.tune); };
  const btns = el('div', 'reward-buttons');
  btns.append(button('big no', '✕', () => { audio.stop(); back(); close(); }), button('big next', '✔', () => {
    if (!song) { audio.sfx.bad(); animate(row, 'shake', 500); return; }
    store.getState().song = song; store.getState().settings.tune = music.OWN; store.save();
    music.stop(); close(); confetti(50); audio.sfx.tada(); audio.say(on ? 'stu:saved' : 'stu:saved2');
  }));
  card.append(el('div', 'reward-label', 'Kas pritars?'), row, btns);
  // jei langas uždaromas planšetės „atgal“ mygtuku – nieko nekeičiama
  new MutationObserver((_, obs) => { if (!o.isConnected) { obs.disconnect(); if (store.getState().song !== song) back(); } }).observe(document.body, { childList: true });
  audio.say('stu:band');
}

// ---------- būgnai ----------
const PADS = [['kick', 'BUM', '#F2343B'], ['snare', 'TAK', '#FF8A1F'], ['clap', 'PLIAUKŠT', '#F5C400'], ['hat', 'CIK', '#7FCB3A'],
  ['tomhi', 'BAM', '#14A9A0'], ['tomlo', 'DUM', '#3D6BFF'], ['cymbal', 'ČIŠŠŠ', '#B04FE0'], ['cow', 'DZIN', '#FF5C8A']];
const BEATS = [null, { ms: 300, kick: [0, 4], snare: [2, 6], hat: [0, 2, 4, 6] }, { ms: 190, kick: [0, 3, 4], snare: [2, 6], hat: [0, 1, 2, 3, 4, 5, 6, 7] }];
export function showDrums(app) {
  if (!app.enter('studio theme-studio drums', 'studio', () => showStudio(app))) return;
  const { screen } = app, top = el('div', 'world-top'), grid = el('div', 'pads'), m = mascot('small');
  let beat = 0, i = 0, timer = null;
  const off = audio.onSpeaking(on => m.classList.toggle('talking', on));
  PADS.forEach(([id, name, color]) => {
    const p = el('div', 'pad', `<span></span><b>${name}</b>`);
    p.dataset.id = id; p.style.setProperty('--c', color);
    p.addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); audio.drum(id); animate(p, 'hit', 180); });
    grid.appendChild(p);
  });
  const btn = button('st-btn beat', '🕺', () => {
    beat = (beat + 1) % BEATS.length; clearInterval(timer); i = 0;
    btn.dataset.beat = beat; m.classList.toggle('bounce', beat > 0);
    const b = BEATS[beat];
    if (b) timer = setInterval(() => { if (document.hidden) return; for (const d of ['kick', 'snare', 'hat']) if (b[d].includes(i % 8)) audio.drum(d); i++; }, b.ms); else audio.sfx.tap();
  });
  btn.dataset.beat = 0;
  const acts = el('div', 'st-acts'); acts.appendChild(btn);
  top.append(button('round home', '<span>⬅</span>', app.back), m, el('h2', 'world-title', '🥁 Būgnai'), acts);
  screen.append(top, grid);
  audio.setCaptionElement(null);
  screen._cleanup = () => { clearInterval(timer); off(); };
  audio.say('stu:drums');
}
export const STUDIO_PHRASES = ['stu:piano', 'stu:drums', 'stu:done', 'stu:short', 'stu:first', 'stu:band', 'stu:saved', 'stu:saved2'];
