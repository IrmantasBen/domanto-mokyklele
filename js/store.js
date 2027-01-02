// Pažanga (localStorage) ir tėvų medija – nuotraukos, įrašai (IndexedDB). Viskas lieka tik planšetėje.
import { ALBUMS, STICKERS, albumRange } from './data.js';

const KEY = 'domanto-mokyklele-v1';
export const MAX_LEVEL = 5;
export const dayOf = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const today = () => dayOf(new Date());         // vietinė data (ne UTC), kad diena keistųsi vidurnaktį
export const dayAgo = n => { const d = new Date(); d.setDate(d.getDate() - n); return dayOf(d); };

const defaults = () => ({
  stars: {},        // žaidimas -> surinktos žvaigždutės
  rounds: {},       // žaidimas -> sužaistų raundų skaičius
  levels: {},       // žaidimas -> paskutinis pasirinktas lygis 1..5
  unlocked: {},     // žaidimas -> aukščiausias atrakintas lygis 1..5
  fiveLevels: true, // pažanga jau perkelta iš 3 lygių versijos
  best: {},         // žaidimas -> { lygis: geriausias žvaigždučių skaičius }
  stickers: [],     // surinkti lipdukai (indeksai STICKERS)
  shiny: [],        // blizgantys lipdukai – renkami, kai visi albumai pilni
  album: 0,         // kurį albumą vaikas dabar pildo
  gifts: [],        // albumai, už kuriuos dovana jau atsiimta
  packs: null,      // šiandien pirkti lipdukų pakeliai { day, n }
  // žaidimo laikas: sec – šiandien žaista, used – kiek sunaudota nuo ribos nustatymo ar atrakinimo,
  // grant – tėvų papildomai duotas laikas (s), free – šiandien be ribos, locked – užrakinta, sinceBreak – nuo pertraukėlės
  play: { day: today(), sec: 0, used: 0, grant: null, free: false, locked: false, sinceBreak: 0 },
  days: {},         // diena -> žaista sekundžių (paskutinės 14 dienų)
  mascot: null,     // pasirinktas vedlys (null – dar nesirinko, rodomas Giliukas)
  adventure: null,  // šios dienos nuotykis { day, theme, stops: [{ g, l }], done }
  adventures: 0,    // kiek nuotykių baigta
  treasures: [],    // nuotykių lobiai (indeksai TREASURES)
  stories: {},      // pasaka -> rastos pabaigos
  duel: null,       // paskutiniai žaidimo dviese žaidėjai
  learn: {},        // kaip sekasi atskiros raidės, skaičiai ir skiemenys (js/learn.js)
  log: {},          // diena -> { žaidimas: [raundai, užduotys, klaidos, žvaigždutės] } (paskutinės 14 dienų)
  spent: 0,         // kiek žvaigždučių išleista vedlio namelyje
  home: null,       // vedlio namelis (js/home.js)
  song: null,       // vaiko sukurta melodija (js/studio.js)
  pet: null,        // auginamas augintinis (js/pet.js)
  pets: [],         // užaugę augintiniai, gyvenantys sode
  others: [],       // kiti kartu auginami augintiniai: kol žaidžiama su st.pet, jų laikas sustoja
  nests: 0,         // kiek nupirkta papildomų lizdų
  tripSet: 0,       // kelinto kelionių rinkinio vietos jau įdėtos į st.tripBag (js/pet-trips.js)
  pranks: { seen: {}, bag: [] },   // augintinių išdaigos: kiek kartų kuri sutvarkyta ir kokios dar laukia (js/pet-mess.js)
  eggs: null,       // kiaušiniai, iš kurių dabar renkamasi
  cards: {},        // atvirukai iš augintinio kelionių: vieta -> kiek kartų (js/pet-trips.js)
  town: { built: {}, goal: null },   // miestelis: pastatas -> papuošimo lygis 1..3, taupomas pastatas (js/town.js)
  bank: [],         // taupyklės paršeliai { d: kada padėta }
  shelter: { steps: {}, hearts: 0 }, // prieglauda: gyvūnėlis -> kiek dovanų gavo; kiek iš viso padėta
  circus: { n: 0, bag: [] },         // cirkas: kiek kartų lankytasi, kokie numeriai dar nerodyti (js/circus.js)
  prizeGoal: null,  // prizas, kuriam taupoma (js/prizes.js; patys prizai – settings.shop)
  travel: null,     // kelionė po Lietuvą { at: kur dabar, by: kuo keliauja, s: { vieta: apsilankymai } } (js/travel.js)
  body: null,       // „Kūno rentgene“ jau apžiūrėti sluoksniai (js/body.js)
  facts: null,      // enciklopedija { r: { tema: perskaityti puslapiai }, m: { tema: medalis 1..3 } } (js/encyc.js)
  water: null,      // šiandien išgertos stiklinės { day, cups, grown } (js/habits.js)
  missions: null,   // savaitės misijos (js/missions.js)
  won: [],          // laimėti tėvų prizai { day, text, icon, given }
  awards: [],       // tėvų skirtos žvaigždutės už darbus { id, d, icon, text, stars, say, job, seen } (js/jobs.js; darbų sąrašas – settings.jobs)
  settings: { limitOn: false, limitN: 30, limitUnit: 'min', relock: 'parent', breakEvery: 0, captions: true, music: true, tune: 'saule' },
  visits: 0,
});

let state = load();

// ---- įvykiai ----
// Augintinis ir misijos klausosi, kas nuveikta: 'round' ({ game, tasks, stars }), 'adventure', 'move', 'story', 'draw', 'book', 'pet', 'travel', 'fact'.
// Klausytojas gali grąžinti žinutes { html, say }: jas parodo raundo pabaigos langas, o jei jo nėra – trumpas pranešimas viršuje.
const listeners = new Set();
let notes = [], noteTimer = null, showNotes = null;
export const onEvent = fn => { listeners.add(fn); };
export const setNoteHandler = fn => { showNotes = fn; };
export function takeNotes() { const n = notes; notes = []; clearTimeout(noteTimer); return n; }
export function emit(kind, data = {}) {
  for (const f of listeners) notes.push(...[f(kind, data) || []].flat());
  save();
  clearTimeout(noteTimer);
  if (notes.length) noteTimer = setTimeout(() => { const n = takeNotes(); if (n.length) showNotes?.(n); }, 80);
}

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s) {
      // iki 1.4.0 buvo 3 lygiai: kas trečiąjį jau įveikė, tam iškart atsirakina ketvirtas
      if (!s.fiveLevels) for (const g in s.best || {}) if (s.best[g][3] >= 2 && s.unlocked?.[g] === 3) s.unlocked[g] = 4;
      const d = defaults(), settings = { ...d.settings, ...(s.settings || {}) };
      // iki 1.5.0 riba buvo tik dienos minutėmis
      if (settings.dailyLimit > 0) { settings.limitOn = true; settings.limitN = settings.dailyLimit; settings.limitUnit = 'min'; }
      delete settings.dailyLimit;
      const play = { ...d.play, ...(s.play || (s.playDay === d.play.day ? { sec: s.playSec || 0, used: s.playSec || 0 } : {})) };
      delete s.playDay; delete s.playSec;
      return { ...d, ...s, fiveLevels: true, settings, play };
    }
  } catch {}
  return defaults();
}
export function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} }
export const getState = () => state;

export function level(game) { return state.levels[game] || 1; }
export function unlocked(game) { return Math.max(state.unlocked[game] || 1, state.levels[game] || 1); }
export function best(game, l) { return state.best[game]?.[l] || 0; }
// Vaiko pasirinktas lygis (tik atrakintas)
export function chooseLevel(game, l) { state.levels[game] = Math.max(1, Math.min(unlocked(game), l)); save(); }
// Tėvų nustatytas lygis: atrakina iki jo, aukštesnius užrakina
export function setLevel(game, l) { l = Math.max(1, Math.min(MAX_LEVEL, l)); state.levels[game] = l; state.unlocked[game] = l; save(); }

// Raundo pabaiga: žvaigždutės, naujo lygio atrakinimas, lipdukas
export function finishRound(game, tasks, mistakes) {
  const stars = starsFor(tasks, mistakes);
  state.stars[game] = (state.stars[game] || 0) + stars;
  state.rounds[game] = (state.rounds[game] || 0) + 1;
  const lvl = level(game);
  state.best[game] = { ...state.best[game], [lvl]: Math.max(best(game, lvl), stars) };
  // kitas lygis atsirakina, kai šis įveiktas bent dviem žvaigždutėmis
  let newLevel = 0;
  if (stars >= 2 && lvl < MAX_LEVEL && unlocked(game) === lvl) { newLevel = lvl + 1; state.unlocked[game] = newLevel; }
  const nextLevel = lvl < MAX_LEVEL && unlocked(game) > lvl ? lvl + 1 : 0;
  const got = giveSticker();
  logRound(game, tasks, mistakes, stars);
  return { stars, ...got, newLevel, nextLevel };
}

// ---- lipdukai ----
const pickOne = a => a[Math.floor(Math.random() * a.length)];
const lacking = (i, have) => albumRange(i).filter(x => !have.includes(x));
export const allCollected = () => ALBUMS.every((_, i) => !lacking(i, state.stickers).length);
// Pildomas albumas. Kai jis pilnas, pereinama prie kito nepilno; kai pilni visi – renkami blizgantys.
export function activeAlbum() {
  const have = allCollected() ? state.shiny : state.stickers;
  if (ALBUMS[state.album] && lacking(state.album, have).length) return state.album;
  const next = ALBUMS.findIndex((_, i) => lacking(i, have).length);
  return next < 0 ? state.album : next;
}
export function chooseAlbum(i) { state.album = i; save(); }
export function giveSticker() {
  const shiny = allCollected(), have = shiny ? state.shiny : state.stickers, album = activeAlbum(), missing = lacking(album, have);
  if (!missing.length) return { sticker: pickOne(STICKERS.map((_, i) => i)), isNew: false, shiny: true, album, albumDone: false };       // surinkta viskas
  const sticker = pickOne(missing);
  have.push(sticker);
  return { sticker, isNew: true, shiny, album, albumDone: missing.length === 1 };
}

// Veikla be lygių ir lipduko (nuotykio stotelė, pasakos klausimai, žaidimas dviese): tik žvaigždutės
export function addStars(id, stars) {
  state.stars[id] = (state.stars[id] || 0) + stars;
  state.rounds[id] = (state.rounds[id] || 0) + 1;
  save();
}
export const starsFor = (tasks, mistakes) => (mistakes <= 1 ? 3 : mistakes <= Math.ceil(tasks / 2) + 1 ? 2 : 1);

export function totalStars() { return Object.values(state.stars).reduce((a, b) => a + b, 0); }
// Žvaigždutės, kurias dar galima išleisti namelyje (surinktų skaičius ir lygiai nuo pirkinių nesikeičia)
export const purse = () => Math.max(0, totalStars() - state.spent);
export function spend(n) { state.spent += n; save(); }

// Savaitės ataskaitai: kas žaista ir kiek suklysta
export function logRound(game, tasks, mistakes, stars) {
  const r = ((state.log[today()] ||= {})[game] ||= [0, 0, 0, 0]);
  r[0]++; r[1] += tasks; r[2] += Math.min(mistakes, tasks); r[3] += stars;
  const old = dayAgo(13);
  for (const d in state.log) if (d < old) delete state.log[d];
  emit('round', { game, tasks, stars });
}

// ---- žaidimo laikas ir užraktas ----
// Naują dieną skaičiuojama iš naujo. Užrakintas žaidimas lieka užrakintas, nebent tėvai leido atsirakinti pačiam.
function play() {
  const p = state.play, d = today();
  if (p.day !== d) {
    p.day = d; p.sec = 0; p.sinceBreak = 0;
    if (!p.locked || state.settings.relock === 'day') Object.assign(p, { used: 0, grant: null, free: false, locked: false });
    save();
  }
  return p;
}
export const limitSec = () => { const s = state.settings; return s.limitN * (s.limitUnit === 'h' ? 3600 : 60); };
export const playedToday = () => play().sec;
export function remaining() {            // kiek sekundžių dar liko (Infinity – ribos nėra)
  const p = play();
  if (p.free) return Infinity;
  if (p.grant !== null) return p.grant - p.used;
  return state.settings.limitOn ? limitSec() - p.used : Infinity;
}
let unsaved = 0;
export function addPlayTime(sec) {
  const p = play();
  p.sec += sec; p.used += sec; p.sinceBreak += sec;
  state.days[p.day] = Math.round(p.sec);
  const keys = Object.keys(state.days).sort();
  while (keys.length > 14) delete state.days[keys.shift()];
  if ((unsaved += sec) >= 5) { unsaved = 0; save(); }
}
export const isLocked = () => play().locked;
export function lock() { play().locked = true; save(); }
// min: kiek minučių dar leisti; 'full' – visas nustatytas laikas iš naujo; 'free' – šiandien be ribos
export function unlock(min) {
  Object.assign(play(), { locked: false, used: 0, free: min === 'free', grant: typeof min === 'number' ? min * 60 : null });
  save();
}
export function setLimit(change) {
  Object.assign(state.settings, change);
  Object.assign(play(), { used: 0, grant: null, free: false });      // laikas skaičiuojamas nuo šio momento
  save();
}
export function lastDays(n = 7) {
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    out.push({ date: d, sec: i === 0 ? playedToday() : state.days[dayOf(d)] || 0 });
  }
  return out;
}
export const breakDue = () => state.settings.breakEvery > 0 && play().sinceBreak >= state.settings.breakEvery * 60;
export function breakDone() { play().sinceBreak = 0; save(); }

export function resetProgress() {
  const { settings, play: p, days, mascot, song, won } = state;       // žaidimo laikas, užraktas, vaiko melodija ir tėvų pažadėti prizai nėra pažanga
  state = { ...defaults(), settings, play: p, days, mascot, song, won }; save();
}

// ---- IndexedDB ----
let dbp = null;
function db() {
  if (!dbp) dbp = new Promise((res, rej) => {
    const r = indexedDB.open('domanto-mokyklele', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('media');
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return dbp;
}
async function tx(mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction('media', mode), s = t.objectStore('media');
    const r = fn(s);
    t.oncomplete = () => res(r?.result);
    t.onerror = () => rej(t.error);
  });
}
export const mediaGet = key => tx('readonly', s => s.get(key));
export const mediaPut = (key, val) => tx('readwrite', s => s.put(val, key));
export const mediaDel = key => tx('readwrite', s => s.delete(key));
export async function mediaKeys() { return (await tx('readonly', s => s.getAllKeys())) || []; }
