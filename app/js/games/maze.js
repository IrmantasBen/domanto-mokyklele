// Galvosūkiai: Labirintas ir Rūšiuok.
import { CATEGORIES, FAMILY, shuffle, sample, pick } from '../data.js';
import { el, tap, animate } from '../ui.js';
import { avatar, pic } from '../art.js';
import * as audio from '../audio.js';

// ---- Labirintas: nuvesk Domantą pas draugą ----
const MAZE_SIZE = [[5, 3], [8, 5], [11, 7], [14, 9], [13, 8]];
const FRIENDS = ['mikas', 'benas', 'senelis', 'mociute', 'azuolas', 'vytis'];

// Labirintas be ciklų: open[r][c].r – praeinama į dešinę, .d – praeinama žemyn
function makeMaze(cols, rows) {
  const open = Array.from({ length: rows }, () => Array.from({ length: cols }, () => ({ r: false, d: false, seen: false })));
  const stack = [[0, 0]]; open[0][0].seen = true;
  while (stack.length) {
    const [r, c] = stack[stack.length - 1];
    const next = shuffle([[r - 1, c], [r + 1, c], [r, c - 1], [r, c + 1]].filter(([a, b]) => open[a]?.[b] && !open[a][b].seen))[0];
    if (!next) { stack.pop(); continue; }
    const [a, b] = next;
    if (a === r) open[r][Math.min(b, c)].r = true; else open[Math.min(a, r)][c].d = true;
    open[a][b].seen = true; stack.push(next);
  }
  return open;
}

const same = (p, q) => p[0] === q[0] && p[1] === q[1];

export const maze = {
  id: 'maze', world: 'logic', tasks: 3,
  async play(api) {
    const [cols, rows] = MAZE_SIZE[api.level - 1];
    const friends = shuffle(FRIENDS);
    for (let t = 0; t < api.tasks; t++) {
      api.clear();
      const open = makeMaze(cols, rows), who = friends[t], S = 100;
      const key = p => p[0] * cols + p[1];
      const nb = ([r, c]) => {
        const o = [];
        if (open[r][c].r) o.push([r, c + 1]);
        if (open[r][c].d) o.push([r + 1, c]);
        if (c && open[r][c - 1].r) o.push([r, c - 1]);
        if (r && open[r - 1][c].d) o.push([r - 1, c]);
        return o;
      };
      // kelias tarp langelių, jei jis ne ilgesnis nei max žingsnių
      const route = (from, to, max) => {
        const prev = new Map([[key(from), null]]);
        let layer = [from];
        for (let d = 0; d <= max && layer.length; d++) {
          const nx = [];
          for (const p of layer) {
            if (same(p, to)) { const path = []; for (let q = p; q; q = prev.get(key(q))) path.unshift(q); return path; }
            for (const q of nb(p)) if (!prev.has(key(q))) { prev.set(key(q), p); nx.push(q); }
          }
          layer = nx;
        }
        return null;
      };
      const goal = [rows - 1, cols - 1];
      const box = el('div', 'maze');
      box.style.setProperty('--cols', cols); box.style.setProperty('--rows', rows);
      let walls = `M0 0 H${cols * S} V${rows * S} H0 Z`;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        if (c < cols - 1 && !open[r][c].r) walls += ` M${(c + 1) * S} ${r * S} v${S}`;
        if (r < rows - 1 && !open[r][c].d) walls += ` M${c * S} ${(r + 1) * S} h${S}`;
      }
      box.innerHTML = `<svg viewBox="0 0 ${cols * S} ${rows * S}"><polyline class="mz-path" points=""/><path class="mz-walls" d="${walls}"/></svg>`;
      const line = box.querySelector('.mz-path');
      const token = avatar('domantas', 'mz-av'), friend = avatar(who, 'mz-av');
      const place = (n, [r, c]) => { n.style.left = (c + 0.5) / cols * 100 + '%'; n.style.top = (r + 0.5) / rows * 100 + '%'; };
      place(friend, goal);
      // 5 lygis: pakeliui reikia paimti dovaną – ji padedama aklavietėje, toli nuo tiesaus kelio
      const straight = route([0, 0], goal, cols * rows);
      let gift = null, giftNode = null;
      if (api.level === 5) {
        const ends = shuffle(open.flatMap((row, r) => row.map((_, c) => [r, c]))).filter(p => nb(p).length === 1 && !same(p, goal) && !same(p, [0, 0]) && !straight.some(q => same(q, p)));
        gift = ends.map(p => ({ p, far: Math.min(...straight.map(q => route(q, p, 99).length)) })).sort((a, b) => b.far - a.far)[Math.min(2, ends.length - 1)].p;
        giftNode = el('div', 'mz-av mz-gift', '🎁');
        place(giftNode, gift);
        box.append(giftNode);
      }
      box.append(friend, token);
      box._solution = gift ? [...route([0, 0], gift, 999), ...route(gift, goal, 999).slice(1)] : straight;      // naudoja automatinis testas
      let path = [[0, 0]], down = false, finished = false, resolveMaze;
      const head = () => path[path.length - 1];
      const redraw = () => { line.setAttribute('points', path.map(([r, c]) => `${(c + 0.5) * S},${(r + 0.5) * S}`).join(' ')); place(token, head()); };
      const cellAt = e => {
        const q = box.getBoundingClientRect();
        const c = Math.floor((e.clientX - q.left) / q.width * cols), r = Math.floor((e.clientY - q.top) / q.height * rows);
        return r >= 0 && c >= 0 && r < rows && c < cols ? [r, c] : null;
      };
      const move = e => {
        const cell = cellAt(e);
        if (!cell || finished || same(cell, head())) return;
        const seg = route(head(), cell, 3);                  // greitai braukiant pirštas gali peršokti kelis langelius
        if (!seg) return;
        for (const p of seg.slice(1)) {
          const back = path.findIndex(x => same(x, p));
          if (back >= 0) path = path.slice(0, back + 1); else path.push(p);
        }
        audio.sfx.flip(); redraw();
        if (giftNode && seg.some(p => same(p, gift))) { audio.sfx.sparkle(); giftNode.remove(); giftNode = null; api.say('maze:got'); }
        if (same(head(), goal) && giftNode) { animate(giftNode, 'glow', 900); api.say('maze:gift'); return; }
        if (same(head(), goal)) { finished = true; resolveMaze(); }
      };
      box.addEventListener('pointerdown', e => {
        if (!api.alive) return;
        try { box.setPointerCapture(e.pointerId); } catch {}
        down = true;
        const cell = cellAt(e);
        if (cell && !finished && !route(head(), cell, 3)) { animate(token, 'glow', 800); api.say('maze:hint'); }
        move(e);
      });
      box.addEventListener('pointermove', e => { if (down && api.alive) move(e); });
      const up = () => { down = false; };
      box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
      const done = new Promise(r => (resolveMaze = r));
      api.stage.appendChild(box);
      redraw();
      api.prompt('maze:' + who, gift ? 'maze:gift' : null);
      await done;
      await api.correct(box, [FAMILY[who].say]);
      api.step();
    }
  },
};

// ---- Rūšiuok į dėžes ----
const CAT_INFO = {
  fruit: ['Vaisiai', '🍎'], animals: ['Gyvūnai', '🐶'], vehicles: ['Transportas', '🚗'], clothes: ['Drabužiai', '👕'],
  veggies: ['Daržovės', '🥕'], sea: ['Jūra', '🐟'], birds: ['Paukščiai', '🐦'],
  flies: ['Skrenda', '✈️'], swims: ['Plaukia', '🐟'], land: ['Juda žeme', '🚗'],
  winter: ['Žiema', '❄️'], summer: ['Vasara', '☀️'], autumn: ['Ruduo', '🍂'],
  hot: ['Karšta', '🔥'], coldy: ['Šalta', '🧊'], sharp: ['Aštru', '✂️'],
};
// 5 lygis: rūšiuojama pagal savybę, o ne pagal rūšį
const PROPS = {
  flies: ['🦋', '🐝', '🦅', '🚁', '🚀', '🦇'], swims: ['⛵', '🐬', '🦈', '🚢', '🐙', '🐳'], land: ['🚂', '🐘', '🚲', '🦒', '🚌', '🐴'],
  winter: ['⛄', '🛷', '⛸️', '🧤', '🧣', '🎿'], summer: ['🏖️', '🍦', '🕶️', '🍓', '👙', '🏊'], autumn: ['🍄', '🌰', '🎃', '🍁', '☂️', '🌧️'],
  hot: ['☕', '🍲', '🌋', '☀️', '🕯️'], coldy: ['⛄', '🍦', '❄️', '🏔️', '🐧'], sharp: ['🔪', '🌵', '🦔', '🪚', '📌'],
};
const SORT_SETS = [
  [['fruit', 'vehicles'], ['animals', 'clothes'], ['vehicles', 'animals'], ['clothes', 'fruit']],
  [['fruit', 'veggies'], ['sea', 'birds']],
  [['fruit', 'veggies', 'clothes'], ['sea', 'birds', 'vehicles'], ['fruit', 'veggies', 'animals'], ['animals', 'vehicles', 'clothes']],
  [['fruit', 'veggies', 'animals', 'birds'], ['sea', 'birds', 'vehicles', 'clothes'], ['fruit', 'veggies', 'sea', 'clothes'], ['animals', 'birds', 'sea', 'vehicles']],
  [['flies', 'swims', 'land'], ['winter', 'summer', 'autumn'], ['hot', 'coldy', 'sharp']],
];
const SORT_COUNT = [6, 8, 9, 12, 12];

export const sort = {
  id: 'sort', world: 'logic', tasksFor: level => SORT_COUNT[level - 1],
  async play(api) {
    const cats = shuffle(pick(SORT_SETS[api.level - 1]));
    const per = Math.ceil(api.tasks / cats.length);
    // dėžės pavyzdys tarp daiktų nesikartoja; pomidoro nėra, nes dėl jo galima ginčytis
    const queue = shuffle(cats.flatMap(c => sample((PROPS[c] || CATEGORIES[c]).filter(x => x !== CAT_INFO[c][1] && x !== '🍅'), per).map(x => ({ c, x })))).slice(0, api.tasks);
    if (api.level >= 4) api.screen.classList.add('cap-top');
    await sortInto(api, { cats: cats.map(c => ({ id: c, label: CAT_INFO[c][0], icon: CAT_INFO[c][1] })), queue, node: q => pic(q.x), ask: api.level === 5 ? 'sort:prop' : 'sort:q', drop: q => 'cat:' + q.c });
    await api.correct(api.stage.querySelector('.sort-boxes'));
  },
};
// Daiktai po vieną dedami į dėžes. cats – [{ id, label, icon }], queue – [{ c: dėžė, x }], ask – užduoties frazė;
// node / small – kaip daiktas atrodo laukdamas ir dėžėje, name – daikto pavadinimo frazė, wrong – paaiškinimas suklydus, drop – ką pasakyti įdėjus
export async function sortInto(api, { cats, queue, node, small = node, ask, name, wrong, drop }) {
  const holder = el('div', 'sort-item'), boxes = el('div', 'sort-boxes n' + cats.length);
  let i = 0, busy = false, resolveAll;
  const show = () => {
    const q = queue[i], n = node(q);
    holder.innerHTML = ''; holder.dataset.cat = q.c; holder.appendChild(n); animate(n, 'pop', 400); busy = false;
    if (name) { if (i) api.prompt(name(q)); else api.prompt(ask, name(q)); } else if (!i) api.prompt(ask);
  };
  for (const c of cats) {
    const b = el('button', 'sbox'), inn = el('div', 'sbox-in'), label = el('div', 'sbox-label'), icon = el('span');
    icon.appendChild(pic(c.icon)); label.append(icon, c.label);
    b.dataset.cat = c.id;
    b.append(label, inn);
    tap(b, async () => {
      if (busy || !api.alive || i >= queue.length) return;
      const q = queue[i];
      if (q.c !== c.id) {
        if (!wrong) { api.wrong(b); return; }
        api.mistake(); audio.sfx.bad(); animate(b, 'shake', 500); api.say(wrong(q)); return;
      }
      busy = true;
      audio.sfx.snap();
      inn.appendChild(small(q));
      animate(b, 'pop', 400);
      holder.innerHTML = '';
      api.step();
      i++;
      const id = drop?.(q); if (id) await api.say(id); else await api.wait(350);
      if (i < queue.length) show(); else resolveAll();
    });
    boxes.appendChild(b);
  }
  api.stage.append(holder, boxes);
  const all = new Promise(r => (resolveAll = r));
  show();
  await all;
}
