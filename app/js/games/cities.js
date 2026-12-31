// Lietuvos miestai žemėlapyje: žaidimas „Kur kuris miestas?“ ir miestų žemėlapis, kuriame palietus miestą apie jį papasakojama.
// Frazės: ct:n:<miestas> – pavadinimas, ct:q: – klausimas, ct:f: – faktas, ct:dir:* – kryptys (tools/phrases-world.json).
import * as audio from '../audio.js';
import * as store from '../store.js';
import { shuffle, sample, pick } from '../data.js';
import { el, button, tap, animate, confetti } from '../ui.js';
import { pic } from '../art.js';
import { mascot } from '../mascots.js';
import { colored, PLACES } from '../pages-more.js';
import { mapBox, spot, xy } from '../lt-map.js';

// miestas: [pavadinimas, ilguma, platuma, ženkliukas (jei nėra piešinio), kurioje pusėje rašomas pavadinimas žemėlapyje]
export const CITIES = {
  vilnius: ['Vilnius', 25.28, 54.69, '', 'r'], kaunas: ['Kaunas', 23.9, 54.9, '', 'l'], klaipeda: ['Klaipėda', 21.14, 55.71, '', 'r'], siauliai: ['Šiauliai', 23.32, 55.93, '', 't'], panevezys: ['Panevėžys', 24.36, 55.73, '🎭', 'r'],
  alytus: ['Alytus', 24.05, 54.4, '🌉', 'r'], marijampole: ['Marijampolė', 23.35, 54.56, '', 'b'], mazeikiai: ['Mažeikiai', 22.34, 56.31, '⛽', 'r'], utena: ['Utena', 25.6, 55.5, '📜', 'b'], telsiai: ['Telšiai', 22.25, 55.98, '', 't'],
  druskininkai: ['Druskininkai', 23.97, 54.02, '', 't'], palanga: ['Palanga', 21.07, 55.92, '', 't'], birzai: ['Biržai', 24.76, 56.2, '', 'b'],
  jonava: ['Jonava', 24.28, 55.07, '🚣', 'r'], kedainiai: ['Kėdainiai', 23.97, 55.29, '🥒', 'l'], taurage: ['Tauragė', 22.29, 55.25, '🌊', 'b'], ukmerge: ['Ukmergė', 24.76, 55.25, '⛰️', 'r'], visaginas: ['Visaginas', 26.43, 55.6, '🌲', 'b'],
  plunge: ['Plungė', 21.85, 55.91, '🏛️', 'b'], silute: ['Šilutė', 21.48, 55.35, '🦢', 'r'], radviliskis: ['Radviliškis', 23.54, 55.81, '🚂', 'b'], rokiskis: ['Rokiškis', 25.59, 55.96, '🧀', 'l'], anyksciai: ['Anykščiai', 25.1, 55.53, '', 'l'],
  trakai: ['Trakai', 24.93, 54.64, '', 'l'], nida: ['Nida', 21, 55.3, '', 't'], varena: ['Varėna', 24.57, 54.22, '🍄', 'r'], zarasai: ['Zarasai', 26.25, 55.73, '🛶', 'l'],
};
export const CITY_IDS = Object.keys(CITIES);
const name = id => CITIES[id][0], at = id => [CITIES[id][1], CITIES[id][2]];
const face = id => (PLACES[id] ? colored(PLACES[id]).replace('<svg ', '<svg preserveAspectRatio="xMidYMid slice" ') : '');
const dist = (a, b) => { const [p, q] = [xy(at(a)), xy(at(b))]; return Math.hypot(p[0] - q[0], p[1] - q[1]); };
function dot(id) {                                                          // apvalus miesto ženkliukas: piešinys arba emoji
  const d = el('span', 'tv-dot', face(id));
  if (!PLACES[id]) { d.classList.add('emo'); d.appendChild(pic(CITIES[id][3])); }
  return d;
}
// Atsitiktiniai miestai aplink nurodytą, kad smeigtukai nesiliestų
function around(id, pool, n, gap) {
  const out = [id];
  for (const x of shuffle(pool)) { if (out.length > n) break; if (out.every(y => dist(x, y) >= gap)) out.push(x); }
  return out;
}
const SEA = ['palanga', 'klaipeda', 'nida'];
function pin(id, { mode = 'pic', ok = null } = {}) {                        // mode: pic – su piešiniu, flag – tik smeigtukas, hole – tuščia vieta
  const b = button(`tv-pin ask ct-${mode}` + (SEA.includes(id) ? ' side' : ''), '');
  b.dataset.id = id; if (ok !== null) b.dataset.ok = ok ? 1 : 0;
  spot(b, at(id));
  b.append(mode === 'pic' ? dot(id) : el('span', 'tv-dot ' + mode, mode === 'flag' ? '📍' : '?'), el('b', '', name(id)));
  return b;
}

const POOL = [CITY_IDS.slice(0, 5), CITY_IDS.slice(0, 13), CITY_IDS, CITY_IDS, CITY_IDS];
export const cities = {
  id: 'cities', world: 'travel', tasks: 5,
  async play(api) {
    api.screen.classList.add('cap-top');
    if (api.level === 5) return fill(api);
    const { level } = api;
    if (level === 4) {
      const kinds = [...shuffle(['n', 's', 'e', 'w']).slice(0, api.tasks - 1), 'near'];      // nuotykio raundas trumpesnis
      for (const k of kinds) { if (!api.alive) return; api.clear(); await (k === 'near' ? nearest(api) : side(api, k)); api.step(); }
      return;
    }
    for (const id of sample(POOL[level - 1], api.tasks)) {
      if (!api.alive) return;
      api.clear();
      const set = around(id, POOL[level - 1].filter(x => x !== id), level === 1 ? 2 : 3, 44);
      await find(api, { ask: 'ct:q:' + id, set, right: id, mode: level === 3 ? 'flag' : 'pic', after: ['ct:f:' + id] });
      api.step();
    }
  },
};
// Rasti vieną miestą tarp kelių. Suklydus pasakoma, koks miestas paliestas, ir klausiama iš naujo.
function find(api, { ask, set, right, mode, after, map: box = mapBox() }) {
  return new Promise(resolve => {
    const [wrap, map] = box;
    let done = false;
    for (const id of shuffle(set)) {
      const b = pin(id, { mode, ok: id === right });
      tap(b, async () => {
        if (done || !api.alive || b.classList.contains('off')) return;
        b.classList.add('open');                                            // paaiškėja pavadinimas
        if (id !== right) { api.mistake(); audio.sfx.bad(); animate(b, 'shake', 500); b.classList.add('off'); api.say('ct:n:' + id, ask); return; }
        done = true; b.classList.add('to');
        map.querySelectorAll('.tv-pin').forEach(x => x.classList.add('open'));
        await api.correct(b, after);
        resolve();
      });
      map.appendChild(b);
    }
    api.stage.appendChild(wrap);
    api.prompt(ask);
  });
}
// 4 lygis: pasaulio kryptys žemėlapyje ir kuris miestas arčiausiai Vilniaus
const compass = k => el('div', 'ct-compass', `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46" fill="#fff" stroke="#2C5FB8" stroke-width="5"/>${[['n', 0], ['e', 90], ['s', 180], ['w', 270]].map(([d, r]) => `<g transform="rotate(${r} 50 50)"><path class="${d === k ? 'on' : ''}" d="M50 20 L60 50 H40Z"/></g>`).join('')}<circle cx="50" cy="50" r="6" fill="#2C5FB8"/></svg><b class="n">Š</b><b class="e">R</b><b class="s">P</b><b class="w">V</b>`);
const SCORE = { n: id => at(id)[1] * 1.75, s: id => -at(id)[1] * 1.75, e: id => at(id)[0], w: id => -at(id)[0] };
async function side(api, k) {
  const f = SCORE[k]; let set, best;
  do { set = around(pick(CITY_IDS), CITY_IDS, 2, 44); set.sort((a, b) => f(b) - f(a)); best = set[0]; } while (set.length < 3 || f(set[0]) - f(set[1]) < .55);
  const box = mapBox(); box[1].appendChild(compass(k));
  await find(api, { ask: 'ct:dir:' + k, set, right: best, mode: 'pic', after: ['ct:n:' + best, 'ct:dir:ok' + k], map: box });
}
async function nearest(api) {
  const home = 'vilnius', near = pick(['ukmerge', 'jonava', 'varena']), set = [near];
  for (const x of shuffle(CITY_IDS)) if (set.length < 3 && x !== home && dist(x, home) > dist(near, home) * 1.8 && set.every(y => dist(x, y) >= 44)) set.push(x);
  const box = mapBox(), h = pin(home);
  h.classList.add('home-city', 'open'); h.classList.remove('ask'); box[1].appendChild(h);
  await find(api, { ask: 'ct:near', set, right: near, mode: 'pic', after: ['ct:f:' + near], map: box });
}
// 5 lygis: kiekvienam miestui surasti jo tuščią vietą
async function fill(api) {
  const [wrap, map] = mapBox(), row = el('div', 'ct-fill'), card = el('div', 'ct-card'), first = pick(CITY_IDS), set = around(first, CITY_IDS, 6, 40), queue = sample(set, api.tasks);
  row.append(wrap, card); api.stage.appendChild(row);
  let want = null, solved = null;
  for (const id of set) {
    const b = pin(id, { mode: 'hole' });
    tap(b, async () => {
      if (!want || !api.alive || b.classList.contains('open')) return;
      if (id !== want) { api.mistake(); audio.sfx.bad(); animate(b, 'shake', 500); api.say('ct:miss', 'ct:q:' + want); return; }
      want = null;
      b.classList.add('open'); b.firstChild.replaceWith(dot(id)); audio.sfx.snap();
      await api.correct(b, ['ct:f:' + id]);
      solved();
    });
    map.appendChild(b);
  }
  for (const id of queue) {
    if (!api.alive) return;
    map.querySelectorAll('.tv-pin').forEach(b => { b.dataset.ok = b.dataset.id === id ? 1 : 0; });
    card.innerHTML = ''; card.append(dot(id), el('b', '', name(id))); animate(card, 'pop', 400);
    want = id;
    api.prompt('ct:q:' + id);
    await new Promise(r => (solved = r));
    api.step();
  }
}

// ---------- miestų žemėlapis: palietus miestą – jo pavadinimas ir faktas ----------
export function showCityMap(app, back) {
  if (!app.enter('world theme-travel tv ct-screen', 'cities', back)) return;
  const seen = ((store.getState().travel ||= { at: 'vilnius', by: '🚗', s: {} }).c ||= {}), { screen } = app;
  const top = el('div', 'world-top'), count = el('div', 'pill'), show = () => { count.innerHTML = `📍 <b>${Object.keys(seen).length} / ${CITY_IDS.length}</b>`; };
  top.append(button('round home', '<span>⬅</span>', app.back), el('h2', 'world-title', '🗺️ Lietuvos miestai'), count); show();
  const [wrap, map] = mapBox(), side = el('div', 'tv-side'), main = el('div', 'tv-main'), guide = el('div', 'tv-guide'), m = mascot('small'), bubble = el('div', 'bubble'), card = el('div', 'ct-card');
  guide.append(m, bubble); audio.setCaptionElement(bubble);
  screen._cleanup = audio.onSpeaking(on => m.classList.toggle('talking', on));
  let cur = null;
  const tell = () => audio.say(cur ? 'ct:f:' + cur : 'ct:hi');
  tap(m, tell); tap(card, tell);
  for (const id of CITY_IDS) {
    const b = button(`ct-town ${CITIES[id][4]}` + (seen[id] ? ' seen' : ''), '<i></i>'); b.dataset.id = id; spot(b, at(id));
    b.appendChild(el('b', '', name(id)));
    tap(b, () => {
      map.querySelector('.ct-town.cur')?.classList.remove('cur');
      b.classList.add('cur', 'seen'); cur = id; audio.sfx.pop();
      card.innerHTML = ''; card.append(dot(id), el('b', '', name(id))); card.classList.add('on'); animate(card, 'pop', 400);
      if (!seen[id]) { seen[id] = 1; store.save(); show(); if (Object.keys(seen).length === CITY_IDS.length) { audio.sfx.tada(); confetti(); tell().then(() => { if (cur === id && screen.contains(map)) audio.say('ct:all'); }); return; } }
      tell();
    });
    map.appendChild(b);
  }
  side.append(guide, card, button('ct-play', '▶ <b>Žaisti</b>', () => { audio.sfx.good(); app.levels('cities'); }));
  main.append(wrap, side); screen.append(top, main);
  app.later(tell, 350);
}
