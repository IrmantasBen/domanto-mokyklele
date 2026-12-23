// Anglų kalba: žodžiai, skaičiai ir spalvos (žodynas – data/english.json, angliškas balsas – papildomas garsų paketas).
// Frazių ID: en:… – angliškai, enlt:… – lietuviška žodžio reikšmė, eng:… – lietuviški paaiškinimai.
import { COLORS, shuffle, sample, pick, range } from '../data.js';
import { el, tap, animate } from '../ui.js';
import { pic, shapeSVG } from '../art.js';
import * as audio from '../audio.js';
import { askAloud } from './quiz.js';
import { playPairs, PAIRS } from './memory.js';
import { between, numberChoices, objectGroup } from './numbers.js';

let loading = null;
export function loadWords() {
  if (!loading) loading = fetch('data/english.json').then(r => r.json()).catch(e => { loading = null; throw e; });
  return loading;
}
const words = (d, ...cats) => cats.flatMap(c => d[c].map(([w, p, lt]) => ({ w, p, lt, cat: c })));
const wordCard = w => { const n = el('div', 'en-card'); n.append(el('b', '', w.w), el('span', '', w.lt)); return n; };

// Išgirsk žodį ir surask paveikslėlį
export const en_listen = {
  id: 'en_listen', world: 'english', tasks: 6,
  async play(api) {
    api.screen.classList.add('cap-top');
    const d = await loadWords(), L = api.level;
    const pool = words(d, ...[['animals'], ['animals', 'food'], ['animals', 'food', 'things'], ['food', 'things', 'me'], ['animals', 'food', 'things', 'me', 'nature']][L - 1]);
    const k = [3, 4, 4, 5, 6][L - 1], targets = sample(pool, api.tasks);
    for (let t = 0; t < api.tasks; t++) {
      api.clear();
      const w = targets[t], say = (L >= 3 ? 'en:q:' : 'en:w:') + w.w;
      const ear = el('button', 'en-ear', '👂');
      tap(ear, () => audio.say(say));
      api.stage.appendChild(ear);
      api.prompt(t === 0 ? 'eng:listen' : null, say);
      const near = L === 5 ? pool.filter(x => x.cat === w.cat) : pool;            // 5 lygyje – visi iš tos pačios grupės
      const others = sample(near.filter(x => x !== w), k - 1);
      await api.choose(shuffle([w, ...others]).map(x => ({ node: pic(x.p), correct: x === w, say: ['en:w:' + w.w, 'enlt:' + w.w],
        onPick: x === w ? () => ear.replaceWith(wordCard(w)) : null })), 'pics');
      api.step();
    }
  },
};

// Kaip tai pasakyti angliškai? Atsakymai perskaitomi balsu
export const en_word = {
  id: 'en_word', world: 'english', tasks: 6,
  async play(api) {
    api.screen.classList.add('quiz-mode');
    const d = await loadWords(), L = api.level;
    const pool = words(d, ...[['animals'], ['food'], ['things', 'nature'], ['animals', 'food', 'things', 'me', 'nature'], ['polite']][L - 1]);
    for (const w of sample(pool, api.tasks)) {
      if (!api.alive) return;
      api.clear();
      const card = el('div', 'quiz-q en-q'), text = el('span', '', `${w.lt} – kaip angliškai?`);
      card.append(pic(w.p, 'mid'), text);
      api.stage.appendChild(card);
      // 4 lygyje klaidina panašiai skambantys žodžiai: ta pati pirma raidė arba tas pats ilgis
      const near = L === 4 ? pool.filter(x => x !== w && (x.w[0] === w.w[0] || (x.w.length === w.w.length && x.cat === w.cat))) : [];
      const others = [...new Set([...shuffle(near), ...shuffle(pool)])].filter(x => x !== w).slice(0, L >= 4 ? 3 : 2);
      await askAloud(api, {
        card, q: ['enlt:' + w.w, 'eng:how'], after: ['en:w:' + w.w],
        opts: shuffle([w, ...others]).map(x => ({ t: x.w, id: 'en:w:' + x.w, ok: x === w })),
        onRight() { text.innerHTML = ''; text.append(wordCard(w)); card.classList.add('fact'); },
      });
      api.step();
    }
  },
};

// Poros: paveikslėlis ir angliškas žodis
export const en_pairs = {
  id: 'en_pairs', world: 'english', tasksFor: l => PAIRS[l - 1],
  async play(api) {
    const d = await loadWords(), n = PAIRS[api.level - 1];
    const pool = words(d, ...[['animals'], ['animals', 'food'], ['food', 'things'], ['things', 'me', 'nature'], ['animals', 'food', 'things', 'nature']][api.level - 1]);
    const cards = sample(pool, n).flatMap(w => [
      { key: w.w, node: () => pic(w.p), say: 'en:w:' + w.w },
      { key: w.w, node: () => el('div', 'en-face' + (w.w.length > 6 ? ' s' : ''), w.w), say: 'en:w:' + w.w },
    ]);
    await playPairs(api, cards, 'eng:pairs');
  },
};

// Koks tai skaičius?
export const en_num = {
  id: 'en_num', world: 'english', tasks: 6,
  async play(api) {
    const L = api.level, [lo, hi] = [[1, 5], [1, 10], [1, 15], [11, 20], [1, 10]][L - 1];
    const targets = L === 5 ? sample(range(1, 10).map(x => x * 10), api.tasks) : sample([...range(lo, hi), ...range(lo, hi)], api.tasks);
    for (let t = 0; t < api.tasks; t++) {
      api.clear();
      const n = targets[t], say = 'en:n:' + n;
      const ear = el('button', 'en-ear', '👂');
      tap(ear, () => audio.say(say));
      api.stage.appendChild(ear);
      api.prompt(t === 0 ? 'eng:num' : null, say);
      let choices = L === 5 ? numberChoices(n, 4, 10, 100, 10) : numberChoices(n, L === 1 ? 3 : 4, lo, hi);
      if (L === 5 && n >= 30 && n <= 90) choices = numberChoices(n, 3, 10, 100, 10).concat(numberChoices(10 + n / 10, 1));      // thirty ir thirteen!
      choices = shuffle(choices);
      const right = choices.find(c => c.node.textContent === String(n));
      for (const c of choices) c.correct = c === right;
      right.say = [say, 'n:' + n];
      right.onPick = () => { ear.textContent = n; ear.classList.add('done'); };
      await api.choose(choices, 'numbers');
      api.step();
    }
  },
};

// Suskaičiuok angliškai: 1–2 lygis – daiktai, 3 – skaičiai žodžiais, 4–5 – sudėtis ir atimtis
export const en_count = {
  id: 'en_count', world: 'english', tasks: 5,
  async play(api) {
    const d = await loadWords(), L = api.level, things = shuffle(d.plurals);
    if (L === 3) api.screen.classList.add('quiz-mode');
    let last = 0;
    for (let t = 0; t < api.tasks; t++) {
      api.clear();
      const [plural, obj] = things[t % things.length];
      if (L >= 4) {
        const sub = L === 5 && t % 2 === 0;
        const a = sub ? between(4, 10) : between(1, L === 4 ? 5 : 6), b = sub ? between(1, Math.min(5, a - 1)) : between(1, L === 4 ? 4 : Math.min(5, 10 - a)), ans = sub ? a - b : a + b;
        const eq = el('div', 'equation'), hole = el('div', 'eq-num q', '?');
        const group = (n, label = n) => { const g = el('div', 'eq-group'), box = objectGroup(obj, n, 'tight'); g.append(el('div', 'eq-num', String(label)), box); return g; };
        if (sub) {
          const g = group(a, `${a} − ${b}`);
          [...g.lastChild.children].slice(a - b).forEach(o => o.classList.add('eaten'));
          eq.append(g, el('div', 'op', '='), hole);
        } else eq.append(group(a), el('div', 'op', '+'), group(b), el('div', 'op', '='), hole);
        api.stage.appendChild(eq);
        api.prompt(`en:${sub ? 'sub' : 'sum'}:${a}:${b}`);
        const choices = numberChoices(ans, 4, 0, 12);
        for (const c of choices) if (c.correct) { c.say = ['en:n:' + ans]; c.onPick = () => { hole.textContent = ans; hole.classList.replace('q', 'ok'); }; }
        await api.choose(choices, 'numbers');
        api.step();
        continue;
      }
      let n;
      do n = between(...[[1, 5], [4, 10], [2, 8]][L - 1]); while (n === last);
      last = n;
      const card = L === 3 && el('div', 'quiz-q', '<span>🔊 &nbsp;How many?</span>');
      if (card) api.stage.appendChild(card);
      const field = el('div', 'count-field' + (n > 5 || L === 3 ? ' m' : ''));
      let counted = 0;
      for (let i = 0; i < n; i++) {
        const item = el('button', 'count-item');
        item.appendChild(pic(obj));
        tap(item, () => {
          if (item.classList.contains('counted') || !api.alive) return;
          counted++;
          item.classList.add('counted');
          item.appendChild(el('b', 'badge', String(counted)));
          animate(item, 'pop', 400);
          audio.sfx.count(counted);
          api.say('en:n:' + counted);
        });
        field.appendChild(item);
      }
      api.stage.appendChild(field);
      if (L === 3) {
        const opts = shuffle([n, ...sample([n - 2, n - 1, n + 1, n + 2].filter(x => x > 0), 2)]);
        await askAloud(api, { card, q: ['en:howmany:' + plural], after: ['en:n:' + n], opts: opts.map(x => ({ t: d.numbers[x], id: 'en:n:' + x, ok: x === n })) });
      } else {
        api.prompt(t === 0 ? 'eng:count' : null, 'en:howmany:' + plural);
        const choices = numberChoices(n, L === 1 ? 3 : 4, 1, 12);
        for (const c of choices) if (c.correct) c.say = ['en:n:' + n];
        await api.choose(choices, 'numbers');
      }
      api.step();
    }
  },
};

// Spalvos: spalva -> spalvota figūra -> kelios spalvotos figūros
const CS = ['red', 'blue', 'yellow', 'green', 'orange', 'pink'], CN = ['red', 'blue', 'yellow', 'green'];
export const en_color = {
  id: 'en_color', world: 'english', tasks: 6,
  async play(api) {
    api.screen.classList.add('cap-top');
    const d = await loadWords(), L = api.level;
    const same = (a, b) => a.c === b.c && a.s === b.s && a.n === b.n;
    const make = () => (L <= 2 ? { c: pick(d.colors.slice(0, L === 1 ? 4 : 10)) } : L === 3 ? { c: pick(CS), s: pick(d.shapes) } : { c: pick(CN), s: pick(d.shapes), n: between(2, 4) });
    const id = x => (L <= 2 ? 'en:c:' + x.c : L === 3 ? `en:cs:${x.c}:${x.s}` : `en:cn:${x.n}:${x.c}:${x.s}`);
    const node = x => {
      if (L <= 2) return pic('color:' + COLORS[x.c].hex);
      const box = el('div', 'en-shapes n' + (x.n || 1));
      for (let i = 0; i < (x.n || 1); i++) { const s = el('div', 'shape'); s.innerHTML = shapeSVG(x.s, COLORS[x.c].hex); box.appendChild(s); }
      return box;
    };
    let last = null;
    for (let t = 0; t < api.tasks; t++) {
      api.clear();
      let x;
      do x = make(); while (last && same(x, last));
      last = x;
      const opts = [x];
      // panašūs variantai: skiriasi tik viena savybe
      const twist = [];
      if (L >= 3) twist.push({ ...x, c: pick(CN.filter(c => c !== x.c)) }, { ...x, s: pick(d.shapes.filter(s => s !== x.s)) });
      if (L >= 4) twist.push({ ...x, n: x.n === 2 ? 3 : x.n - 1 });
      for (const o of twist) if (!opts.some(y => same(o, y))) opts.push(o);
      while (opts.length < [3, 4, 4, 4, 6][L - 1]) { const o = make(); if (!opts.some(y => same(o, y))) opts.push(o); }
      const ear = el('button', 'en-ear', '👂');
      tap(ear, () => audio.say(id(x)));
      api.stage.appendChild(ear);
      api.prompt(t === 0 ? (L <= 2 ? 'eng:color' : 'eng:figure') : null, id(x));
      await api.choose(shuffle(opts).map(o => ({ node: node(o), correct: o === x, say: [id(x)] })), L <= 2 ? 'pics' : 'pics en-figures n' + opts.length);
      api.step();
    }
  },
};
