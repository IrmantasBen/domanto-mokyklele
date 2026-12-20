// Pažanga (localStorage) ir tėvų medija – nuotraukos, įrašai (IndexedDB). Viskas lieka tik planšetėje.
import { STICKERS } from './data.js';

const KEY = 'domanto-mokyklele-v1';
const today = () => new Date().toISOString().slice(0, 10);

const defaults = () => ({
  stars: {},        // žaidimas -> surinktos žvaigždutės
  rounds: {},       // žaidimas -> sužaistų raundų skaičius
  levels: {},       // žaidimas -> 1..3
  streak: {},       // žaidimas -> {good, bad}
  stickers: [],     // surinkti lipdukai (indeksai STICKERS)
  playDay: today(),
  playSec: 0,       // šiandien žaista sekundžių
  settings: { dailyLimit: 0, captions: true },
  visits: 0,
});

let state = load();

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s) return { ...defaults(), ...s, settings: { ...defaults().settings, ...(s.settings || {}) } };
  } catch {}
  return defaults();
}
export function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} }
export const getState = () => state;

export function level(game) { return state.levels[game] || 1; }
export function setLevel(game, l) { state.levels[game] = Math.max(1, Math.min(3, l)); save(); }

// Raundo pabaiga: žvaigždutės, adaptyvus lygis, lipdukas
export function finishRound(game, tasks, mistakes) {
  const stars = mistakes <= 1 ? 3 : mistakes <= Math.ceil(tasks / 2) + 1 ? 2 : 1;
  state.stars[game] = (state.stars[game] || 0) + stars;
  state.rounds[game] = (state.rounds[game] || 0) + 1;
  const st = state.streak[game] || { good: 0, bad: 0 };
  let levelChange = 0;
  if (mistakes <= 1) { st.good++; st.bad = 0; } else if (mistakes >= tasks) { st.bad++; st.good = 0; } else { st.good = 0; st.bad = 0; }
  if (st.good >= 2 && level(game) < 3) { state.levels[game] = level(game) + 1; st.good = 0; levelChange = 1; }
  if (st.bad >= 1 && level(game) > 1) { state.levels[game] = level(game) - 1; st.bad = 0; levelChange = -1; }
  state.streak[game] = st;
  // naujas lipdukas – pirma nesurinkti, paskui bet kuris
  const missing = STICKERS.map((_, i) => i).filter(i => !state.stickers.includes(i));
  const sticker = missing.length ? missing[Math.floor(Math.random() * missing.length)] : Math.floor(Math.random() * STICKERS.length);
  const isNew = missing.length > 0;
  if (isNew) state.stickers.push(sticker);
  save();
  return { stars, sticker, isNew, levelChange };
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
