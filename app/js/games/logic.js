// Galvosūkiai: Kas bus toliau? Kas netinka? Šešėliai.
import { CATEGORIES, shuffle, sample, pick } from '../data.js';
import { el } from '../ui.js';
import { pic, shapeSVG } from '../art.js';

const ALL = Object.values(CATEGORIES).flat();
const PATTERNS = [['AB'], ['AAB', 'ABB', 'ABC'], ['ABCD', 'AABB', 'ABC', 'ABBC']];

// 4 ir 5 lygis: tarpas gali būti ir eilės viduryje. 5 lygyje atskirai keičiasi figūra ir spalva.
const HARD_PATTERNS = ['ABAC', 'AABC', 'ABCB', 'ABBA', 'AABBC'];
const FORMS = ['circle', 'square', 'triangle', 'star', 'heart', 'diamond'], INKS = ['#F2343B', '#2F6BFF', '#FFD21F', '#22B24C', '#FF8A1F'];
async function patternHard(api) {
  for (let t = 0; t < api.tasks; t++) {
    api.clear();
    let seq, same, node, wrong, len;
    if (api.level === 4) {
      const pat = pick(HARD_PATTERNS), symbols = [...new Set(pat)], items = sample(ALL, symbols.length + 1);
      const map = Object.fromEntries(symbols.map((s, i) => [s, items[i]]));
      len = pat.length * 2;
      seq = Array.from({ length: len }, (_, i) => map[pat[i % pat.length]]);
      node = x => pic(x); same = (a, b) => a === b; wrong = items;
    } else {
      const forms = sample(FORMS, 2 + (t % 2)), inks = sample(INKS, 3 - (t % 2));                    // 2 figūros × 3 spalvos arba atvirkščiai
      len = 8;
      seq = Array.from({ length: len }, (_, i) => ({ f: forms[i % forms.length], c: inks[i % inks.length] }));
      node = x => { const d = el('div', 'pic'); d.innerHTML = shapeSVG(x.f, x.c); return d; };
      same = (a, b) => a.f === b.f && a.c === b.c; wrong = forms.flatMap(f => inks.map(c => ({ f, c })));
    }
    const gap = t % 2 ? len - 1 : 3 + Math.floor(Math.random() * (len - 4)), answer = seq[gap];
    const row = el('div', 'seq'), q = el('div', 'seq-item q', '?');
    seq.forEach((x, i) => { if (i === gap) return row.appendChild(q); const n = node(x); n.classList.add('seq-item'); row.appendChild(n); });
    api.stage.appendChild(row);
    api.prompt('pat:gap');
    const opts = [answer];
    for (const x of [...shuffle(wrong), ...(api.level === 4 ? shuffle(ALL) : [])]) { if (opts.length >= 4) break; if (!opts.some(o => same(o, x))) opts.push(x); }
    const fill = () => { q.textContent = ''; q.appendChild(node(answer)); q.classList.add('filled'); };
    await api.choose(shuffle(opts).map(x => ({ node: node(x), correct: x === answer, onPick: x === answer ? fill : null })), 'pics');
    api.step();
  }
}

export const pattern = {
  id: 'pattern', world: 'logic', tasks: 5,
  async play(api) {
    if (api.level >= 4) return patternHard(api);
    for (let t = 0; t < api.tasks; t++) {
      api.clear();
      const pat = pick(PATTERNS[api.level - 1]);
      const symbols = [...new Set(pat)];
      const items = sample(api.level === 3 ? ALL : pick(Object.values(CATEGORIES)), symbols.length);
      const map = Object.fromEntries(symbols.map((s, i) => [s, items[i]]));
      const shown = Math.max(6, pat.length * 2 + (api.level === 1 ? 2 : 1));
      const seq = Array.from({ length: shown + 1 }, (_, i) => map[pat[i % pat.length]]);
      const answer = seq[shown];
      const row = el('div', 'seq');
      seq.slice(0, shown).forEach(x => row.appendChild(pic(x, 'seq-item')));
      const q = el('div', 'seq-item q', '?');
      row.appendChild(q);
      api.stage.appendChild(row);
      api.prompt('pat:q');
      const k = api.level === 1 ? 3 : 4;
      const opts = new Set([answer]);
      for (const x of shuffle(items)) { if (opts.size >= k) break; opts.add(x); }
      for (const x of shuffle(ALL)) { if (opts.size >= k) break; opts.add(x); }
      const fill = () => { q.textContent = ''; q.appendChild(pic(answer)); q.classList.add('filled'); };
      await api.choose(shuffle([...opts]).map(x => ({ node: pic(x), correct: x === answer, onPick: x === answer ? fill : null })), 'pics');
      api.step();
    }
  },
};

const FAR = [['fruit', 'vehicles'], ['animals', 'clothes'], ['sky', 'veggies'], ['vehicles', 'animals'], ['clothes', 'fruit'], ['sea', 'vehicles']];
const NEAR = [['fruit', 'veggies'], ['animals', 'birds'], ['sea', 'animals'], ['birds', 'sea'], ['veggies', 'fruit']];

// 4 ir 5 lygis: reikia suprasti, kas daiktus jungia. [paaiškinimo frazė, tinkantys, netinkantys]
const THEMES = [
  [['fly', ['✈️', '🚁', '🦅', '🦋', '🐝', '🚀'], ['🚗', '🐟', '🐢', '🚂']],
    ['cold', ['❄️', '⛄', '🍦', '🧊', '🐧'], ['☀️', '🔥', '🌵', '🍲']],
    ['wheels', ['🚗', '🚲', '🛴', '🚌', '🛵', '🚜'], ['⛵', '🛷', '🎈', '🚣']],
    ['sweet', ['🍬', '🍭', '🍫', '🍰', '🍯', '🍩'], ['🧅', '🧂', '🥦', '🌶️']],
    ['music', ['🎸', '🎹', '🥁', '🎺', '🎻'], ['🔨', '🧹', '⚽', '🍳']],
    ['school', ['✏️', '📕', '📏', '✂️', '🎒', '🖍️'], ['🍕', '🐟', '🛁', '🚜']],
    ['farm', ['🐮', '🐷', '🐔', '🐑', '🐴'], ['🦁', '🐘', '🐒', '🐧']]],
  [['night', ['🌙', '⭐', '🦉', '🦇'], ['☀️', '🐓', '🌈']],
    ['electric', ['📱', '💻', '📺', '💡'], ['🕯️', '📕', '🧸', '🪑']],
    ['grass', ['🐮', '🐴', '🐰', '🐑', '🦒'], ['🦁', '🐺', '🐊']],
    ['tree', ['🍎', '🍐', '🍒', '🍋', '🌰'], ['🥕', '🥔', '🍉', '🍓']],
    ['bugs', ['🐝', '🐞', '🦋', '🐜'], ['🐦', '🐸', '🐭', '🐟']],
    ['eggs', ['🐔', '🐢', '🐧', '🐍', '🐊'], ['🐱', '🐶', '🐮', '🐘']],
    ['paper', ['📕', '📰', '✉️', '🗺️'], ['🥄', '🔑', '⚽', '👟']],
    ['doctor', ['🩹', '💊', '🌡️', '🩺'], ['🔨', '🎸', '🍕', '🖌️']]],
];
async function oddTheme(api) {
  for (const [id, fits, not] of sample(THEMES[api.level - 4], api.tasks)) {
    if (!api.alive) return;
    api.clear();
    const items = sample(fits, 4), stranger = pick(not);
    api.prompt('odd:q');
    await api.choose(shuffle([...items, stranger]).map(x => ({ node: pic(x), correct: x === stranger, say: ['odd:' + id] })), 'pics');
    api.step();
  }
}

export const odd = {
  id: 'odd', world: 'logic', tasks: 5,
  async play(api) {
    if (api.level >= 4) return oddTheme(api);
    for (let t = 0; t < api.tasks; t++) {
      api.clear();
      const [main, other] = shuffle(pick(api.level === 3 ? NEAR : FAR));
      const n = api.level === 1 ? 3 : 4;
      const items = sample(CATEGORIES[main], n);
      const odd = pick(CATEGORIES[other].filter(x => !CATEGORIES[main].includes(x)));
      api.prompt('odd:q');
      await api.choose(shuffle([...items, odd]).map(x => ({ node: pic(x), correct: x === odd })), 'pics');
      api.step();
    }
  },
};

export const shadow = {
  id: 'shadow', world: 'logic', tasks: 5,
  async play(api) {
    for (let t = 0; t < api.tasks; t++) {
      api.clear();
      const k = [3, 4, 4, 5, 5][api.level - 1];
      let opts;
      if (api.level >= 3) opts = sample(pick(Object.values(CATEGORIES)), k);
      else opts = Object.keys(CATEGORIES).sort(() => Math.random() - 0.5).slice(0, k).map(c => pick(CATEGORIES[c]));
      const target = pick(opts);
      const box = el('div', 'word-pic');
      // 4 lygis – šešėlis apverstas ar pasuktas, 5 – matyti tik pusė
      const sh = pic(target, 'big shadow' + (api.level === 4 ? pick([' turn90', ' turn180', ' turn270']) : api.level === 5 ? pick([' cut-l', ' cut-r', ' cut-t', ' cut-b']) : ''));
      box.appendChild(sh);
      api.stage.appendChild(box);
      api.prompt('shadow:q');
      await api.choose(shuffle(opts).map(x => ({
        node: pic(x), correct: x === target,
        onPick: x === target ? () => { sh.className = 'pic big emoji'; } : null,
      })), 'pics');
      api.step();
    }
  },
};
