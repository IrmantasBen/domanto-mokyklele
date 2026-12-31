// Mano kūnas: „Kūno dalys“, „Kas viduje?“ (organai) ir „Kūno sistemos“. Klausimai „Kūno paslaptys“ – tools/quiz-3.txt (organizmas).
// Frazės: bp:n|q:<dalis>, bp:w:<dalis> – kam reikalinga; bo:n|q|f|w:<organas>, bo:go:* – maisto ir oro kelionė;
// bs:n|q|f|w|d:<sistema>, bx:* – bandymai (tools/phrases-world.json).
import { shuffle, sample } from '../data.js';
import { el, button, tap, animate, wait } from '../ui.js';
import { pic } from '../art.js';
import * as audio from '../audio.js';
import { guess } from './science.js';
import { askAloud } from './quiz.js';
import { sortInto } from './maze.js';
import { VW, VH, ORGANS, EXTRA, SYSTEMS, SYSTEM_IDS, skinSVG, xraySVG, systemSVG, organLayer, spotsOf, silhouette, FACE_SVG, HAND_SVG } from '../body-art.js';

// ---------- figūra su paliečiamomis vietomis ----------
// zones: { dalis: [[x, y, spindulys], …] }
export function figure(svg, [w, h], cls = '') {
  const fig = el('div', 'bd-fig ' + cls, svg);
  fig.style.setProperty('--ar', w / h);
  return { fig, zone(id, [x, y, r], extra = '') {
    const b = button('bz ' + extra, ''); b.dataset.p = id;
    b.style.left = 100 * (x - r) / w + '%'; b.style.top = 100 * (y - r) / h + '%'; b.style.width = 200 * r / w + '%'; b.style.height = 200 * r / h + '%';
    fig.appendChild(b); return b;
  } };
}
const both = z => z.flatMap(([x, y, r]) => (x === 100 ? [[x, y, r]] : [[x, y, r], [200 - x, y, r]]));
const PARTS = {
  galva: ['Galva', [[100, 46, 35]]], kaklas: ['Kaklas', [[100, 96, 12]]], pilvas: ['Pilvas', [[100, 196, 27]]], ranka: ['Ranka', both([[56, 146, 15], [44, 182, 15], [30, 228, 18]])], koja: ['Koja', both([[80, 266, 17], [80, 306, 17]])], peda: ['Pėda', both([[71, 356, 16]])],
  petys: ['Petys', both([[64, 118, 13]])], krutine: ['Krūtinė', [[100, 134, 21]]], alkune: ['Alkūnė', both([[49, 164, 13]])], plastaka: ['Plaštaka', both([[30, 232, 17]])], slaunis: ['Šlaunis', both([[80, 256, 15]])], kelis: ['Kelis', both([[81, 288, 14]])], blauzda: ['Blauzda', both([[80, 322, 14]])],
};
const FACE = {
  plaukai: ['Plaukai', [[150, 44, 34]]], kakta: ['Kakta', [[150, 99, 20]]], antakis: ['Antakis', [[104, 116, 16], [196, 116, 16]]], akis: ['Akis', [[105, 152, 20], [195, 152, 20]]], nosis: ['Nosis', [[150, 176, 20]]],
  skruostas: ['Skruostas', [[82, 198, 20], [218, 198, 20]]], lupos: ['Lūpos', [[150, 224, 20]]], smakras: ['Smakras', [[150, 255, 13]]], ausis: ['Ausis', [[49, 156, 22], [251, 156, 22]]],
};
const HAND = {
  nykstys: ['Nykštys', [[56, 152, 26]]], smilius: ['Smilius', [[106, 86, 25]]], didysis: ['Didysis pirštas', [[150, 70, 25]]], bevardis: ['Bevardis pirštas', [[193, 86, 25]]], mazylis: ['Mažylis', [[232, 116, 24]]],
  riesas: ['Riešas', [[156, 272, 25]]], krumplis: ['Krumplis', [[120, 156, 15], [154, 148, 15], [186, 156, 15], [209, 172, 13]]], nagas: ['Nagas', [[42, 136, 17], [100, 46, 16], [150, 26, 16], [198, 46, 16], [240, 84, 16]]],
};
export const PART_NAMES = { ...PARTS, ...FACE, ...HAND };
const SETS = [
  { zones: PARTS, ids: ['galva', 'kaklas', 'pilvas', 'ranka', 'koja', 'peda'], svg: skinSVG, vb: [VW, VH] },
  { zones: PARTS, ids: ['petys', 'krutine', 'alkune', 'plastaka', 'slaunis', 'kelis', 'blauzda', 'peda'], svg: skinSVG, vb: [VW, VH] },
  { zones: FACE, ids: Object.keys(FACE), svg: () => FACE_SVG, vb: [300, 300] },
  { zones: HAND, ids: Object.keys(HAND), svg: () => HAND_SVG, vb: [300, 300], over: ['krumplis', 'nagas'] },           // šios vietos yra ant pirštų, todėl atsiranda tik kai jų klausiama
  { zones: PARTS, ids: ['galva', 'kaklas', 'petys', 'krutine', 'alkune', 'plastaka', 'pilvas', 'kelis', 'peda'], svg: skinSVG, vb: [VW, VH], ask: 'bp:w:' },
];
// Vienas klausimas figūroje: paliesti nurodytą vietą. Suklydus pasakoma, kas paliesta.
function touch(api, { board, zones, ids, want, ask, name, wrongSay, after, label, onRight }) {
  return new Promise(resolve => {
    const { fig, zone } = board; let done = false;
    fig.querySelectorAll('.bz, .bd-label').forEach(n => n.remove());
    for (const id of ids) for (const z of zones[id]) {
      const b = zone(id, z, id === want ? 'want' : ''); b.dataset.ok = id === want ? 1 : 0;
      tap(b, async () => {
        if (done || !api.alive) return;
        if (id !== want) { api.mistake(); audio.sfx.bad(); animate(b, 'miss', 700); api.say(wrongSay(id), ask); return; }
        done = true; onRight?.();
        fig.querySelectorAll('.bz.want').forEach(x => x.classList.add('hit'));
        const [x, y] = zones[want][0], [w, h] = fig.dataset.vb.split(','), t = el('b', 'bd-label'); t.textContent = label;
        t.style.left = 100 * x / w + '%'; t.style.top = 100 * y / h + '%'; fig.appendChild(t);
        await api.correct(b, after);
        resolve();
      });
    }
    api.prompt(ask);
  });
}
const makeBoard = (api, svg, vb, cls) => { const b = figure(svg, vb, cls); b.fig.dataset.vb = vb.join(','); api.stage.appendChild(b.fig); return b; };

export const parts = {
  id: 'parts', world: 'body', tasksFor: l => [5, 6, 6, 6, 6][l - 1],
  async play(api) {
    api.screen.classList.add('cap-side');
    const S = SETS[api.level - 1], board = makeBoard(api, S.svg(), S.vb, S.vb[0] === S.vb[1] ? 'square' : ''), zones = Object.fromEntries(S.ids.map(id => [id, S.zones[id][1]]));
    for (const want of sample(S.ids, api.tasks)) {
      if (!api.alive) return;
      const ids = S.ids.filter(id => !S.over?.includes(id) || id === want);
      await touch(api, { board, zones, ids, want, ask: (S.ask || 'bp:q:') + want, wrongSay: id => 'bp:n:' + id, after: S.ask ? ['bp:n:' + want] : [], label: S.zones[want][0] });
      api.step();
    }
  },
};

// ==================== Kas viduje? ====================
const FIVE = ['smegenys', 'plauciai', 'sirdis', 'skrandis', 'zarnynas'], ALL = Object.keys(ORGANS);
const spots = id => spotsOf(id, true);
export const nameOf = id => ORGANS[id]?.name || EXTRA[id][0];
const organCard = (id, cls = '') => { const n = el('div', 'bd-card ' + cls); n.append(pic('bd:' + id), el('b', '', nameOf(id))); return n; };
export const organs = {
  id: 'organs', world: 'body', tasksFor: l => [5, 6, 6, 6, 7][l - 1],
  async play(api) {
    api.screen.classList.add(api.level > 2 ? 'cap-top' : 'cap-side');
    if (api.level === 3) return whatFor(api);
    if (api.level === 4) return putBack(api);
    if (api.level === 5) return journey(api);
    const ids = api.level === 1 ? FIVE : ALL, board = makeBoard(api, xraySVG(organLayer(ids)), [VW, VH]), zones = Object.fromEntries(ids.map(id => [id, spots(id)]));
    for (const want of sample(ids, api.tasks)) {
      if (!api.alive) return;
      const node = board.fig.querySelector(`.b-organ[data-o="${want}"]`);
      await touch(api, { board, zones, ids, want, ask: 'bo:q:' + want, wrongSay: id => 'bo:n:' + id, after: ['bo:f:' + want], label: nameOf(want), onRight: () => node.classList.add('lit') });
      node.classList.remove('lit');
      api.step();
    }
  },
};
// 3 lygis: ką veikia organas
async function whatFor(api) {
  for (const id of sample(ALL, api.tasks)) {
    if (!api.alive) return;
    api.clear();
    api.prompt('bo:w:' + id);
    await api.choose(shuffle([id, ...sample(ALL.filter(x => x !== id), 3)]).map(x => ({ node: organCard(x), correct: x === id, say: ['bo:n:' + id], onPick: () => {} })), 'bd-cards');
    api.step();
  }
}
// 4 lygis: sudėti organus į vietas
async function putBack(api) {
  const ids = ['smegenys', 'plauciai', 'sirdis', 'kepenys', 'skrandis', 'zarnynas'], row = el('div', 'bd-row'), hand = el('div', 'bd-hand');
  const board = figure(xraySVG(ids.map(silhouette).join('')), [VW, VH], 'holes');
  row.append(board.fig, hand); api.stage.appendChild(row);
  let want = null, solved;
  for (const id of ids) for (const z of spots(id)) {
    const b = board.zone(id, z);
    tap(b, async () => {
      if (!want || !api.alive || b.classList.contains('full')) return;
      if (id !== want) { api.mistake(); audio.sfx.bad(); animate(b, 'miss', 700); api.say('bo:miss', 'bo:put:' + want); return; }
      want = null; audio.sfx.snap(); hand.innerHTML = '';
      board.fig.querySelectorAll(`.bz[data-p="${id}"]`).forEach(x => x.classList.add('full'));
      board.fig.querySelector(`.b-hole[data-o="${id}"]`).classList.add('in');
      await api.correct(board.fig.querySelector(`.b-hole[data-o="${id}"]`), ['bo:f:' + id]);
      solved();
    });
  }
  for (const id of shuffle(ids)) {
    if (!api.alive) return;
    board.fig.querySelectorAll('.bz').forEach(b => { b.dataset.ok = b.dataset.p === id ? 1 : 0; });
    hand.innerHTML = ''; hand.appendChild(organCard(id, 'big')); animate(hand, 'pop', 400);
    want = id; api.prompt('bo:put:' + id);
    await new Promise(r => (solved = r));
    api.step();
  }
}
// 5 lygis: obuolio ir oro kelionė kūne
const AT = { burna: [100, 74], stemple: [100, 122], skrandis: [120, 184], plonoji: [100, 222], storoji: [123, 218], nosis: [100, 62], trachea: [100, 104], plauciai: [80, 146], sirdis: [106, 143] };
export const TRIPS = [
  { sys: 'virskinimas', token: '🍎', path: ['burna', 'stemple', 'skrandis', 'plonoji', 'storoji'] },
  { sys: 'kvepavimas', token: '💨', path: ['nosis', 'trachea', 'plauciai', 'sirdis'] },
];
async function journey(api) {
  let k = 0;
  for (const { sys, token, path } of TRIPS) {
    if (!api.alive) return;
    api.clear();
    const row = el('div', 'bd-row'), side = el('div', 'bd-side'), { fig } = figure(systemSVG(sys), [VW, VH]), t = el('span', 'bd-token', token);
    const move = id => { t.style.left = 100 * AT[id][0] / VW + '%'; t.style.top = 100 * AT[id][1] / VH + '%'; };
    move(path[0]); fig.appendChild(t); row.append(fig, side); api.stage.appendChild(row);
    for (let i = 1; i < path.length; i++) {
      if (!api.alive) return;
      const right = path[i], others = sample(path.slice(i + 1).concat(path.slice(0, i - 1), ['inkstai', 'pusle', 'kepenys']), 2);
      api.prompt('bo:go:' + k++);
      const picked = api.choose(shuffle([right, ...others]).map(x => ({ node: organCard(x), correct: x === right, say: ['bo:n:' + right], onPick: () => { if (x === right) { audio.sfx.pop(); move(right); } } })), 'bd-cards col');
      side.innerHTML = ''; side.appendChild(api.stage.querySelector(':scope > .choices'));
      await picked;
      api.step();
    }
    if (api.alive) { t.classList.add('gone'); await api.say('bo:end:' + sys); }
  }
}

// ==================== Kūno sistemos ====================
const MEMBERS = { griauciai: ['kaukole', 'sonkauliai', 'stuburas'], raumenys: ['bicepsas', 'pilvo'], kraujotaka: ['sirdis', 'kraujagysles'], nervai: ['smegenys', 'nervas'], kvepavimas: ['plauciai', 'trachea', 'nosis'], virskinimas: ['skrandis', 'zarnynas', 'stemple', 'burna'], slapimas: ['inkstai', 'pusle'] };
// Bandymai: [id, sistema, ženkliukas, teisingas ir klaidingas spėjimas]
export const EXPERIMENTS = [
  ['run', 'kraujotaka', '🏃', ['🐇', 'Plaks greičiau'], ['🐢', 'Plaks lėčiau']], ['breath', 'kvepavimas', '🌬️', ['🎈', 'Išsipūs'], ['🥜', 'Susitrauks']],
  ['hot', 'nervai', '☕', ['⚡', 'Greitai atšoks'], ['🗿', 'Liks vietoje']], ['arm', 'raumenys', '💪', ['🥊', 'Storas ir kietas'], ['🧦', 'Plonas ir minkštas']],
  ['cut', 'kraujotaka', '🩹', ['✨', 'Atsiras šašas'], ['🕳️', 'Neužgis niekada']], ['sweat', 'oda', '☀️', ['💦', 'Prakaituos'], ['🥶', 'Drebės']], ['cold', 'raumenys', '❄️', ['🥶', 'Drebės'], ['💦', 'Prakaituos']],
];
const CASES = { griauciai: ['🚲', '🩹'], raumenys: ['📦', '💪'], kraujotaka: ['✂️', '🩸'], nervai: ['🧊', '✋'], kvepavimas: ['🏃', '💨'], virskinimas: ['🍎', '😋'], slapimas: ['🥤', '🚽'] };
const sysCard = id => { const n = el('div', 'bd-sys', systemSVG(id)); return n; };
export const systems = {
  id: 'systems', world: 'body', tasksFor: l => (l === 3 ? 6 : 5),
  async play(api) {
    const { level } = api;
    api.screen.classList.add(level === 2 || level === 5 ? 'quiz-mode' : 'cap-top');
    if (level === 3) {
      const cats = sample(SYSTEM_IDS, 3), queue = shuffle(cats.flatMap(c => sample(MEMBERS[c], 2).map(x => ({ c, x }))));
      await sortInto(api, { cats: cats.map(c => ({ id: c, label: SYSTEMS[c].name, icon: 'bs:' + c })), queue, node: q => organCard(q.x), small: q => pic('bd:' + q.x), name: q => 'bo:n:' + q.x, ask: 'bs:sort', drop: q => 'bs:n:' + q.c, wrong: q => 'bs:hint:' + q.c });
      if (api.alive) await api.correct(api.stage.querySelector('.sort-boxes'));
      return;
    }
    if (level === 4) {
      for (const [id, sys, icon, yes, no] of sample(EXPERIMENTS, api.tasks)) {
        if (!api.alive) return;
        api.clear();
        const row = el('div', 'bd-row exp'), fig = el('div', 'bd-fig still', sys === 'oda' ? skinSVG() : systemSVG(sys)), side = el('div', 'bd-side'); fig.style.setProperty('--ar', VW / VH);
        fig.appendChild(el('span', 'bd-badge', icon)); row.append(fig, side); api.stage.appendChild(row);
        const opts = shuffle([[...yes, 1], [...no, 0]]).map(([p, t, ok]) => { const node = el('div', 'guess-word'); node.append(pic(p), el('b', '', t)); return { node, ok: !!ok, id: `bx:${id}:${ok ? 'a' : 'b'}` }; });
        const done = guess(api, { ask: 'bx:' + id, cls: 'bd-guess', opts, fact: 'bx:' + id + ':f', reveal: async () => { fig.classList.remove('still'); fig.classList.add('do-' + id); audio.sfx.sparkle(); await wait(1100); } });
        side.appendChild(api.stage.querySelector(':scope > .choices'));
        await done;
        api.step();
      }
      return;
    }
    for (const id of sample(SYSTEM_IDS, api.tasks)) {
      if (!api.alive) return;
      api.clear();
      const set = n => shuffle([id, ...sample(SYSTEM_IDS.filter(x => x !== id), n - 1)]);
      if (level === 1) {
        api.prompt('bs:q:' + id);
        await api.choose(set(3).map(x => ({ node: sysCard(x), correct: x === id, say: ['bs:f:' + id] })), 'bd-systems');
      } else {
        const card = el('div', 'quiz-q'), text = el('span'), key = (level === 2 ? 'bs:w:' : 'bs:d:') + id;
        text.textContent = audio.phraseText(key);
        if (level === 5) { const s = el('div', 'quiz-scene n2'); s.append(...CASES[id].map(p => pic(p))); card.classList.add('with-scene'); card.appendChild(s); }
        card.appendChild(text); api.stage.appendChild(card);
        await askAloud(api, { card, q: [key], after: ['bs:f:' + id], opts: set(level === 2 ? 3 : 4).map(x => ({ p: 'bs:' + x, t: SYSTEMS[x].name, id: 'bs:n:' + x, ok: x === id })), onRight() { text.textContent = audio.phraseText('bs:f:' + id); card.classList.add('fact'); } });
      }
      api.step();
    }
  },
};
