// Galvosūkiai: Kas bus toliau? Kas netinka? Šešėliai.
import { CATEGORIES, shuffle, sample, pick } from '../data.js';
import { el } from '../ui.js';
import { pic } from '../art.js';

const ALL = Object.values(CATEGORIES).flat();
const PATTERNS = [['AB'], ['AAB', 'ABB', 'ABC'], ['ABCD', 'AABB', 'ABC', 'ABBC']];

export const pattern = {
  id: 'pattern', world: 'logic', tasks: 5,
  async play(api) {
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

export const odd = {
  id: 'odd', world: 'logic', tasks: 5,
  async play(api) {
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
      const k = api.level === 1 ? 3 : 4;
      let opts;
      if (api.level === 3) opts = sample(pick(Object.values(CATEGORIES)), k);
      else opts = Object.keys(CATEGORIES).sort(() => Math.random() - 0.5).slice(0, k).map(c => pick(CATEGORIES[c]));
      const target = pick(opts);
      const box = el('div', 'word-pic');
      box.appendChild(pic(target, 'big shadow'));
      api.stage.appendChild(box);
      api.prompt('shadow:q');
      await api.choose(shuffle(opts).map(x => ({
        node: pic(x), correct: x === target,
        onPick: x === target ? () => box.querySelector('.shadow')?.classList.remove('shadow') : null,
      })), 'pics');
      api.step();
    }
  },
};
