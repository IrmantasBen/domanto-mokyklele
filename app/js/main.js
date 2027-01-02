// Domanto mokyklėlė – ekranai ir navigacija.
import * as audio from './audio.js';
import * as store from './store.js';
import * as music from './music.js';
import { WORLDS, GAME_INFO, requiredPhraseIds, rnd } from './data.js';
import { el, button, tap, animate, overlay } from './ui.js';
import { avatar, pic, loadPhotos } from './art.js';
import { MASCOTS, mascot, mascotId, chooseMascot } from './mascots.js';
import { specialPic } from './pics.js';
import { runGame } from './engine.js';
import * as praise from './praise.js';
import * as update from './update.js';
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
import * as dotsGames from './games/dots.js';
import * as scienceGames from './games/science.js';
import * as natureGames from './games/nature.js';
import * as tuneGames from './games/tunes.js';
import * as healthGames from './games/health.js';
import * as cityGames from './games/cities.js';
import * as bodyGames from './games/body.js';
import { JOKE_SETS, loadJokes, buildJokes } from './jokes.js';
import { showAdventure } from './adventure.js';
import { showStories, loadStories } from './stories.js';
import { showDraw } from './draw.js';
import { showDuel } from './duel.js';
import { showMove, playMoves } from './move.js';
import { showHome, goal, goalBar, itemPic, canMove } from './home.js';
import { showAlbums, giftReady } from './albums.js';
import { showStudio, showPiano } from './studio.js';
import { showFamily } from './family.js';
import { showPet, petFace, petBadge, petReady, petName } from './pet.js';
import { showMissions, missionsReady, missionDots } from './missions.js';
import { showBooks } from './book.js';
import { showTown, townBadge, townGoal, BUILD_IDS } from './town.js';
import { showGift, waiting as giftWaiting } from './jobs.js';
import { showTravel, showPassport, loadTravel } from './travel.js';
import { showCode, showWater, codeCount, CODE_ALL, cups, CUPS } from './habits.js';
import { showBody, bodySeen, LAYERS } from './body.js';
import { showEncyc, loadFacts } from './encyc.js';
import { eggSVG } from './pet-art.js';

export const VERSION = '1.17.0';                               // tokia pati ir sw.js

const GAMES = { ...numbers, ...letters, ...tracing, ...reading, ...shapes, ...memory, ...logic, ...basketGames, ...bubbleGames, ...recall, ...mazeGames, ...quizGames, ...dailyGames, ...robotGames, ...diffGames, ...englishGames, ...carGames, ...parkingGames, ...dotsGames, ...scienceGames, ...natureGames, ...tuneGames, ...healthGames, ...cityGames, ...bodyGames };
for (const k of Object.keys(GAMES)) if (!GAMES[k] || !GAMES[k].play) delete GAMES[k];

// Skiltys su savo langu (kitos – žaidimų sąrašas)
const OWN_SCREEN = { jokes: () => showJokeMenu(), stories: () => showStories(app), draw: () => showDraw(app), duel: () => showDuel(app), move: () => showMove(app), studio: () => showStudio(app), family: () => showFamily(app), travel: () => showTravel(app), encyc: () => showEncyc(app) };
// Papildoma plytelė skilties žaidimų sąraše: ne raundas, o atskiras langas
const EXTRA = {
  manners: { icon: '📜', title: 'Mano kodeksas', open: () => showCode(app), foot: () => `⭐ ${codeCount()} / ${CODE_ALL}` },
  body: { icon: 'bs:griauciai', title: 'Kūno rentgenas', open: () => showBody(app), foot: () => `👀 ${bodySeen()} / ${LAYERS.length}` },
  health: { icon: '💧', title: 'Mano vanduo', open: () => showWater(app), foot: () => `${cups()} / ${CUPS}` },
};

const STATIC_PHRASES = ['hi', 'hi2', 'hub', 'rest', 'time:5', 'time:1', 'break:q', 'mas:pick', 'mas:invite', 'mus:pick', ...MASCOTS.map(m => 'mas:' + m.id),
  'adv:hi', 'adv:next:1', 'adv:next:2', 'adv:next:3', 'adv:order', 'adv:chest', 'adv:treasure', 'adv:more', 'adv:new', 'count:pick', 'more:q', 'less:q', 'add:q', 'sub:q', 'bal:q', 'bal:back',
  'abc:q', 'findlow:q', 'first:q', 'tr:q', 'tr:start', 'tr:name', 'tr:family', 'tr:letters', 'tr:digits', 'who:q', 'syl:q', 'word:q',
  'build:q', 'puz:q', 'mem:q', 'pat:q', 'odd:q', 'shadow:q',
  'lvl:pick', 'lvl:locked', 'lvl:new2', 'lvl:new3', 'lvl:new4', 'lvl:new5', 'jk:pick', 'add:q4', 'sub:q4', 'bsk:vytis', 'maze:vytis', 'add:q2', 'add:q3', 'sub:q2', 'sub:q3', 'abc:miss',
  'bsk:mociute', 'bsk:senelis', 'bsk:mikas', 'bsk:benas', 'bsk:plus', 'bsk:more', 'bsk:less', 'bsk:done', 'mis:q', 'bub:q',
  'clap:q', 'clap:1', 'clap:2', 'clap:3', 'clap:4', 'clap:5', 'ord:q', 'ord:back', 'gone:look', 'gone:q', 'sim:q', 'sim:again', 'sort:q',
  'maze:mikas', 'maze:benas', 'maze:senelis', 'maze:mociute', 'maze:azuolas', 'maze:hint',
  'cat:fruit', 'cat:animals', 'cat:vehicles', 'cat:clothes', 'cat:veggies', 'cat:sea', 'cat:birds',
  ...['no', 'ok', 'okd', 'endp', 'end', 'endk'].map(k => k + ':1')];        // kiti pagyrimai – antrame pakete

const screen = document.getElementById('screen');
let route = 'start';
let routeId = null;          // žaidimo id
let routeBack = null;        // kur grįžtama paspaudus ⬅ arba planšetės „atgal“
let greeted = false;
let invited = false;         // ar šį kartą jau pakviesta išsirinkti vedlį
let nav = 0;                 // navigacijos numeris: naujas ekranas ar palietimas atšaukia ankstesnius laukiančius veiksmus

// ---------- navigacija ----------
// Android "atgal" neturi uždaryti žaidimo: laikome vieną "sargybos" įrašą istorijoje
// ir "atgal" paverčiame grįžimu vienu ekranu atgal.
let guarded = false;         // įrašas dedamas ir po perkrovimo: po senuoju gali nieko nebebūti
function ensureGuard() { if (!guarded) { guarded = true; history.pushState({ guard: 1 }, ''); } }
window.addEventListener('popstate', () => { guarded = false; ensureGuard(); goBack(); });
function goBack() {
  const o = document.querySelector('.overlay');
  if (o) { if (!o.classList.contains('reward')) o.remove(); return; }    // „atgal“ pirmiausia uždaro atidarytą langelį
  if (route === 'game') screen._abort?.();
  else routeBack?.();
}
// Atidaro langą. Jei laikas baigėsi, vietoj jo rodo poilsio ekraną ir grąžina false.
function enter(cls, name, back = showHub) {
  if (blocked()) { showRest(); return false; }
  setScreen(cls);
  route = name; routeBack = back;
  ensureGuard();
  return true;
}
function blocked() {
  if (!store.isLocked() && store.remaining() <= 0) store.lock();
  return store.isLocked();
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
  menu = /^(hub|world|levels|album|adventure|mascots|house|pet-screen|missions|town)\b/.test(cls) && !/theme-studio/.test(cls);
  if (menu) music.play(); else music.stop();
}
let menu = false;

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
  offerUpdate();
}

// Kai nauja versija jau parsiųsta, abiejuose pradžios languose atsiranda mygtukas; jį paspaudus žaidimas persikrauna
function offerUpdate() {
  const box = route === 'start' ? screen : route === 'hub' ? screen.querySelector('.hub-head') : null;
  if (!box || !update.ready() || box.querySelector('.update-btn')) return;
  const b = button('update-btn', '✨ <b>Yra naujovių – atnaujinti</b>', () => { audio.stop(); music.stop(); update.apply(); });
  box.insertBefore(b, box.querySelector('.time-pill'));
  box.classList.add('upd');
}
update.onChange(offerUpdate);

// ---------- pagrindinis ekranas ----------
function showHub() {
  if (!enter('hub', 'hub', null)) return;
  const head = el('div', 'hub-head');
  const me = el('div', 'me');
  me.append(avatar('domantas', 'me-av'), el('span', 'me-name', 'DOMANTAS'));
  const stars = button('pill stars', `⭐ <b>${store.purse()}</b>`, () => { audio.sfx.tap(); showTown(app); });      // tiek dar galima išleisti: miestelyje yra visos žvaigždučių vietos
  const album = button('pill album-btn' + (giftReady() ? ' gift' : ''), `${giftReady() ? '🎁' : '📒'} <b>${store.getState().stickers.length + store.getState().shiny.length}</b>`, () => { audio.sfx.flip(); showAlbums(app); });
  const time = el('div', 'pill time-pill');
  const tune = button('pill tune-btn', '🎵 <b>Muzika</b>', () => { audio.sfx.tap(); showTunes(); });
  tune.hidden = !store.getState().settings.music;                // tėvai gali muziką išjungti
  head.append(me, time, tune, stars, album, parentLock());
  setTimeout(offerUpdate);

  const grid = el('div', 'world-grid');
  WORLDS.forEach((w, i) => {
    const t = button('world-tile', '', () => {
      audio.sfx.tap();
      if (OWN_SCREEN[w.id]) OWN_SCREEN[w.id]();
      else if (w.games.length === 1) showLevels(w.games[0]);      // viena veikla – iškart lygiai
      else showWorld(w.id);
    });
    t.dataset.world = w.id;
    t.style.setProperty('--c', w.color);
    t.style.animationDelay = i * 0.05 + 's';
    const wStars = [...new Set([...w.games, w.id])].reduce((a, g) => a + (store.getState().stars[g] || 0), 0);
    t.append(iconNode(w.icon, 'wt-icon'), el('span', 'wt-title', w.title), el('span', 'wt-stars', wStars ? '⭐ ' + wStars : ''));
    grid.appendChild(t);
  });

  const st = store.getState(), last = st.adventure;
  const a = last && (last.day === store.today() || last.done && !last.chest) ? last : null;      // nebaigtas nuotykis tęsiamas ir kitą dieną
  const adv = button('adv-btn' + (a?.chest ? ' done' : ''), '', () => { audio.sfx.tap(); showAdventure(app); });
  adv.append(el('span', 'adv-btn-icon', '🗺️'), el('b', '', a?.chest ? 'Naujas nuotykis' : 'Dienos nuotykis'),
    a?.chest ? el('span', 'adv-btn-n', `💎 <b>${a.n || 1}</b>`) : el('span', 'adv-btn-dots', (a?.stops || [1, 2, 3, 4, 5, 6, 7]).map((_, i) => `<i class="${i < (a?.done || 0) ? 'on' : ''}"></i>`).join('')));

  const dream = goal(), house = button('house-btn', '', () => { audio.sfx.tap(); showHome(app, canMove() ? 'move' : dream?.item.cat); });
  if (canMove()) house.appendChild(el('span', 'house-move', '🚚'));
  house.append(el('span', 'house-icon', '🏠'), el('b', '', 'Namelis'));
  if (dream) {                                                 // kam taupoma ir kiek jau sutaupyta
    const d = el('span', 'dream' + (dream.have >= dream.need ? ' ready' : ''));
    d.append(itemPic(dream.item)); d.insertAdjacentHTML('beforeend', goalBar(dream));
    house.append(d);
  }

  const p = st.pet, pet = button('pet-btn' + (petReady(p) || !p ? ' ready' : ''), '', () => { audio.sfx.tap(); showPet(app); });
  pet.append(el('span', 'pet-btn-face', p ? petFace(p) : eggSVG('vienaragis', 0)), el('b', '', !p ? 'Augintinis' : p.stage ? petName(p) : 'Kiaušinis'));
  if (petBadge()) pet.appendChild(el('span', 'pet-btn-mark', petBadge()));

  const mis = button('mis-btn' + (missionsReady() ? ' ready' : ''), '', () => { audio.sfx.tap(); showMissions(app); });
  mis.append(el('span', 'mis-btn-icon', missionsReady() ? '🎁' : '🎯'), el('b', '', 'Misijos'),
    el('span', 'mis-btn-dots', missionDots().map(v => `<i style="--v:${Math.round(100 * v)}%"${v === 1 ? ' class="on"' : ''}></i>`).join('')));

  const badge = townBadge(), tg = townGoal(), town = button('town-btn' + (badge ? ' ready' : ''), '', () => { audio.sfx.tap(); showTown(app); });
  town.append(el('span', 'mis-btn-icon', '🏙️'), el('b', '', 'Miestelis'), badge ? el('span', 'town-mark', badge) : el('span', 'town-n', tg ? goalBar(tg) : `${Object.keys(st.town.built).length} / ${BUILD_IDS.length}`));

  const guide = el('div', 'hub-guide');
  const m = mascot('mid');
  const bubble = el('div', 'bubble');
  const change = button('mas-change', '🔄', () => { audio.sfx.tap(); showMascots(); });
  guide.append(m, bubble, change);
  audio.setCaptionElement(bubble);
  const offSpeak = audio.onSpeaking(on => m.classList.toggle('talking', on));
  screen._cleanup = offSpeak;
  tap(m, () => audio.say('hub'));

  screen.append(head, adv, house, pet, town, mis, grid, guide);
  updateTime();

  if (giftWaiting().length) { later(() => showGift(showHub), 450); return; }                    // tėvai skyrė žvaigždučių už darbus
  if (store.breakDue()) { later(() => offerBreak().then(yes => { if (yes) showMove(app); }), 500); return; }
  if (!greeted) {
    greeted = true;
    st.visits++; store.save();
    const invite = !st.mascot && !invited;
    invited = true;
    if (invite) change.classList.add('fresh');
    later(() => audio.say(st.visits > 1 ? 'hi2' : 'hi', invite ? 'mas:invite' : null), 350);
  } else later(() => audio.say('hub'), 300);
}

// ---------- vedlio pasirinkimas ----------
function showMascots() {
  if (!enter('mascots', 'mascots')) return;
  const top = el('div', 'world-top');
  top.append(button('round home', '<span>⬅</span>', goBack), el('h2', 'world-title', 'Kas tau padės?'));
  const grid = el('div', 'mas-grid many');
  MASCOTS.forEach((x, i) => {
    const c = button('mas-card' + (x.id === mascotId() ? ' cur' : ''), '', () => {
      const again = c.dataset.met;                                             // pirmą kartą prisistato, vėliau – pagiria savo balsu
      chooseMascot(x.id);
      grid.querySelectorAll('.cur').forEach(n => n.classList.remove('cur'));
      c.classList.add('cur'); c.dataset.met = 1;
      audio.stop(); audio.sfx[x.id](); animate(c.querySelector('.mascot'), 'joy', 900);
      later(() => audio.say(again ? praise.guidePraise(x.id) : 'mas:' + x.id), 750);
    });
    c.dataset.id = x.id;
    c.style.setProperty('--c', x.color); c.style.animationDelay = i * 0.03 + 's';
    c.append(mascot('', x.id), el('b', '', x.name));
    grid.appendChild(c);
  });
  screen._cleanup = audio.onSpeaking(on => grid.querySelectorAll('.mascot').forEach(n => n.classList.toggle('talking', on && n.parentNode.classList.contains('cur'))));
  top.append(button('ok-btn mas-done', '✔', () => { audio.sfx.good(); showHub(); }));
  screen.append(top, grid);
  audio.say('mas:pick');
}

// ---------- fono muzikos pasirinkimas ----------
function showTunes() {
  if (!enter('mascots tunes', 'tunes')) return;
  const top = el('div', 'world-top');
  top.append(button('round home', '<span>⬅</span>', goBack), el('h2', 'world-title', 'Kokia muzika gros?'));
  const own = music.ownTune(), grid = el('div', 'mas-grid tunes7'), my = nav;
  if (!own) {                                                  // savos melodijos dar nėra – kvietimas ją sukurti
    const c = button('mas-card own-new', '<span class="tune-icon">🎼</span><span class="own-plus">+</span><b>Mano melodija</b>', () => { audio.sfx.tap(); showPiano(app); audio.say('stu:own'); });
    c.style.setProperty('--c', '#FFC9E3'); c.style.animationDelay = '.36s';
    grid.appendChild(c);
  }
  [...music.TUNES, ...(own ? [own] : [])].forEach((x, i) => {
    const c = button('mas-card' + (x.id === music.tuneId() ? ' cur' : ''), '', () => {
      store.getState().settings.tune = x.id; store.save();
      grid.querySelectorAll('.cur').forEach(n => n.classList.remove('cur'));
      c.classList.add('cur');
      audio.stop();                                              // vedlys nutyla, kad girdėtųsi melodija
      music.setTune(x.id);
    });
    c.dataset.id = x.id;
    c.style.setProperty('--c', x.color); c.style.animationDelay = i * 0.06 + 's';
    c.append(el('span', 'tune-icon', x.icon), el('span', 'tune-bars', '<i></i><i></i><i></i><i></i>'), el('b', '', x.name));
    grid.appendChild(c);
  });
  if (!own) grid.appendChild(grid.firstChild);                 // kvietimas – gale
  screen.append(top, grid, button('ok-btn mas-ok', '✔', () => { audio.sfx.good(); showHub(); }));
  audio.say('mus:pick');
  music.prepareAll(() => my === nav);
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

function openParentZone(tab) {
  setScreen('parent');
  route = 'parent'; routeBack = showHub;
  ensureGuard();
  openParent({ onClose: showHub, onLock: () => { store.lock(); showRest(); }, onUnlock: () => unlockDialog(), tab });
}
function parentGate(onOk = () => openParentZone()) {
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
  if (!enter('world theme-' + id, 'world')) return;
  const top = el('div', 'world-top');
  top.append(button('round home', '<span>⬅</span>', goBack), iconNode(w.icon, 'lv-title-icon'), el('h2', 'world-title', w.title));
  const more = EXTRA[id], grid = el('div', 'game-grid n' + (w.games.length + (more ? 1 : 0)));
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
  if (more) {
    const t = button('game-tile extra', '', () => { audio.sfx.flip(); more.open(); });
    t.style.setProperty('--c', w.color); t.style.animationDelay = w.games.length * 0.06 + 's';
    t.append(iconNode(more.icon, 'gt-icon'), el('span', 'gt-title', more.title), el('span', 'gt-foot', more.foot()));
    grid.appendChild(t);
  }
  screen.append(top, grid);
  audio.say('wd:' + id);
}

// ---------- lygio pasirinkimas ----------
const LEVELS = Array.from({ length: store.MAX_LEVEL }, (_, i) => i + 1);
const LEVEL_ICONS = ['🌱', '🌿', '🌳', '🚀', '👑'];
function showLevels(g, fresh = 0) {
  const world = GAMES[g].world;
  const back = OWN_SCREEN[world] || (WORLDS.find(x => x.id === world).games.length > 1 ? () => showWorld(world) : showHub);
  if (!enter('levels theme-' + world, 'levels', back)) return;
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
  let r;
  do {
    if (!blocked() && store.breakDue() && await offerBreak() && !await playMoves(app, { count: 3, back: () => showLevels(id) })) return;
    r = await play(game);
    if (r === 'next') store.chooseLevel(id, store.level(id) + 1);
  } while (r === 'again' || r === 'next');
  showLevels(id);
}
// Vienas raundas; opts – trumpesniam nuotykio ar pasakos raundui (žr. engine.js)
async function play(game, opts) {
  if (blocked()) { showRest(); return 'abort'; }
  setScreen('game');
  route = 'game'; routeId = game.id; routeBack = null;
  ensureGuard();
  return runGame(screen, game, opts);
}

// ---------- juokeliai ----------
function showJokeMenu() {
  if (!enter('world theme-jokes', 'jokemenu')) return;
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
  if (!enter('jokes theme-jokes', 'jokes', showJokeMenu)) return;
  buildJokes(screen, set, list, { onBack: goBack, canGoOn: () => { if (blocked()) { showRest(); return false; } return true; } });
}


// ---------- poilsio ekranas ----------
// Atrakinti gali tik tėvai: palaikyti spyną 2 s, atsakyti į daugybos klausimą ir pasirinkti, kiek dar leisti žaisti
function showRest() {
  document.querySelectorAll('.overlay').forEach(o => o.remove());
  setScreen('rest');
  route = 'rest'; routeBack = null;
  ensureGuard();
  const lock = parentLock(() => parentGate(unlockDialog));
  const box = el('div', 'rest-lock');
  box.append(lock, el('span', '', 'Tėvams: palaikykite spyną 2 sekundes'));
  screen.append(mascot('big sleepy'), el('h1', 'title', 'Laikas pailsėti!'), el('div', 'zzz', '😴'),
    el('div', 'pill', `Šiandien žaista: <b>${timeText(store.playedToday())}</b>`), box);
  later(() => audio.say('rest'), 400);
}
function unlockDialog() {
  const { card, close } = overlay('gate unlock');
  const s = store.getState().settings, row = el('div', 'unlock-opts');
  const add = (label, v) => row.appendChild(button('key', label, () => { close(); store.unlock(v); showHub(); }));
  add('10 min.', 10); add('15 min.', 15); add('30 min.', 30); add('1 val.', 60);
  if (s.limitOn) add(`Visas laikas iš naujo (${timeText(store.limitSec())})`, 'full');
  add('Šiandien be ribos', 'free');
  row.appendChild(button('key set', '⚙️ Laiko nustatymai', () => { close(); openParentZone('Laikas'); }));
  card.append(el('div', 'gate-title', 'Kiek dar leisti žaisti?'), row, button('round close-x', '✕', close));
}

// ---------- judėjimo pertraukėlės pasiūlymas ----------
function offerBreak() {
  return new Promise(resolve => {
    const { card, close } = overlay('reward break');
    const row = el('div', 'reward-buttons'), m = mascot('mid');
    const off = audio.onSpeaking(on => m.classList.toggle('talking', on));
    const end = yes => { audio.stop(); off(); close(); store.breakDone(); resolve(yes); };
    row.append(button('big no', '✕', () => end(false)), button('big next', '✔', () => end(true)));
    card.append(m, el('div', 'reward-label', 'Pajudėkime!'), row);
    audio.sfx.bell();
    audio.say('break:q');
  });
}

// ---------- žaidimo laikas ----------
function timeText(sec) {
  const min = Math.max(0, Math.round(sec / 60)), h = Math.floor(min / 60);
  return h ? `${h} val.${min % 60 ? ` ${min % 60} min.` : ''}` : `${min} min.`;
}
function updateTime() {
  const p = screen.querySelector('.time-pill'); if (!p) return;
  const left = store.remaining();
  p.hidden = left === Infinity;
  if (left !== Infinity) { p.innerHTML = `⏳ <b>${Math.max(1, Math.ceil(left / 60))}</b> min.`; p.classList.toggle('low', left <= 300); }
}
const GRACE = 60;                                   // kiek sekundžių leidžiama pabaigti pradėtą veiklą
const ACTIVE = ['game', 'story', 'jokes', 'move', 'duel', 'draw', 'color', 'studio', 'book', 'fact'];
let lastTouch = Date.now(), lastTick = Date.now(), warned = 9, voice = null, speaking = false, quietSince = 0;
addEventListener('pointerdown', () => { lastTouch = Date.now(); }, { capture: true, passive: true });
audio.onSpeaking(on => { speaking = on; if (!on) quietSince = Date.now(); });

function tick() {
  const now = Date.now(), dt = Math.max(0, Math.min(2, (now - lastTick) / 1000));
  lastTick = now;
  // neskaičiuojama: išjungtas ekranas, tėvų langai, poilsis ir kai planšetė 3 min. niekieno neliečiama
  if (document.visibilityState !== 'visible' || ['start', 'parent', 'rest'].includes(route) || document.querySelector('.overlay.gate')) return;
  if (now - lastTouch > 180000 && !speaking) return;
  store.addPlayTime(dt);
  updateTime();
  const left = store.remaining();
  if (left > 300) { warned = 9; voice = null; return; }
  if (left <= 0) {
    if (ACTIVE.includes(route) && left > -GRACE) return;
    lockNow();
    return;
  }
  if (left <= 60 && warned > 1) warn(1, 'Liko 1 minutė');
  else if (left > 60 && warned > 5 && left + store.getState().play.used >= 900) warn(5, 'Liko 5 minutės');
  // įspėjimas pasakomas tik tada, kai niekas kitas nekalba
  if (voice && !speaking && now - quietSince > 1500 && route !== 'move') { audio.say(voice); voice = null; }
}
function warn(n, text) {
  warned = n; voice = 'time:' + n;
  audio.sfx.bell();
  toast(`⏳ ${text}`, 6000);
}
function toast(html, ms) {
  const t = el('div', 'toast', html);
  document.body.appendChild(t);
  setTimeout(() => t.remove(), ms);
}
// Ką augintiniui ar misijoms davė veikla be raundo (piešinys, pasaka, nuotykis…)
store.setNoteHandler(list => { document.querySelectorAll('.toast.note').forEach(t => t.remove()); toast(list.map(n => n.html).join('<br>'), 3500); document.body.lastChild.classList.add('note'); });
function lockNow() {
  store.lock();
  if (route !== 'game') showRest();
  else screen._abort?.();                           // žaidimas pats grįžta į meniu, o ten jau poilsio ekranas
}
setInterval(tick, 1000);

// ---------- ekrano budrumas ----------
let wakeLock = null;
async function keepAwake() {
  try { wakeLock = await navigator.wakeLock?.request('screen'); } catch {}
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') {
    if (route !== 'start') keepAwake();
    if (menu) music.play();
  } else { audio.stop(); music.stop(); }
});

// Apsauga nuo atsitiktinio priartinimo / kontekstinio meniu
document.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('gesturestart', e => e.preventDefault());

// Ko reikia atskiriems langams (pasakos, piešimas, nuotykis…)
const app = { screen, passport: () => showPassport(app), games: GAMES, later, enter, play, icon: iconNode, back: goBack, hub: showHub, levels: showLevels, go };
// Kur nuveda misija: 'world:reading', 'own:draw', 'adventure', 'pet', 'books'
function go(to) {
  const [kind, id] = to.split(':');
  if (kind === 'world') showWorld(id);
  else if (kind === 'own') OWN_SCREEN[id]();
  else ({ adventure: showAdventure, pet: showPet, books: showBooks })[kind](app);
}

// ---------- paleidimas ----------
async function boot() {
  document.body.classList.toggle('no-captions', !store.getState().settings.captions);
  music.setEnabled(store.getState().settings.music);
  music.setOwn(store.getState().song);
  music.setTune(store.getState().settings.tune);
  music.prepare();
  await Promise.all([audio.initAudio(), loadPhotos()]);
  loadRecordings();
  const extra = audio.loadExtra();
  loadQuiz().catch(() => {}); JOKE_SETS.forEach(s => loadJokes(s).catch(() => {})); englishGames.loadWords().catch(() => {}); loadStories().catch(() => {}); loadTravel().catch(() => {}); loadFacts().catch(() => {});
  // frazių patikra (kūrimo metu)
  const missing = [...requiredPhraseIds(), ...STATIC_PHRASES].filter(id => !audio.phraseText(id));
  if (missing.length) console.warn('Trūksta frazių:', missing);
  window.__dm = { GAMES, missing, VERSION, store, audio, praise, music, update, app, tick, route: () => route, open: openGame, hub: showHub, levels: showLevels, world: showWorld, album: () => showAlbums(app), jokes: i => showJokes(JOKE_SETS[i]), own: OWN_SCREEN, home: c => showHome(app, c), extra };
  showStart();
  const st = store.getState(), before = st.ver;
  if (before !== VERSION) {
    st.ver = VERSION; store.save();
    if (before || store.totalStars()) toast(`✅ Atnaujinta: ${VERSION} versija`, 6000);
  }
  // tik kai šios versijos balsas jau įkeltas į atmintį
  if ('serviceWorker' in navigator && location.protocol === 'https:') extra.catch(() => {}).then(() => update.start(VERSION));
}
boot();
