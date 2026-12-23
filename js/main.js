// Domanto mokyklėlė – ekranai ir navigacija.
import * as audio from './audio.js';
import * as store from './store.js';
import * as music from './music.js';
import { WORLDS, STICKERS, GAME_INFO, requiredPhraseIds, rnd } from './data.js';
import { el, button, tap, wait, animate, overlay, confetti } from './ui.js';
import { avatar, mascot, pic, loadPhotos } from './art.js';
import { specialPic } from './pics.js';
import { runGame } from './engine.js';
import { openParent, loadRecordings } from './parent.js';
import * as numbers from './games/numbers.js';
import * as letters from './games/letters.js';
import * as tracing from './games/tracing.js';
import * as reading from './games/reading.js';
import * as shapes from './games/shapes.js';
import * as memory from './games/memory.js';
import * as logic from './games/logic.js';
import * as basketGames from './games/basket.js';
import * as bubbleGames from './games/bubbles.js';
import * as recall from './games/recall.js';
import * as mazeGames from './games/maze.js';
import { games as quizGames, loadQuiz } from './games/quiz.js';
import * as dailyGames from './games/daily.js';
import * as robotGames from './games/robot.js';
import * as diffGames from './games/diff.js';
import * as englishGames from './games/english.js';
import * as carGames from './games/cars.js';
import * as parkingGames from './games/parking.js';
import { JOKE_SETS, loadJokes, buildJokes } from './jokes.js';

export const VERSION = '1.4.0';

const GAMES = { ...numbers, ...letters, ...tracing, ...reading, ...shapes, ...memory, ...logic, ...basketGames, ...bubbleGames, ...recall, ...mazeGames, ...quizGames, ...dailyGames, ...robotGames, ...diffGames, ...englishGames, ...carGames, ...parkingGames };
for (const k of Object.keys(GAMES)) if (!GAMES[k] || !GAMES[k].play) delete GAMES[k];


const STATIC_PHRASES = ['hi', 'hi2', 'hub', 'rest', 'album', 'count:pick', 'more:q', 'less:q', 'add:q', 'sub:q', 'bal:q', 'bal:back',
  'abc:q', 'findlow:q', 'first:q', 'tr:q', 'tr:start', 'tr:name', 'tr:family', 'tr:letters', 'tr:digits', 'who:q', 'syl:q', 'word:q',
  'build:q', 'puz:q', 'mem:q', 'pat:q', 'odd:q', 'shadow:q',
  'lvl:pick', 'lvl:locked', 'lvl:new2', 'lvl:new3', 'lvl:new4', 'lvl:new5', 'jk:pick', 'add:q4', 'sub:q4', 'bsk:vytis', 'maze:vytis', 'add:q2', 'add:q3', 'sub:q2', 'sub:q3', 'abc:miss',
  'bsk:mociute', 'bsk:senelis', 'bsk:mikas', 'bsk:benas', 'bsk:plus', 'bsk:more', 'bsk:less', 'bsk:done', 'mis:q', 'bub:q',
  'clap:q', 'clap:1', 'clap:2', 'clap:3', 'clap:4', 'clap:5', 'ord:q', 'ord:back', 'gone:look', 'gone:q', 'sim:q', 'sim:again', 'sort:q',
  'maze:mikas', 'maze:benas', 'maze:senelis', 'maze:mociute', 'maze:azuolas', 'maze:hint',
  'cat:fruit', 'cat:animals', 'cat:vehicles', 'cat:clothes', 'cat:veggies', 'cat:sea', 'cat:birds',
  ...[1, 2, 3, 4, 5, 6, 7, 8].map(i => 'ok:' + i), ...[1, 2, 3, 4].map(i => 'okd:' + i), ...[1, 2, 3, 4].map(i => 'no:' + i), ...[1, 2, 3].map(i => 'end:' + i)];

const screen = document.getElementById('screen');
let route = 'start';
let routeId = null;          // pasaulio arba žaidimo id
let greeted = false;
let nav = 0;                 // navigacijos numeris: naujas ekranas ar palietimas atšaukia ankstesnius laukiančius veiksmus

// ---------- navigacija ----------
// Android "atgal" neturi uždaryti žaidimo: laikome vieną "sargybos" įrašą istorijoje
// ir "atgal" paverčiame grįžimu vienu ekranu atgal.
function ensureGuard() { if (!history.state || !history.state.guard) history.pushState({ guard: 1 }, ''); }
window.addEventListener('popstate', () => { ensureGuard(); goBack(); });
function goBack() {
  if (route === 'game') screen._abort?.();
  else if (route === 'levels') { const w = WORLDS.find(x => x.id === GAMES[routeId].world); if (w.games.length > 1) showWorld(w.id); else showHub(); }
  else if (route === 'jokes') showJokeMenu();
  else if (['world', 'album', 'parent', 'jokemenu'].includes(route)) showHub();
}

function later(fn, ms) {
  const my = nav;
  setTimeout(() => { if (my === nav) fn(); }, ms);
}

function setScreen(cls) {
  nav++;
  audio.stop();
  screen._cleanup?.();
  screen._cleanup = null;
  screen._abort = null;
  screen.innerHTML = '';
  screen.className = 'screen ' + cls;
  // linksma muzika groja tik meniu languose, žaidimuose – tyla, kad vaikas girdėtų užduotį
  if (/^(hub|world|levels|album)\b/.test(cls)) music.play(); else music.stop();
}

function iconNode(icon, cls = '') {
  if (icon.startsWith('@')) return avatar(icon.slice(1), 'icon-av ' + cls);
  if (specialPic(icon)) return pic(icon, 'icon-svg ' + cls);
  return el('span', 'icon ' + cls, icon);
}

// ---------- pradžia ----------
function showStart() {
  setScreen('start');
  route = 'start';
  const m = mascot('big bounce');
  const title = el('h1', 'title', 'Domanto<br>mokyklėlė');
  const fam = el('div', 'start-family');
  ['senelis', 'mociute', 'tetis', 'mama', 'domantas', 'azuolas', 'vytis', 'mikas', 'benas'].forEach((id, i) => {
    const a = avatar(id, 'start-av');
    a.style.animationDelay = i * 0.1 + 's';
    fam.appendChild(a);
  });
  // 'click', ne pointerdown: liečiant tik jis laikomas naudotojo veiksmu (visas ekranas, garsas)
  const play = button('play', '▶');
  play.addEventListener('click', () => {
    audio.unlockAudio();
    if (!matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    }
    keepAwake();
    navigator.storage?.persist?.().catch(() => {});   // kad naršyklė neišvalytų nuotraukų ir pažangos
    showHub();
  });
  screen.append(m, title, fam, play);
}

// ---------- pagrindinis ekranas ----------
function showHub() {
  setScreen('hub');
  route = 'hub';
  ensureGuard();
  const head = el('div', 'hub-head');
  const me = el('div', 'me');
  me.append(avatar('domantas', 'me-av'), el('span', 'me-name', 'DOMANTAS'));
  const stars = el('div', 'pill stars', `⭐ <b>${store.totalStars()}</b>`);
  const album = button('pill album-btn', `📒 <b>${store.getState().stickers.length}</b>`, () => showAlbum());
  head.append(me, stars, album, parentLock());

  const grid = el('div', 'world-grid');
  WORLDS.forEach((w, i) => {
    const t = button('world-tile', '', () => {
      audio.sfx.tap();
      if (w.id === 'jokes') showJokeMenu();
      else if (w.games.length === 1) showLevels(w.games[0]);      // viena veikla – iškart lygiai
      else showWorld(w.id);
    });
    t.style.setProperty('--c', w.color);
    t.style.animationDelay = i * 0.05 + 's';
    const wStars = w.games.reduce((a, g) => a + (store.getState().stars[g] || 0), 0);
    t.append(iconNode(w.icon, 'wt-icon'), el('span', 'wt-title', w.title), el('span', 'wt-stars', wStars ? '⭐ ' + wStars : ''));
    grid.appendChild(t);
  });

  const guide = el('div', 'hub-guide');
  const m = mascot('mid');
  const bubble = el('div', 'bubble');
  guide.append(m, bubble);
  audio.setCaptionElement(bubble);
  const offSpeak = audio.onSpeaking(on => m.classList.toggle('talking', on));
  screen._cleanup = offSpeak;
  tap(m, () => audio.say(greeted ? 'hub' : 'hi'));

  screen.append(head, grid, guide);

  if (store.timeIsUp()) { showRest(); return; }
  if (!greeted) {
    greeted = true;
    const s = store.getState(); s.visits++; store.save();
    later(() => audio.say(s.visits > 1 ? 'hi2' : 'hi'), 350);
  } else later(() => audio.say('hub'), 300);
}

// Tėvų užraktas: laikyti 2 s, tada daugybos klausimas
function parentLock(onUnlock = () => parentGate()) {
  const b = el('button', 'lock', '🔒<i></i>');
  let t = null;
  const start = e => { e.preventDefault(); b.classList.add('holding'); t = setTimeout(() => { b.classList.remove('holding'); onUnlock(); }, 2000); };
  const cancel = () => { clearTimeout(t); b.classList.remove('holding'); };
  b.addEventListener('pointerdown', start);
  ['pointerup', 'pointerleave', 'pointercancel'].forEach(ev => b.addEventListener(ev, cancel));
  return b;
}

function parentGate(onOk = () => { setScreen('parent'); route = 'parent'; openParent(showHub); }) {
  audio.stop();
  const a = 3 + rnd(7), bb = 3 + rnd(7);
  const { card, close } = overlay('gate');
  card.append(el('div', 'gate-title', 'Tėvams'), el('div', 'gate-q', `${a} × ${bb} = ?`));
  const disp = el('div', 'gate-disp', '');
  const pad = el('div', 'gate-pad');
  let val = '';
  const upd = () => (disp.textContent = val || ' ');
  [1, 2, 3, 4, 5, 6, 7, 8, 9, '⌫', 0, '✔'].forEach(k => {
    pad.appendChild(button('key', String(k), () => {
      if (k === '⌫') val = val.slice(0, -1);
      else if (k === '✔') { close(); if (Number(val) === a * bb) onOk(); return; }
      else if (val.length < 3) val += k;
      upd();
    }));
  });
  const x = button('round close-x', '✕', close);
  card.append(disp, pad, x);
  upd();
}

// ---------- pasaulis ----------
function showWorld(id) {
  const w = WORLDS.find(x => x.id === id);
  setScreen('world theme-' + id);
  route = 'world';
  ensureGuard();
  const top = el('div', 'world-top');
  top.append(button('round home', '<span>⬅</span>', goBack), iconNode(w.icon, 'lv-title-icon'), el('h2', 'world-title', w.title));
  const grid = el('div', 'game-grid n' + w.games.length);
  w.games.forEach((g, i) => {
    const [title, icon] = GAME_INFO[g];
    const lvl = store.unlocked(g), stars = store.getState().stars[g] || 0;
    const t = button('game-tile', '', () => { audio.sfx.tap(); showLevels(g); });
    t.style.setProperty('--c', w.color);
    t.style.animationDelay = i * 0.06 + 's';
    const dots = el('span', 'lvl', LEVELS.map(l => `<i class="${l <= lvl ? 'on' : ''}"></i>`).join(''));
    t.append(iconNode(icon, 'gt-icon'), el('span', 'gt-title', title), el('span', 'gt-foot', (stars ? '⭐ ' + stars : '') ), dots);
    grid.appendChild(t);
  });
  screen.append(top, grid);
  audio.say('wd:' + id);
}

// ---------- lygio pasirinkimas ----------
const LEVELS = Array.from({ length: store.MAX_LEVEL }, (_, i) => i + 1);
const LEVEL_ICONS = ['🌱', '🌿', '🌳', '🚀', '👑'];
function showLevels(g, fresh = 0) {
  const world = GAMES[g].world;
  setScreen('levels theme-' + world);
  route = 'levels'; routeId = g;
  ensureGuard();
  const [title, icon, desc] = GAME_INFO[g];
  const top = el('div', 'world-top');
  const h = el('h2', 'world-title', title);
  top.append(button('round home', '<span>⬅</span>', goBack), iconNode(icon, 'lv-title-icon'), h);
  const row = el('div', 'level-row');
  const max = store.unlocked(g), cur = Math.min(max, store.level(g));
  LEVELS.forEach(l => {
    const locked = l > max;
    const b = button('level-card l' + l + (locked ? ' locked' : '') + (l === (fresh || cur) && !locked ? ' cur' : ''), '', () => {
      if (locked) { audio.sfx.bad(); animate(b, 'shake', 500); audio.say('lvl:locked'); return; }
      audio.sfx.tap();
      store.chooseLevel(g, l);
      openGame(g);
    });
    b.dataset.level = l;
    const stars = store.best(g, l);
    b.append(el('span', 'lv-icon', locked ? '🔒' : LEVEL_ICONS[l - 1]), el('span', 'lv-num', String(l)), el('span', 'lv-desc', desc[l - 1]),
      el('span', 'lv-stars', [1, 2, 3].map(i => `<i class="${i <= stars ? 'on' : ''}">★</i>`).join('')));
    b.style.animationDelay = l * 0.08 + 's';
    row.appendChild(b);
  });
  screen.append(top, row);
  audio.say('g:' + g, 'lvl:pick');
}

// ---------- žaidimas ----------
async function openGame(id) {
  const game = GAMES[id];
  if (!game) return;
  ensureGuard();
  let r;
  do {
    if (store.timeIsUp()) { showRest(); return; }
    setScreen('game');
    route = 'game'; routeId = id;
    r = await runGame(screen, game);
    if (r === 'next') store.chooseLevel(id, store.level(id) + 1);
  } while (r === 'again' || r === 'next');
  showLevels(id);
}

// ---------- juokeliai ----------
function showJokeMenu() {
  setScreen('world theme-jokes');
  route = 'jokemenu';
  ensureGuard();
  const w = WORLDS.find(x => x.id === 'jokes');
  const top = el('div', 'world-top');
  top.append(button('round home', '<span>⬅</span>', goBack), el('h2', 'world-title', `${w.icon} ${w.title}`));
  const grid = el('div', 'game-grid n2');
  JOKE_SETS.forEach((set, i) => {
    const t = button('game-tile joke-set', '', () => { audio.sfx.tap(); showJokes(set); });
    t.style.setProperty('--c', i ? '#E8703A' : w.color);
    t.style.animationDelay = i * 0.06 + 's';
    const n = el('span', 'gt-foot');
    loadJokes(set).then(l => { n.textContent = `${l.length} juokelių`; }).catch(() => {});
    t.append(iconNode(set.icon, 'gt-icon'), el('span', 'gt-title', set.title), n);
    grid.appendChild(t);
  });
  screen.append(top, grid);
  audio.say('wd:jokes', 'jk:pick');
}
async function showJokes(set) {
  const my = ++nav;
  const list = await loadJokes(set);
  if (my !== nav) return;
  if (store.timeIsUp()) { showRest(); return; }
  setScreen('jokes theme-jokes');
  route = 'jokes';
  ensureGuard();
  buildJokes(screen, set, list, { onBack: goBack, canGoOn: () => { if (store.timeIsUp()) { showRest(); return false; } return true; } });
}

// ---------- lipdukų albumas ----------
function showAlbum() {
  setScreen('album');
  route = 'album';
  ensureGuard();
  const owned = new Set(store.getState().stickers);
  const top = el('div', 'world-top');
  top.append(button('round home', '<span>⬅</span>', goBack), el('h2', 'world-title', `📒 Lipdukai ${owned.size} / ${STICKERS.length}`));
  const grid = el('div', 'album-grid');
  STICKERS.forEach((s, i) => {
    const has = owned.has(i);
    const c = el('button', 'sticker' + (has ? ' has' : ''), has ? s : '?');
    c.style.animationDelay = i * 0.02 + 's';
    if (has) tap(c, () => { audio.sfx.sparkle(); animate(c, 'wiggle', 600); });
    grid.appendChild(c);
  });
  screen.append(top, grid);
  audio.say('album');
  if (owned.size === STICKERS.length) confetti();
}

// ---------- poilsio ekranas ----------
function showRest() {
  setScreen('rest');
  route = 'rest';
  const m = mascot('big sleepy');
  // tėvai gali pratęsti 15 min. per užraktą
  const lock = parentLock(() => parentGate(() => { store.extendToday(15); showHub(); }));
  screen.append(m, el('h1', 'title', 'Laikas pailsėti!'), el('div', 'zzz', '😴'), lock);
  later(() => audio.say('rest'), 400);
}

// ---------- ekrano budrumas, žaidimo laikas ----------
let wakeLock = null;
async function keepAwake() {
  try { wakeLock = await navigator.wakeLock?.request('screen'); } catch {}
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    if (route !== 'start') keepAwake();
    if (['hub', 'world', 'levels', 'album'].includes(route)) music.play();
  } else { audio.stop(); music.stop(); }
});
setInterval(() => {
  if (document.visibilityState === 'visible' && (route === 'game' || route === 'jokes')) store.addPlayTime(15);
}, 15000);

// Apsauga nuo atsitiktinio priartinimo / kontekstinio meniu
document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('gesturestart', e => e.preventDefault());

// ---------- paleidimas ----------
async function boot() {
  document.body.classList.toggle('no-captions', !store.getState().settings.captions);
  music.setEnabled(store.getState().settings.music);
  music.prepare();
  await Promise.all([audio.initAudio(), loadPhotos()]);
  loadRecordings();
  const extra = audio.loadExtra();
  loadQuiz().catch(() => {}); JOKE_SETS.forEach(s => loadJokes(s).catch(() => {})); englishGames.loadWords().catch(() => {});
  // frazių patikra (kūrimo metu)
  const missing = [...requiredPhraseIds(), ...STATIC_PHRASES].filter(id => !audio.phraseText(id));
  if (missing.length) console.warn('Trūksta frazių:', missing);
  window.__dm = { GAMES, missing, VERSION, store, audio, music, open: openGame, hub: showHub, levels: showLevels, world: showWorld, jokes: i => showJokes(JOKE_SETS[i]), extra };
  showStart();
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
}
boot();
