// Domanto miestelis: už žvaigždutes statomi pastatai, juose apsigyvena šeima ir draugai. Miestelyje yra ir kitos žvaigždučių vietos:
// prizų parduotuvė (js/prizes.js), cirkas (js/circus.js), taupyklė, gyvūnų prieglauda ir aikštė, kurioje keliama šventė.
// Frazės: tw:n:<id> – pavadinimas, tw:<pastatas>:1|2 – kas jame vyksta, tw:* – kita; bank:*, dg:* – taupyklė ir prieglauda (tools/phrases-town.json).
import * as audio from './audio.js';
import * as store from './store.js';
import { FAMILY_IDS, rnd } from './data.js';
import { el, button, tap, wait, animate, burst, confetti, overlay } from './ui.js';
import { avatar, pic } from './art.js';
import { mascot } from './mascots.js';
import { payStars } from './pay.js';
import { goalBar, showHome } from './home.js';
import { showCircus } from './circus.js';
import { showPrizes, prizeReady } from './prizes.js';
import { buildingSVG, critterSVG, CRITTERS, pigSVG } from './town-art.js';

// [kaina, pavadinimas, gyventojas ('m:…' – vedlys), ką paspaudus išberia, garsas]
export const BUILDINGS = {
  park: [50, 'Parkas', 'mikas', ['🦆', '🍃', '🦋'], 'chirp'],
  cafe: [50, 'Ledainė', 'mama', ['🍦', '🍨', '🍓'], 'sparkle'],
  playground: [60, 'Žaidimų aikštelė', 'azuolas', ['⚽', '🎠', '🎈'], 'boing'],
  bakery: [60, 'Kepykla', 'mociute', ['🥐', '🥨', '🍪'], 'munch'],
  library: [70, 'Biblioteka', 'm:peleda', ['📕', '📗', '📘'], 'flip'],
  fire: [70, 'Gaisrinė', 'tetis', ['💦', '🚒', '🧯'], 'masinyte'],
  hospital: [80, 'Ligoninė', 'm:meskiukas', ['❤️', '🩹', '💊'], 'bell'],
  school: [80, 'Mokykla', 'benas', ['✏️', '📐', '🎒'], 'bell'],
  stadium: [80, 'Stadionas', 'vytis', ['⚽', '🏅', '🥇'], 'cheer'],
  station: [90, 'Traukinių stotis', 'senelis', ['🚂', '💨', '🎫'], 'traktorius'],
  zoo: [100, 'Zoologijos sodas', 'm:varle', ['🐘', '🐒', '🦒'], 'dinozauras'],
  rocket: [100, 'Kosmodromas', 'domantas', ['🚀', '⭐', '🛸'], 'splash'],
};
export const BUILD_IDS = Object.keys(BUILDINGS), DECO_PRICE = { 2: 30, 3: 40 }, PARTY = 20;
const PLACES = { prizes: 'Prizai', circus: 'Cirkas', bank: 'Taupyklė', shelter: 'Prieglauda', plaza: 'Šventė', home: 'Namelis' };
// Gatvės: žvaigždučių vietos įsiterpusios tarp statomų pastatų
const MAP = ['prizes', 'circus', 'park', 'cafe', 'playground', 'bakery', 'bank', 'shelter', 'library', 'fire', 'hospital', 'school', 'plaza', 'home', 'stadium', 'station', 'zoo', 'rocket'];

const S = () => store.getState(), T = () => S().town;
const built = () => BUILD_IDS.filter(id => T().built[id]);
const face = (who, cls = '') => (who.startsWith('m:') ? mascot(cls, who.slice(2)) : avatar(who, cls));
export function townGoal() {
  const id = T().goal;
  return BUILDINGS[id] && !T().built[id] ? { id, have: Math.min(store.purse(), BUILDINGS[id][0]), need: BUILDINGS[id][0] } : null;
}
// Ženkliukas pradžios lange: užaugęs paršelis, sutaupytas prizas arba pastatas
export function townBadge() {
  const g = townGoal();
  return bankReady() ? '🐷' : prizeReady() ? '🎁' : g && g.have >= g.need ? '🏗️' : '';
}

export function showTown(app) {
  if (!app.enter('town', 'town', app.hub)) return;
  const top = el('div', 'world-top'), dream = el('div', 'dream'), map = el('div', 'town-map'), g = townGoal(), n = built().length, st = T();
  top.append(button('round home', '<span>⬅</span>', app.back), el('h2', 'world-title', '🏙️ Miestelis'), dream, el('div', 'pill', `🏗️ <b>${n} / ${BUILD_IDS.length}</b>`), el('div', 'pill stars', `⭐ <b>${store.purse()}</b>`));
  if (g) { dream.innerHTML = `<div class="pic">${buildingSVG(g.id)}</div>${goalBar(g)}`; dream.classList.toggle('ready', g.have >= g.need); tap(dream, () => choose(g.id)); }
  const lots = {};
  MAP.forEach((id, i) => {
    const b = BUILDINGS[id], lv = b ? st.built[id] || 0 : 1;
    const lot = button('lot' + (lv ? '' : ' plan') + (st.goal === id && !lv ? ' goal' : ''), `<div class="lot-pic">${buildingSVG(id, lv || 1)}</div>`, () => choose(id));
    lot.dataset.id = id; lot.style.animationDelay = i * 0.03 + 's';
    lot.append(el('b', 'lot-name', b ? b[1] : PLACES[id]));
    if (b && lv) lot.append(face(b[2], 'lot-who'));
    if (b && !lv) lot.append(el('span', 'lot-price' + (store.purse() >= b[0] ? ' ok' : ''), `⭐ ${b[0]}`));
    const mark = { bank: bankReady() && '🐷', prizes: prizeReady() && '🎁', plaza: `⭐ ${PARTY}` }[id];
    if (mark) lot.append(el('span', 'lot-price' + (id === 'plaza' ? '' : ' mark'), mark));
    lots[id] = lot; map.appendChild(lot);
  });
  app.screen.append(top, map);
  st.visits = (st.visits || 0) + 1; store.save();
  app.later(() => audio.say(g && g.have >= g.need ? 'tw:goalok' : st.visits > 2 && n ? 'tw:hi2' : 'tw:hi'), 300);

  function choose(id) {
    audio.sfx.tap();
    if (id === 'prizes') return showPrizes(app, () => showTown(app));
    if (id === 'circus') return showCircus(app, () => showTown(app));
    if (id === 'bank') return showBank(app);
    if (id === 'shelter') return showShelter(app);
    if (id === 'home') return showHome(app);
    if (id === 'plaza') return askParty();
    if (st.built[id]) return visit(id);
    const [price] = BUILDINGS[id];
    if (store.purse() < price) {                                 // dar neužtenka – tampa tikslu, kuriam taupoma
      st.goal = id; store.save(); audio.sfx.bad(); showTown(app);
      app.later(() => audio.say('tw:n:' + id, 'tw:save'), 320);
      return;
    }
    payStars({ node: el('div', 'pic', buildingSVG(id)), price, say: ['tw:n:' + id], onPaid: () => build(id, price) });
  }
  async function build(id, price) {
    store.spend(price); st.built[id] = 1; if (st.goal === id) st.goal = null; store.save();
    const lot = lots[id];
    lot.classList.add('building'); lot.append(el('span', 'lot-crane', '🏗️'));
    for (let i = 0; i < 3; i++) { audio.sfx.snap(); await wait(420); if (!lot.isConnected) return; }
    audio.sfx.tada(); confetti();
    const all = built().length === BUILD_IDS.length;
    showTown(app);
    app.later(() => { const x = app.screen.querySelector(`.lot[data-id="${id}"]`); animate(x, 'lot-new', 900); burst(x); audio.say('tw:built', all ? 'tw:all' : `tw:${id}:1`); }, 320);
  }
  // Pastato viduje: gyventojas papasakoja, kas šiandien nutiko; pastatą galima papuošti
  function visit(id) {
    const [, name, who, fx, sound] = BUILDINGS[id], { card, close } = overlay('visit'), lv = st.built[id], next = lv + 1, price = DECO_PRICE[next];
    const house = button('visit-pic', buildingSVG(id, lv), () => { audio.sfx[sound](); animate(house, 'pop', 400); fly(house, fx); });
    const say = () => audio.say(`tw:${id}:${T().line = 3 - (T().line || 2)}`), person = button('visit-who', face(who), () => { animate(person, 'pop', 400); say(); });
    const row = el('div', 'reward-buttons'), cap = el('div', 'visit-cap');
    if (price) {
      const b = button('visit-deco' + (store.purse() < price ? ' far' : ''), `<span>${next === 2 ? '🌸' : '✨'}</span><b>⭐ ${price}</b>`, () => {
        if (store.purse() < price) { audio.sfx.bad(); audio.say('tw:decopoor'); return; }
        audio.stop();
        payStars({ node: el('div', 'pic', buildingSVG(id, next)), price, say: ['tw:decoq'], onPaid() {
          store.spend(price); st.built[id] = next; store.save(); close(); showTown(app); audio.sfx.tada(); confetti();
          app.later(() => { visit(id); audio.say('tw:deco'); }, 400);
        } });
      });
      row.append(b);
    }
    row.append(button('big next', '✔', () => { audio.stop(); audio.setCaptionElement(null); close(); }));
    const mid = el('div', 'visit-row'); mid.append(house, person);
    card.append(el('div', 'reward-label', name), mid, cap, row);
    audio.setCaptionElement(cap); audio.sfx[sound](); app.later(() => { fly(house, fx); say(); }, 350);
  }
  function askParty() {
    if (store.purse() < PARTY) { audio.sfx.bad(); audio.say('tw:n:plaza', 'pet:poor'); return; }
    payStars({ node: el('div', 'pic', buildingSVG('plaza')), price: PARTY, say: ['tw:n:plaza'], onPaid() { store.spend(PARTY); st.parties = (st.parties || 0) + 1; store.save(); showParty(app); } });
  }
}
// Iš pastato pasipila ženkliukai
function fly(node, list) {
  const r = node.getBoundingClientRect(), layer = el('div', 'fx-layer'); document.body.appendChild(layer);
  for (let i = 0; i < 9; i++) { const s = el('i', 'tw-fly', list[i % list.length]); s.style.left = r.left + r.width * (0.2 + Math.random() * 0.6) + 'px'; s.style.top = r.top + r.height * 0.5 + 'px'; s.style.setProperty('--x', Math.random() * 24 - 12 + 'vmin'); s.style.animationDelay = i * 0.09 + 's'; layer.appendChild(s); }
  setTimeout(() => layer.remove(), 2600);
}

// ---------- miestelio šventė: naktis, fejerverkai, šoka visi gyventojai ----------
function showParty(app) {
  if (!app.enter('party', 'party', () => showTown(app))) return;
  const { screen } = app, sky = el('div', 'party-sky'), row = el('div', 'party-row'), crowd = el('div', 'party-crowd'), ids = built();
  (ids.length ? ids : ['home', 'plaza', 'circus']).slice(0, 12).forEach(id => row.appendChild(el('div', '', buildingSVG(id, 3))));
  const people = [...new Set([...FAMILY_IDS, ...ids.map(id => BUILDINGS[id][2])])];
  people.forEach((who, i) => { const n = face(who, 'party-who'); n.style.animationDelay = -i * 0.17 + 's'; crowd.appendChild(n); });
  screen.append(sky, row, crowd, button('round home', '<span>⬅</span>', app.back));
  let alive = true, n = 0;
  screen._cleanup = () => { alive = false; clearInterval(timer); };
  const boom = (x = 8 + Math.random() * 84, y = 8 + Math.random() * 42) => {
    const f = el('div', 'boom'), color = ['#FFD54A', '#FF6B9A', '#6FD3FF', '#8BE06A', '#C79BFF', '#fff'][rnd(6)]; f.style.left = x + '%'; f.style.top = y + '%'; f.style.color = color;
    f.innerHTML = Array.from({ length: 16 }, (_, i) => `<i style="--a:${i * 22.5}deg;--d:${i % 2 ? 11 : 17}vmin"></i>`).join('');
    sky.appendChild(f); setTimeout(() => f.remove(), 1500);
    if (n++ % 3 === 0) audio.sfx.sparkle(); else audio.sfx.pop();
  };
  const timer = setInterval(() => { if (alive && n < 46) boom(); }, 420);
  sky.addEventListener('pointerdown', e => { const r = sky.getBoundingClientRect(); boom(100 * (e.clientX - r.left) / r.width, 100 * (e.clientY - r.top) / r.height); });      // paspaudus danguje – dar vienas
  audio.sfx.tada(); app.later(() => audio.say('tw:party'), 500);
  app.later(() => { const b = button('big next party-ok', '✔', app.back); screen.appendChild(b); }, 7000);
}

// ---------- taupyklė: padėjus 10, po savaitės randama 12 ----------
export const PIGS = 5, SAVE = 10, GAIN = 2, DAYS = 7;
const daysOf = x => { const a = new Date(x.d + 'T12:00'), b = new Date(store.today() + 'T12:00'); return Math.min(DAYS, Math.max(0, Math.round((b - a) / 864e5))); };
export const bankReady = () => S().bank.some(x => daysOf(x) >= DAYS);
export function showBank(app) {
  if (!app.enter('town bank', 'bank', () => showTown(app))) return;
  const top = el('div', 'world-top'), row = el('div', 'bank-row'), money = el('div', 'pill stars'), bank = S().bank;
  top.append(button('round home', '<span>⬅</span>', app.back), el('h2', 'world-title', '🐷 Taupyklė'), el('div', 'pill bank-rule', `⭐ ${SAVE} <i>→ 7 📅 →</i> ⭐ ${SAVE + GAIN}`), money);
  app.screen.append(top, row);
  const draw = () => {
    money.innerHTML = `⭐ <b>${store.purse()}</b>`; row.innerHTML = '';
    for (let i = 0; i < PIGS; i++) {
      const x = bank[i], d = x ? daysOf(x) : 0, gold = d >= DAYS;
      const b = button('pig' + (gold ? ' gold' : x ? '' : ' empty'), `<div class="pig-pic" style="--k:${x ? (0.62 + 0.38 * d / DAYS).toFixed(2) : 0.8}">${pigSVG(gold)}</div>`, () => (gold ? take(i, b) : x ? early(i, d) : put(b)));
      b.append(x ? el('span', 'pig-days', Array.from({ length: DAYS }, (_, k) => `<i class="${k < d ? 'on' : ''}"></i>`).join('')) : el('span', 'pig-put', `＋ ⭐ ${SAVE}`));
      row.appendChild(b);
    }
  };
  function put(node) {
    if (store.purse() < SAVE) { audio.sfx.bad(); animate(node, 'shake', 500); audio.say('pet:poor'); return; }
    payStars({ node: el('div', 'pic', pigSVG(false)), price: SAVE, say: ['tw:n:bank'], onPaid() { store.spend(SAVE); bank.push({ d: store.today() }); store.save(); audio.sfx.giliukas(); draw(); animate(row.children[bank.length - 1], 'pop', 400); audio.say('bank:put'); } });
  }
  function take(i, node) {
    bank.splice(i, 1); store.spend(-SAVE); store.addStars('bank', GAIN); store.save();
    burst(node, 16); audio.sfx.tada(); confetti(); audio.say('bank:got'); app.later(draw, 500);
  }
  function early(i, d) {
    const { card, close } = overlay('bank-ask'), btns = el('div', 'reward-buttons');
    btns.append(button('big no', '⭐ 10', () => { audio.stop(); close(); bank.splice(i, 1); store.spend(-SAVE); draw(); audio.sfx.flip(); audio.say('bank:back'); }), button('big next', '⏳', () => { audio.stop(); close(); audio.sfx.good(); }));
    card.append(el('div', 'bank-big', pigSVG(false)), el('div', 'pig-days', Array.from({ length: DAYS }, (_, k) => `<i class="${k < d ? 'on' : ''}"></i>`).join('')), btns);
    audio.say('bank:left:' + (DAYS - d), 'bank:early');
  }
  draw();
  app.later(() => audio.say(bankReady() ? 'bank:ready' : bank.length >= PIGS ? 'bank:full' : 'bank:hi'), 300);
}

// ---------- gyvūnų prieglauda: trys dovanos – ir gyvūnėlis laimingas; už kiekvieną – širdelė ----------
export const GIFTS = [['food', 5], ['bed', 5], ['toy', 5]], MEDALS = [[3, '🥉'], [8, '🥈'], [16, '🥇']];
const FOOD = { suniukas: '🦴', kaciukas: '🐟', eziukas: '🍎', zuikutis: '🥕', lapiukas: '🍇', voveriukas: '🌰', oziukas: '🥬', parselis: '🌽' };
const giftPic = (id, step) => [FOOD[id], '🛏️', '⚽'][step];
export function showShelter(app) {
  if (!app.enter('town shelter', 'shelter', () => showTown(app))) return;
  const sh = S().shelter, top = el('div', 'world-top'), hearts = el('div', 'pill dg-hearts'), money = el('div', 'pill stars'), grid = el('div', 'dg-grid');
  top.append(button('round home', '<span>⬅</span>', app.back), el('h2', 'world-title', '🐾 Prieglauda'), hearts, money);
  app.screen.append(top, grid);
  // visi laimingi – kitą kartą atkeliauja nauji
  if (CRITTERS.every(id => sh.steps[id] >= 3)) { sh.steps = {}; store.save(); }
  const draw = () => {
    money.innerHTML = `⭐ <b>${store.purse()}</b>`;
    hearts.innerHTML = `❤️ <b>${sh.hearts}</b> ${MEDALS.map(([n, m]) => `<i class="${sh.hearts >= n ? 'on' : ''}">${m}</i>`).join('')}`;
    grid.innerHTML = '';
    CRITTERS.forEach(id => {
      const step = sh.steps[id] || 0, b = button('dg-card s' + step, critterSVG(id, step), () => give(id, b));
      b.dataset.id = id;
      b.append(step >= 3 ? el('span', 'dg-need done', '❤️') : el('span', 'dg-need' + (store.purse() < GIFTS[step][1] ? ' far' : ''), `<u>${giftPic(id, step)}</u> ⭐ ${GIFTS[step][1]}`));
      grid.appendChild(b);
    });
  };
  function give(id, node) {
    const step = sh.steps[id] || 0;
    if (step >= 3) { audio.sfx.chirp(700); animate(node, 'pet-hop', 800); audio.say('dg:' + id + ':ok'); return; }
    const [kind, price] = GIFTS[step], ask = step ? ['dg:' + kind] : ['dg:' + id, 'dg:' + kind];
    if (store.purse() < price) { audio.sfx.bad(); audio.say(...ask, 'pet:poor'); return; }
    payStars({ node: pic(giftPic(id, step)), price, say: ask, onPaid() {
      store.spend(price); sh.steps[id] = step + 1;
      const done = step === 2, medal = done && MEDALS.find(([n]) => n === sh.hearts + 1);
      if (done) sh.hearts++;
      store.save(); draw();
      const x = grid.querySelector(`[data-id="${id}"]`); animate(x, 'pet-hop', 800); burst(x);
      if (done) { audio.sfx.tada(); confetti(); } else audio.sfx.sparkle();
      app.later(() => audio.say(done ? 'dg:' + id + ':ok' : 'dg:thanks:' + (step + 1), medal ? 'dg:medal' : CRITTERS.every(k => sh.steps[k] >= 3) ? 'dg:all' : null), 500);
    } });
  }
  draw();
  app.later(() => audio.say('dg:hi'), 300);
}

export const TOWN_PHRASES = [...BUILD_IDS.flatMap(id => ['tw:n:' + id, `tw:${id}:1`, `tw:${id}:2`]), 'tw:n:circus', 'tw:n:bank', 'tw:n:plaza', 'tw:hi', 'tw:hi2', 'tw:save', 'tw:goalok', 'tw:built', 'tw:all', 'tw:decoq', 'tw:deco', 'tw:decopoor', 'tw:party',
  'bank:hi', 'bank:put', 'bank:got', 'bank:early', 'bank:back', 'bank:ready', 'bank:full', ...Array.from({ length: DAYS }, (_, i) => 'bank:left:' + (i + 1)),
  'dg:hi', 'dg:thanks:1', 'dg:thanks:2', 'dg:medal', 'dg:all', ...GIFTS.map(g => 'dg:' + g[0]), ...CRITTERS.flatMap(id => ['dg:' + id, `dg:${id}:ok`])];
