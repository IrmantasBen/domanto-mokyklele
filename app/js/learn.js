// Išmanus kartojimas: įsimena, kurias raides, skaičius ir skiemenis vaikas atspėja iš karto, o kuriuos painioja,
// ir juos dažniau pateikia. Iš tų pačių duomenų sudaroma savaitės ataskaita tėvams. Viskas lieka tik planšetėje.
//
// Raktai: 'l:Š' – raidė, 'n:7' – skaičius, 's:MA' – skiemuo.
// Įrašas: h – paskutiniai bandymai („1“ – iš karto teisingai, „0“ – ne), m – su kuo supainiojo ir kiek kartų,
// d – kada paskutinį kartą klausta, got – kada išmoko (trys teisingi atsakymai iš eilės).
import { getState, save, today, dayAgo, lastDays } from './store.js';
import { LETTERS, SYLLABLES, SYLLABLES3, GAME_INFO, range } from './data.js';

const KEEP = 6;
const all = () => getState().learn;
const wrongs = it => it.h.split('0').length - 1;
const mastered = it => it.h.endsWith('111');

// Pirmas bandymas užduotyje: ok – ar atsakė iš karto, wrong – kurį neteisingą pasirinko
export function note(key, ok, wrong) {
  const it = (all()[key] ||= { h: '', m: {} });
  it.h = (it.h + (ok ? '1' : '0')).slice(-KEEP);
  it.d = today();
  if (!ok && wrong && wrong !== key) it.m[wrong] = (it.m[wrong] || 0) + 1;
  if (mastered(it)) { it.got ||= it.d; it.m = {}; }
  else if (it.h.slice(-3).split('0').length > 2) delete it.got;          // dvi klaidos iš trijų – reikia mokytis iš naujo
  save();
}

// Kuo didesnis svoris, tuo dažniau klausiama
export function weight(key) {
  const it = all()[key];
  if (!it) return 2;
  const w = wrongs(it);
  if (!w || mastered(it)) return it.h.length < 3 ? 2 : it.d < dayAgo(7) ? 1.8 : 1;       // seniai klaustas – vėl primenamas
  return 2 + w * 1.6 + (it.h.endsWith('0') ? 2 : 0);
}
const HARD = 5;
export const isHard = key => weight(key) >= HARD;

// Kaip sample(), tik sunkesni pasitaiko dažniau. Ne daugiau kaip pusė užduočių – sunkios, kad vaikas nenusimintų.
// keyOf – iš elemento padaro raktą; to paties rakto elementai (pvz., žodžiai ta pačia raide) nekartojami, kol yra kitų.
export function sample(list, n, keyOf) {
  const groups = new Map();
  for (const x of list) { const k = keyOf(x); if (!groups.has(k)) groups.set(k, []); groups.get(k).push(x); }
  const out = [];
  let hard = 0, keys = [...groups.keys()];
  while (out.length < n && groups.size) {
    if (!keys.length) keys = [...groups.keys()];
    const w = keys.map(k => { const v = weight(k); return v >= HARD && hard >= Math.ceil(n / 2) ? 0.5 : v; });
    let r = Math.random() * w.reduce((a, b) => a + b, 0), i = 0;
    while (i < keys.length - 1 && (r -= w[i]) >= 0) i++;
    const k = keys.splice(i, 1)[0], g = groups.get(k);
    if (isHard(k)) hard++;
    out.push(g.splice(Math.floor(Math.random() * g.length), 1)[0]);
    if (!g.length) groups.delete(k);
  }
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

// Su kuo vaikas painioja šį elementą (dažniausi pirma) – juos verta duoti tarp pasirinkimų
export function confusedWith(key) {
  const c = {}, own = all()[key];
  if (own) for (const k in own.m) c[k] = (c[k] || 0) + own.m[k];
  for (const k in all()) if (all()[k].m[key]) c[k] = (c[k] || 0) + all()[k].m[key];
  return Object.keys(c).sort((a, b) => c[b] - c[a]);
}

// ---------- savaitės ataskaita ----------
const KINDS = { l: ['raidę', 'raides', 'raidžių'], n: ['skaičių', 'skaičius', 'skaičių'], s: ['skiemenį', 'skiemenis', 'skiemenų'] };
export const plural = (n, [one, few, many]) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 === 0 || (n % 100 > 10 && n % 100 < 20) ? many : few);
const ORDER = [...LETTERS.map(l => 'l:' + l.ch), ...range(0, 100).map(n => 'n:' + n), ...[...SYLLABLES, ...SYLLABLES3].map(s => 's:' + s)];
const label = key => key.slice(2);
const inOrder = list => list.sort((a, b) => ORDER.indexOf(a) - ORDER.indexOf(b));

export function stateOf(key) {
  const it = all()[key];
  if (!it) return 'new';
  if (it.got) return 'got';
  return wrongs(it) >= 2 ? 'hard' : 'learning';
}

export function report() {
  const since = dayAgo(6), before = dayAgo(13), items = all(), keys = inOrder(Object.keys(items));
  const learned = Object.keys(KINDS).map(k => ({ kind: KINDS[k], list: keys.filter(x => x[0] === k && items[x].got >= since).map(label) })).filter(g => g.list.length);
  // poros, kurias painioja (abi kryptys sudedamos)
  const sums = {};
  for (const k of keys) for (const w in items[k].m) if (w[0] === k[0]) { const id = inOrder([k, w]).join('|'); sums[id] = (sums[id] || 0) + items[k].m[w]; }
  const pairs = Object.keys(sums).filter(id => sums[id] >= 2).sort((a, b) => sums[b] - sums[a]).slice(0, 5).map(id => id.split('|').map(label));
  const paired = new Set(pairs.flat());
  const hard = keys.filter(k => stateOf(k) === 'hard' && !paired.has(label(k))).map(label);

  const sum = (from, to) => {
    const g = {};
    for (const [day, games] of Object.entries(getState().log)) {
      if (day < from || day > to) continue;
      for (const id in games) { const r = games[id], a = (g[id] ||= [0, 0, 0, 0]); r.forEach((v, i) => { a[i] += v; }); }
    }
    return g;
  };
  const games = sum(since, today()), last = sum(before, dayAgo(7));
  const total = (g, i) => Object.values(g).reduce((a, r) => a + r[i], 0);
  // kiek užduočių atliekama be klaidų (vertinama, jei žaista bent 2 raundus)
  const rated = Object.keys(games).filter(id => GAME_INFO[id] && games[id][0] >= 2)
    .map(id => ({ id, name: GAME_INFO[id][0], pct: Math.round(100 * Math.max(0, 1 - games[id][2] / Math.max(1, games[id][1]))) })).sort((a, b) => b.pct - a.pct);
  return {
    learned, pairs, hard,
    sec: lastDays(7).reduce((a, d) => a + d.sec, 0), days: lastDays(7).filter(d => d.sec >= 60).length,
    rounds: total(games, 0), stars: total(games, 3), lastRounds: total(last, 0),
    best: rated.filter(g => g.pct >= 80).slice(0, 3), weak: rated.filter(g => g.pct < 65).reverse().slice(0, 3),
  };
}
