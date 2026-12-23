// Pažanga (localStorage) ir tėvų medija – nuotraukos, įrašai (IndexedDB). Viskas lieka tik planšetėje.
import { STICKERS } from './data.js';

const KEY = 'domanto-mokyklele-v1';
export const MAX_LEVEL = 5;
const today = () => new Date().toISOString().slice(0, 10);

const defaults = () => ({
  stars: {},        // žaidimas -> surinktos žvaigždutės
  rounds: {},       // žaidimas -> sužaistų raundų skaičius
  levels: {},       // žaidimas -> paskutinis pasirinktas lygis 1..5
  unlocked: {},     // žaidimas -> aukščiausias atrakintas lygis 1..5
  fiveLevels: true, // pažanga jau perkelta iš 3 lygių versijos
  best: {},         // žaidimas -> { lygis: geriausias žvaigždučių skaičius }
  stickers: [],     // surinkti lipdukai (indeksai STICKERS)
  playDay: today(),
  playSec: 0,       // šiandien žaista sekundžių
  settings: { dailyLimit: 0, captions: true, music: true },
  visits: 0,
});

let state = load();

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s) {
      // iki 1.4.0 buvo 3 lygiai: kas trečiąjį jau įveikė, tam iškart atsirakina ketvirtas
      if (!s.fiveLevels) for (const g in s.best || {}) if (s.best[g][3] >= 2 && s.unlocked?.[g] === 3) s.unlocked[g] = 4;
      return { ...defaults(), ...s, fiveLevels: true, settings: { ...defaults().settings, ...(s.settings || {}) } };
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
  const stars = mistakes <= 1 ? 3 : mistakes <= Math.ceil(tasks / 2) + 1 ? 2 : 1;
  state.stars[game] = (state.stars[game] || 0) + stars;
  state.rounds[game] = (state.rounds[game] || 0) + 1;
  const lvl = level(game);
  state.best[game] = { ...state.best[game], [lvl]: Math.max(best(game, lvl), stars) };
  // kitas lygis atsirakina, kai šis įveiktas bent dviem žvaigždutėmis
  let newLevel = 0;
  if (stars >= 2 && lvl < MAX_LEVEL && unlocked(game) === lvl) { newLevel = lvl + 1; state.unlocked[game] = newLevel; }
  const nextLevel = lvl < MAX_LEVEL && unlocked(game) > lvl ? lvl + 1 : 0;
  // naujas lipdukas – pirma nesurinkti, paskui bet kuris
  const missing = STICKERS.map((_, i) => i).filter(i => !state.stickers.includes(i));
  const sticker = missing.length ? missing[Math.floor(Math.random() * missing.length)] : Math.floor(Math.random() * STICKERS.length);
  const isNew = missing.length > 0;
  if (isNew) state.stickers.push(sticker);
  save();
  return { stars, sticker, isNew, newLevel, nextLevel };
}

export function totalStars() { return Object.values(state.stars).reduce((a, b) => a + b, 0); }

export function addPlayTime(sec) {
  if (state.playDay !== today()) { state.playDay = today(); state.playSec = 0; }
  state.playSec += sec;
  save();
}
export function timeIsUp() {
  const lim = state.settings.dailyLimit;
  if (!lim) return false;
  if (state.playDay !== today()) return false;
  return state.playSec >= lim * 60;
}
export function extendToday(min) { state.playSec = Math.max(0, state.playSec - min * 60); save(); }

export function resetProgress() {
  const settings = state.settings;
  state = defaults(); state.settings = settings; save();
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
