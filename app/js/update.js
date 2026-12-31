// Naujos žaidimo versijos paieška. Tikrinama paleidus, kaskart žaidimą vėl atvėrus ir atsiradus internetui.
// Naują versiją fone parsiunčia sw.js; kol neparsiųsta visa, veikia senoji. Parsiuntus pradžios languose atsiranda mygtukas (main.js).
const EVERY = 2 * 60e3;                                        // atvėrus netikrinama dažniau nei kas 2 min.
let reg = null, version = '', last = 0;
let state = 'idle';                                            // idle – naujos nėra, loading – siunčiama, ready – belieka persikrauti
const listeners = new Set();

export const ready = () => state === 'ready';
export function onChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }
function set(s) {
  if (state === 'ready' || s === state) return;
  state = s;
  listeners.forEach(f => f(s));
}

// Ar planšetėje jau įdiegta kita versija negu ta, kuri dabar atverta (talpyklos vardas – „dm-v“ ir versija)
async function stale() {
  const keys = (await caches.keys()).filter(k => k.startsWith('dm-v'));
  return keys.length > 0 && !keys.includes('dm-v' + version);
}
const watched = new WeakSet();
let newest = null;
function watch(sw) {
  if (!sw || watched.has(sw)) return;
  watched.add(sw); newest = sw;
  if (navigator.serviceWorker.controller) set('loading');      // pirmą kartą diegiant tai dar ne atnaujinimas
  sw.addEventListener('statechange', async () => {
    if (sw !== newest) return;                                 // senoji versija, kai ją pakeičia nauja, irgi tampa „redundant“ – tai ne klaida
    if (sw.state === 'activated') set(await stale() ? 'ready' : 'idle');
    else if (sw.state === 'redundant') set('idle');            // nepavyko parsiųsti – bus bandoma kitą kartą
  });
}

// Grąžina 'idle' | 'loading' | 'ready' | 'offline' | 'off' (naršyklė to nemoka)
export async function check(now = false) {
  if (!reg) return 'off';
  if (ready() || (!now && Date.now() - last < EVERY)) return state;
  last = Date.now();
  try { await reg.update(); } catch { return state === 'loading' ? state : 'offline'; }
  watch(reg.installing || reg.waiting);
  if (state === 'idle' && await stale()) set('ready');
  return state;
}
// Palaukia, kol baigsis siuntimas; true – nauja versija parsiųsta
export function loaded() {
  return new Promise(res => {
    if (state !== 'loading') return res(ready());
    const off = onChange(() => { off(); res(ready()); });
  });
}
export const apply = () => location.reload();

export async function start(v) {
  version = v;
  try { reg = await navigator.serviceWorker.register('sw.js'); } catch { return; }
  reg.addEventListener('updatefound', () => watch(reg.installing));
  watch(reg.installing);
  check(true);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') check(); });
  addEventListener('online', () => check(true));
  setInterval(check, 30 * 60e3);
}
