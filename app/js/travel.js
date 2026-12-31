// Kelionė po Lietuvą: žemėlapis su 12 vietų. Kiekvienoje – trumpas pasakojimas, 5 užduotys ir antspaudas į keliautojo pasą.
// Pirmas apsilankymas – bronzinis antspaudas, antras – sidabrinis, trečias – auksinis; vėliau užduotys maišomos, todėl kelionė nesibaigia.
// Turinys – data/travel.json, piešiniai – pages-more.js (tie patys, kuriuos galima nuspalvinti piešimo studijoje).
// Frazės: tv:go|n|map|card|cnt:<vieta>, tv:s:<vieta>:<dalis>, tv:q|f:<vieta>:<klausimas>; bendros tv:* – tools/phrases-life.json.
import * as audio from './audio.js';
import * as store from './store.js';
import { shuffle, sample, pick } from './data.js';
import { el, button, tap, animate, confetti, overlay, wait } from './ui.js';
import { avatar, pic } from './art.js';
import { mascot } from './mascots.js';
import { colored, PLACES } from './pages-more.js';
import { askAloud } from './games/quiz.js';
import { between, numberChoices } from './games/numbers.js';
import './life-art.js';

let loading = null;
export function loadTravel() {
  if (!loading) loading = fetch('data/travel.json').then(r => r.json()).catch(e => { loading = null; throw e; });
  return loading;
}
const T = () => (store.getState().travel ||= { at: 'vilnius', by: '🚗', s: {} });
const visits = id => T().s[id] || 0;
const MEDAL = ['', 'bronze', 'silver', 'gold'], MEDAL_ICON = ['', '🥉', '🥈', '🥇'];
const medal = id => Math.min(3, visits(id));
const VEHICLES = ['🚗', '🚂', '🚲', '🎈'];
const picture = id => colored(PLACES[id]).replace('<svg ', '<svg preserveAspectRatio="xMidYMid slice" ');

// ---------- žemėlapis ----------
const W = 342, H = 268, X = lon => (lon - 20.9) * 57.07, Y = lat => (56.5 - lat) * 100;
const xy = ([lon, lat]) => [X(lon), Y(lat)];
const line = (list, close = true) => 'M' + list.map(p => xy(p).map(n => n.toFixed(1)).join(' ')).join('L') + (close ? 'Z' : '');
const curve = list => {                                                     // švelni kreivė per taškus
  const p = list.map(xy); let d = `M${p[0].map(n => n.toFixed(1)).join(' ')}`;
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
    d += `C${[b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (e[0] - b[0]) / 6, c[1] - (e[1] - b[1]) / 6, c[0], c[1]].map(n => n.toFixed(1)).join(' ')}`;
  }
  return d;
};
const BORDER = [[21.06, 56.07], [21.33, 56.22], [21.6, 56.32], [22.05, 56.42], [22.6, 56.38], [22.95, 56.4], [23.17, 56.37], [23.5, 56.33], [23.75, 56.36], [24.1, 56.26], [24.55, 56.29], [24.9, 56.42], [25.05, 56.2], [25.5, 56.16], [25.7, 56.1], [26, 55.96], [26.2, 55.87], [26.38, 55.71], [26.6, 55.68], [26.62, 55.58], [26.55, 55.4], [26.8, 55.3], [26.47, 55.33], [26.26, 55.13], [26.3, 54.98], [25.86, 54.93], [25.7, 54.8], [25.75, 54.58], [25.55, 54.35], [25.6, 54.17], [25.8, 54.23], [25.78, 54.15], [25.55, 54.15], [25.5, 54.3], [25.35, 54.25], [25.2, 54.21], [25.08, 54.13], [24.82, 54.14], [24.77, 53.97], [24.39, 53.89], [23.93, 53.93], [23.51, 53.95], [23.48, 54.14], [23.36, 54.23], [23.05, 54.31], [22.79, 54.36], [22.7, 54.45], [22.7, 54.63], [22.87, 54.79], [22.85, 54.9], [22.58, 55.06], [22.05, 55.08], [21.65, 55.18], [21.38, 55.28], [21.19, 55.34], [21.25, 55.45], [21.17, 55.55], [21.13, 55.7], [21.07, 55.8], [21.05, 55.92]];
const SPIT = [[21.09, 55.72], [21.02, 55.52], [20.93, 55.28], [20.99, 55.28], [21.07, 55.48], [21.12, 55.69]];
const NEMUNAS = [[24.2, 53.9], [23.98, 54.02], [24.1, 54.25], [23.95, 54.4], [24.05, 54.6], [23.9, 54.78], [23.88, 54.9], [23.5, 55.05], [23.1, 55.08], [22.75, 55.07], [22.3, 55.08], [21.85, 55.15], [21.38, 55.31]];
const NERIS = [[25.75, 54.86], [25.42, 54.82], [25.25, 54.69], [24.95, 54.78], [24.6, 54.98], [24.3, 55.08], [23.88, 54.9]];
const tree = (lon, lat, k = 1) => { const [x, y] = xy([lon, lat]); return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k})"><path d="M-1 3 V6 H1 V3Z" fill="#8B5A2B"/><path d="M0 -8 L5 -1 H3 L6 4 H-6 L-3 -1 H-5Z" fill="#3E9A56"/></g>`; };
const mapSVG = `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
<rect width="${W}" height="${H}" fill="#DDF0DB"/><path d="M0 0 H${X(21.06)} L${xy([21.06, 56.07]).join(' ')} L${xy([21.05, 55.92]).join(' ')} L${xy([21.13, 55.7]).join(' ')} L${xy([21.25, 55.45]).join(' ')} L${xy([21.19, 55.34]).join(' ')} L${xy([21.3, 55.2]).join(' ')} L${X(21.1)} ${Y(54.95)} L0 ${Y(54.9)}Z" fill="#8FD3F4"/>
<g fill="none" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".8"><path d="M1 22 q3 -3 6 0"/><path d="M1 96 q3 -3 6 0"/><path d="M2 152 q3 -3 6 0"/></g>
<path d="${line(BORDER)}" fill="#7DBB6B" transform="translate(0 4)" opacity=".55"/><path d="${line(BORDER)}" fill="#C6E89B" stroke="#fff" stroke-width="3.6" stroke-linejoin="round"/><path d="${line(SPIT)}" fill="#F6DD9A" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/>
<g fill="none" stroke="#5DB7EA" stroke-linecap="round"><path d="${curve(NEMUNAS)}" stroke-width="3.4"/><path d="${curve(NERIS)}" stroke-width="2.6"/></g>
${[[24.45, 54.2], [24.6, 54.12, 0.8], [23.75, 54.2, 0.9], [25.5, 55.3], [25.8, 55.62, 0.9], [25.65, 55.4, 0.8], [22.6, 55.55], [22.8, 55.48, 0.8], [23.0, 55.2, 0.9], [25.3, 54.42, 0.8], [24.2, 55.62], [24.35, 55.55, 0.8], [21.75, 55.45, 0.9], [24.75, 55.2, 0.9], [26.2, 55.45, 0.8], [22.5, 56.25, 0.8], [23.9, 56.22, 0.8]].map(t => tree(...t)).join('')}
<g fill="#5DB7EA"><ellipse cx="${X(25.95)}" cy="${Y(55.5)}" rx="5" ry="3"/><ellipse cx="${X(26.05)}" cy="${Y(55.3)}" rx="4" ry="2.6"/><ellipse cx="${X(23.45)}" cy="${Y(54.27)}" rx="3.6" ry="2.4"/></g></svg>`;
const spot = (n, at) => { n.style.left = (100 * X(at[0]) / W).toFixed(2) + '%'; n.style.top = (100 * Y(at[1]) / H).toFixed(2) + '%'; };
const SIDE = ['palanga', 'klaipeda', 'nida'];                              // pajūrio pavadinimai – dešinėje, kad tilptų
function pin(p, cls = '', plain = false) {
  const b = button('tv-pin ' + cls + (SIDE.includes(p.id) ? ' side' : ''), '');
  b.dataset.id = p.id;
  spot(b, p.at);
  if (!plain) b.appendChild(el('span', 'tv-dot', picture(p.id))); else b.appendChild(el('span', 'tv-dot flag', '📍'));
  b.appendChild(el('b', '', p.name));
  return b;
}
const mapBox = () => { const wrap = el('div', 'tv-map-wrap'), map = el('div', 'tv-map', mapSVG); wrap.appendChild(map); return [wrap, map]; };

export async function showTravel(app, { say = true } = {}) {
  if (!app.enter('world theme-travel tv', 'travel', app.hub)) return;
  const { screen } = app, t = T();
  const top = el('div', 'world-top');
  top.append(button('round home', '<span>⬅</span>', app.back), el('h2', 'world-title', '🧭 Kelionė po Lietuvą'));
  const [wrap, map] = mapBox(), side = el('div', 'tv-side'), main = el('div', 'tv-main');
  main.append(wrap, side);
  screen.append(top, main);

  const guide = el('div', 'tv-guide'), m = mascot('small'), bubble = el('div', 'bubble');
  guide.append(m, bubble);
  const pass = button('tv-pass-btn', '', () => { audio.sfx.flip(); showPassport(app); });
  const garage = el('div', 'tv-cars');
  for (const v of VEHICLES) {
    const b = button('tv-car' + (v === t.by ? ' cur' : ''), v, () => {
      garage.querySelectorAll('.cur').forEach(n => n.classList.remove('cur'));
      b.classList.add('cur'); t.by = v; store.save(); audio.sfx.pop(); car.firstChild.textContent = v; animate(car, 'pop', 400);
    });
    garage.appendChild(b);
  }
  side.append(guide, garage, pass);
  audio.setCaptionElement(bubble);
  screen._cleanup = audio.onSpeaking(on => m.classList.toggle('talking', on));

  const car = el('div', 'tv-vehicle', `<span>${t.by}</span>`);
  const places = await loadTravel().catch(() => []);
  if (!screen.contains(map)) return;
  const here = places.find(p => p.id === t.at) || places[0], n = places.filter(p => visits(p.id)).length;
  if (!here) return;
  pass.innerHTML = `<span>📘</span><b>Mano pasas</b><i>${n} / ${places.length}</i>`;
  let going = false;
  for (const p of places) {
    const b = pin(p, visits(p.id) ? MEDAL[medal(p.id)] : 'new');
    if (visits(p.id)) b.firstChild.appendChild(el('i', 'tv-medal', MEDAL_ICON[medal(p.id)]));
    tap(b, async () => {
      if (going) return;
      going = true;
      const from = places.find(x => x.id === t.at) || here, still = from === p;
      map.querySelectorAll('.tv-pin').forEach(x => x.classList.toggle('to', x === b));
      if (!still) {
        const [a, c] = [xy(from.at), xy(p.at)];
        map.insertAdjacentHTML('beforeend', `<svg class="tv-route" viewBox="0 0 ${W} ${H}"><path d="M${a.join(' ')} Q${(a[0] + c[0]) / 2} ${(a[1] + c[1]) / 2 - 22} ${c.join(' ')}"/></svg>`);
        map.appendChild(car);
        car.classList.toggle('flip', t.by !== '🎈' && c[0] > a[0]);         // emoji mašinos žiūri į kairę
        car.classList.add('drive'); spot(car, p.at);
      }
      audio.sfx.good();
      const my = map;
      await Promise.all([audio.say('tv:go:' + p.id), wait(still ? 300 : 1700)]);
      if (!screen.contains(my)) return;
      t.at = p.id; store.save();
      openPlace(app, p);
    });
    map.appendChild(b);
  }
  spot(car, here.at); map.appendChild(car);
  const hint = () => audio.say(n ? 'tv:pick' : 'tv:hi');
  tap(m, hint);
  if (say) app.later(hint, 350);
}

// ---------- pasakojimas ----------
function openPlace(app, p) {
  if (!app.enter('story theme-travel tv-story', 'story', () => showTravel(app))) return;
  const { screen } = app;
  let i = -1, turn = 0;
  const top = el('div', 'topbar'), main = el('div', 'story-main'), view = el('div', 'story-pic'), side = el('div', 'story-side'), text = el('p', 'story-text'), m = mascot('small'), acts = el('div', 'story-acts');
  const dots = el('div', 'dots', p.s.map(() => '<i></i>').join('')), pictureBox = el('div', 'tv-scene', picture(p.id)), extras = el('div', 'tv-extras');
  top.append(button('round home', '<span>⬅</span>', app.back), el('div', 'story-name', `📍 ${p.name}`), dots, button('round replay', '<span>🔊</span>', () => tell()));
  view.append(pictureBox, extras); side.append(text, m); main.append(view, side); screen.append(top, main, acts);
  audio.setCaptionElement(null);
  screen._cleanup = audio.onSpeaking(on => m.classList.toggle('talking', on));
  tap(text, () => tell()); tap(m, () => tell());
  const next = button('big next', '➜', () => { audio.sfx.flip(); if (i < p.s.length - 1) show(i + 1); else visit(app, p); });
  acts.appendChild(next);
  async function tell() {
    const my = ++turn;
    acts.classList.remove('ready');
    await audio.say(i === 0 && visits(p.id) ? 'tv:again' : null, `tv:s:${p.id}:${i}`);
    if (my === turn && screen.contains(acts)) acts.classList.add('ready');
  }
  function show(k) {
    i = k;
    const [words, [x, y, zoom], stickers = []] = p.s[i];
    text.textContent = words; animate(text, 'story-in', 400);
    pictureBox.style.transformOrigin = `${x / 2}% ${y / 1.25}%`; pictureBox.style.transform = `scale(${k ? 1 + (zoom - 1) * .45 : 1})`;      // pradžioje matyti visas vaizdas
    extras.innerHTML = ''; stickers.forEach((s, j) => { const n = pic(s, 'tv-extra'); n.style.animationDelay = .5 + j * .25 + 's'; extras.appendChild(n); });
    [...dots.children].forEach((d, j) => d.classList.toggle('on', j <= i));
    next.firstChild.textContent = i === p.s.length - 1 ? '🎒' : '➜';
    tell();
  }
  show(0);
}

// ---------- užduotys ----------
export function makeRound(p, places, been) {
  const free = been >= 3, level = free ? 1 + between(0, 2) : been + 1;
  const all = p.q.map((q, i) => ({ q, i })), qs = shuffle(free ? sample(all, 2) : all.filter(x => x.q[0] === level));
  return { level, play: async api => {
    const card = level === 1 || free && between(0, 1);
    const list = [() => question(api, p, qs[0]), () => howMany(api, p, level), () => (card ? postcard : onMap)(api, p, places, level), () => question(api, p, qs[1]), () => puzzle(api, p, level)];
    for (const step of list) {
      if (!api.alive) return;
      api.clear();
      api.screen.classList.remove('quiz-mode', 'cap-top');
      await step();
      api.step();
    }
  } };
}
async function visit(app, p) {
  const places = await loadTravel(), { level, play } = makeRound(p, places, visits(p.id));
  const r = await app.play({ id: 'travel', world: 'travel', tasks: 5, play }, { short: true, level });
  if (r === 'abort') { showTravel(app); return; }
  T().s[p.id] = visits(p.id) + 1;
  store.save(); store.emit('travel');
  showPassport(app, p.id);
}
async function question(api, p, { q, i }) {
  api.screen.classList.add('quiz-mode');
  const card = el('div', 'quiz-q tv-q'), text = el('span', '', q[1]);
  card.append(el('div', 'tv-thumb', picture(p.id)), text);
  api.stage.appendChild(card);
  await askAloud(api, { card, q: [`tv:q:${p.id}:${i}`], after: [`tv:f:${p.id}:${i}`],
    opts: shuffle(q.slice(3).map(([e, t], k) => ({ p: e, t, id: 'qa:' + t, ok: k === 0 }))), onRight() { text.textContent = q[2]; card.classList.add('fact'); } });
}
async function howMany(api, p, level) {
  api.screen.classList.add('cap-top');
  const [lo, hi] = [[3, 6], [5, 10], [8, 15]][level - 1], n = between(lo, hi), field = el('div', 'count-field' + (n > 10 ? ' s' : n > 5 ? ' m' : ''));
  let counted = 0;
  for (let i = 0; i < n; i++) {
    const it = el('button', 'count-item'); it.appendChild(pic(p.obj)); it.style.setProperty('--r', between(-9, 9) + 'deg');
    tap(it, () => { if (it.classList.contains('counted') || !api.alive) return; it.classList.add('counted'); it.appendChild(el('b', 'badge', String(++counted))); audio.sfx.count(counted); api.say('n:' + counted); });
    field.appendChild(it);
  }
  api.stage.appendChild(field);
  api.prompt('tv:cnt:' + p.id);
  await api.choose(numberChoices(n, level > 1 ? 4 : 3, 1, 20), 'nums');
}
async function postcard(api, p, places, level) {
  api.screen.classList.add('cap-top');
  const others = sample(places.filter(x => x.id !== p.id), level > 1 ? 3 : 2);
  api.prompt('tv:card:' + p.id);
  await api.choose(shuffle([p, ...others]).map(x => ({ node: el('div', 'tv-card', picture(x.id)), correct: x === p, say: ['tv:n:' + p.id] })), 'tv-cards');
}
// Vieta žemėlapyje: 2 lygyje smeigtukai su paveikslėliais, 3 – tik su pavadinimais
function onMap(api, p, places, level) {
  return new Promise(resolve => {
    api.screen.classList.add('cap-top');
    const [wrap, map] = mapBox(), show = [p, ...sample(places.filter(x => x.id !== p.id), 3)];
    let done = false;
    for (const x of shuffle(show)) {
      const b = pin(x, 'ask', level === 3);
      b.dataset.ok = x === p ? 1 : 0;
      tap(b, async () => {
        if (done || !api.alive || b.classList.contains('off')) return;
        if (x !== p) { api.mistake(); audio.sfx.bad(); animate(b, 'shake', 500); b.classList.add('off'); api.say('tv:n:' + x.id, 'tv:map:' + p.id); return; }
        done = true; b.classList.add('to');
        await api.correct(b, ['tv:n:' + p.id]);
        resolve();
      });
      map.appendChild(b);
    }
    api.stage.appendChild(wrap);
    api.prompt('tv:map:' + p.id);
  });
}
// Atvirutės dėlionė: palietus du gabaliukus jie susikeičia vietomis
function puzzle(api, p, level) {
  return new Promise(resolve => {
    api.screen.classList.add('cap-top');
    const [c, r] = [[2, 2], [3, 2], [3, 3]][level - 1], n = c * r, board = el('div', 'tv-puz');
    board.style.setProperty('--c', c); board.style.setProperty('--r', r);
    let order, first = null, done = false;
    do order = shuffle(Array.from({ length: n }, (_, i) => i)); while (order.some((x, i) => x === i));
    const cells = order.map((_, i) => {
      const b = el('button', 'tv-piece'); b.dataset.i = i;
      tap(b, async () => {
        if (done || !api.alive) return;
        if (first === null) { first = i; b.classList.add('sel'); audio.sfx.tap(); return; }
        cells[first].classList.remove('sel');
        if (first === i) { first = null; return; }
        [order[first], order[i]] = [order[i], order[first]];
        draw(first); draw(i); animate(cells[first], 'pop', 300); animate(b, 'pop', 300); audio.sfx.snap(); first = null;
        if (order.every((x, k) => x === k)) { done = true; board.classList.add('done'); await api.correct(board, ['tv:puz:ok']); resolve(); }
      });
      board.appendChild(b);
      return b;
    });
    const draw = i => {
      const k = order[i]; cells[i].dataset.k = k;
      cells[i].innerHTML = `<span style="width:${c * 100}%;height:${r * 100}%;left:${-100 * (k % c)}%;top:${-100 * Math.floor(k / c)}%">${picture(p.id)}</span>`;
    };
    order.forEach((_, i) => draw(i));
    api.stage.appendChild(board);
    api.prompt('tv:puz');
  });
}

// ---------- keliautojo pasas ----------
export async function showPassport(app, fresh = null) {
  if (!app.enter('world theme-travel tv-passport', 'passport', () => showTravel(app))) return;
  const { screen } = app, t = T(), places = await loadTravel().catch(() => []);
  const top = el('div', 'world-top'), grid = el('div', 'tv-stamps'), n = places.filter(p => visits(p.id)).length;
  top.append(button('round home', '<span>⬅</span>', app.back), el('h2', 'world-title', '📘 Keliautojo pasas'), el('div', 'pill', `📍 <b>${n} / ${places.length}</b>`));
  if (t.all) top.appendChild(button('tv-dip-btn', '🏅', () => { audio.sfx.sparkle(); diploma(t.gold); }));
  screen.append(top, grid);
  places.forEach((p, i) => {
    const v = medal(p.id), b = button('tv-stamp ' + (v ? MEDAL[v] : 'none'), '', () => {
      if (b.classList.contains('sel')) { audio.sfx.good(); T().at = p.id; store.save(); openPlace(app, p); return; }
      grid.querySelectorAll('.sel').forEach(x => x.classList.remove('sel'));
      b.classList.add('sel'); audio.sfx.tap(); audio.say('tv:n:' + p.id, v ? null : 'tv:empty');
    });
    b.dataset.id = p.id; b.style.setProperty('--t', [-7, 5, -3, 8, -5, 3][i % 6] + 'deg');
    const seal = el('span', 'tv-seal');
    seal.append(el('span', 'tv-round', v ? picture(p.id) : '<em>?</em>'), v ? el('i', 'tv-medal', MEDAL_ICON[v]) : el('i', 'tv-go', '▶'));
    b.append(seal, el('b', '', p.name));
    grid.appendChild(b);
  });
  if (!fresh) { audio.say('tv:pass'); return; }
  const b = grid.querySelector(`[data-id="${fresh}"]`), v = visits(fresh);
  b.classList.add('stamping');
  await wait(500);
  if (!screen.contains(grid)) return;
  audio.sfx.crack(); b.classList.add('hit'); confetti(v <= 3 ? 40 : 14);
  await audio.say('tv:stamp:' + Math.min(4, v));
  if (!screen.contains(grid)) return;
  const all = places.every(p => visits(p.id)), gold = places.every(p => medal(p.id) === 3);
  if (all && !t.all || gold && !t.gold) {
    t.all = true; if (gold) t.gold = true;
    store.addStars('travel', 10); store.save();
    diploma(gold, true);
  }
}
function diploma(gold, fresh) {
  const { card, close } = overlay('reward tv-diploma' + (gold ? ' gold' : ''));
  const who = el('div', 'tv-dip-who'); who.appendChild(avatar('domantas'));
  card.append(el('div', 'tv-dip-title', gold ? 'Lietuvos žinovo diplomas' : 'Lietuvos keliautojo diplomas'), who, el('div', 'tv-dip-name', 'DOMANTAS'),
    el('div', 'reward-label', gold ? 'Visi 12 antspaudų – auksiniai!' : 'Aplankė visas 12 vietų!'), fresh ? el('div', 'reward-unlock', '⭐ +10') : '', button('big next', '✔', () => { audio.stop(); close(); }));
  audio.sfx.tada(); confetti();
  audio.say(gold ? 'tv:gold' : 'tv:all');
}
