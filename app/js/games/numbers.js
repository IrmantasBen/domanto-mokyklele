// Skaičių pasaulis: Suskaičiuok, Kas turi daugiau, Balionai iš eilės, Sudėk ir atimk.
import { COUNT_STORIES, FAMILY, FAMILY_IDS, shuffle, sample, pick, rnd } from '../data.js';
import { el, tap, animate, wait } from '../ui.js';
import { avatar, pic, balloonSVG } from '../art.js';
import * as audio from '../audio.js';

export const between = (a, b) => a + rnd(b - a + 1);

// Skaičių pasirinkimai šalia teisingo atsakymo
export function numberChoices(n, k, lo = 0, hi = 20) {
  const set = new Set([n]);
  const near = shuffle([n - 1, n + 1, n - 2, n + 2, n + 3, n - 3]).filter(x => x >= lo && x <= hi);
  for (const x of near) { if (set.size >= k) break; set.add(x); }
  return shuffle([...set]).map(x => ({ node: el('span', 'num', String(x)), correct: x === n, say: ['n:' + x] }));
}

function objectGroup(obj, n, cls = '') {
  const g = el('div', 'objs ' + cls + (n > 10 ? ' s' : n > 5 ? ' m' : ''));
  for (let i = 0; i < n; i++) {
    const p = pic(obj, 'obj');
    p.style.setProperty('--r', (rnd(24) - 12) + 'deg');
    g.appendChild(p);
  }
  return g;
}

export const count = {
  id: 'count', world: 'numbers', tasks: 5,
  async play(api) {
    const [lo, hi] = [[1, 5], [3, 10], [6, 15]][api.level - 1];
    const stories = shuffle(COUNT_STORIES);
    let last = 0;
    for (let t = 0; t < api.tasks; t++) {
      api.clear();
      const s = stories[t % stories.length];
      let n; do { n = between(lo, hi); } while (n === last); last = n;
      const head = el('div', 'count-head');
      if (s.who) head.appendChild(avatar(s.who, 'mini'));
      const field = el('div', 'count-field' + (n > 10 ? ' s' : n > 5 ? ' m' : ''));
      let counted = 0;
      for (let i = 0; i < n; i++) {
        const item = el('button', 'count-item');
        item.appendChild(pic(s.obj));
        item.style.setProperty('--r', (rnd(20) - 10) + 'deg');
        tap(item, () => {
          if (item.classList.contains('counted') || !api.alive) return;
          counted++;
          item.classList.add('counted');
          item.appendChild(el('b', 'badge', String(counted)));
          audio.sfx.count(counted);
          if (counted === n && api.level === 1) api.say('n:' + counted, 'count:pick');
          else api.say('n:' + counted);
        });
        field.appendChild(item);
      }
      api.stage.append(head, field);
      api.prompt('cnt:' + s.id);
      await api.choose(numberChoices(n, api.level === 1 ? 3 : 4, 1, 20), 'numbers');
      api.step();
    }
  },
};

export const more = {
  id: 'more', world: 'numbers', tasks: 5,
  async play(api) {
    const objs = ['🍎', '🍓', '⚽', '🎈', '🍪', '⭐', '🐟', '🚗', 'acorn'];
    for (let t = 0; t < api.tasks; t++) {
      api.clear();
      const [p1, p2] = sample(FAMILY_IDS, 2);
      const [maxN, diff] = [[6, 3], [10, 2], [12, 1]][api.level - 1];
      let a, b;
      do { a = between(1, maxN); b = between(1, maxN); } while (Math.abs(a - b) < diff);
      const askLess = api.level >= 2 && Math.random() < 0.4;
      const obj = pick(objs);
      const winner = askLess ? (a < b ? p1 : p2) : (a > b ? p1 : p2);
      const panel = (who, n) => {
        const d = el('div', 'panel');
        d.append(avatar(who, 'mid'), objectGroup(obj, n));
        return { node: d, correct: who === winner, say: [FAMILY[who].say] };
      };
      const q = askLess ? 'less:q' : 'more:q';
      api.prompt(q);
      await api.choose([panel(p1, a), panel(p2, b)], 'two-panels');
      api.step();
    }
  },
};

export const balloons = {
  id: 'balloons', world: 'numbers', tasks: 3,
  async play(api) {
    const colors = ['#FF5C8A', '#3D8BFF', '#FFC531', '#22B573', '#FF8A3D', '#9B6BFF', '#14B8C4', '#F2343B'];
    for (let t = 0; t < api.tasks; t++) {
      api.clear();
      const n = [5, 8, 10][api.level - 1];
      const back = api.level === 3 && t % 2 === 1;
      const order = back ? Array.from({ length: n }, (_, i) => n - i) : Array.from({ length: n }, (_, i) => i + 1);
      const sky = el('div', 'sky');
      // išdėstymas: tinklelis su atsitiktiniu poslinkiu
      const cols = n <= 6 ? 3 : n <= 8 ? 4 : 5, rows = Math.ceil(n / cols);
      const cells = shuffle(Array.from({ length: cols * rows }, (_, i) => i)).slice(0, n);
      let next = 0;
      await new Promise(resolve => {
        shuffle(order).forEach((num, i) => {
          const b = el('button', 'balloon');
          b.innerHTML = balloonSVG(colors[(num - 1) % colors.length], String(num));
          const c = cells[i], cx = c % cols, cy = Math.floor(c / cols);
          b.style.left = (4 + cx * (92 / cols) + rnd(6)) + '%';
          b.style.top = (4 + cy * (88 / rows) + rnd(8)) + '%';
          b.style.animationDelay = (-Math.random() * 3) + 's';
          tap(b, () => {
            if (!api.alive || b.classList.contains('gone')) return;
            if (num === order[next]) {
              next++;
              audio.sfx.pop();
              b.classList.add('gone');
              api.say('n:' + num);
              if (next === n) resolve();
            } else {
              api.mistake();
              audio.sfx.bad();
              animate(b, 'shake', 500);
              api.say('n:' + order[next]);
            }
          });
          sky.appendChild(b);
        });
        api.stage.appendChild(sky);
        api.prompt(back ? 'bal:back' : 'bal:q');
      });
      await wait(300);
      await api.correct(null);
      api.step();
    }
  },
};

export const add = {
  id: 'add', world: 'numbers', tasks: 5,
  async play(api) {
    for (let t = 0; t < api.tasks; t++) {
      api.clear();
      const sub = api.level === 3 && t % 2 === 1;
      let answer;
      const eq = el('div', 'equation');
      if (!sub) {
        const max = api.level === 1 ? 5 : 10;
        const a = between(1, max - 1), b = between(1, max - a);
        answer = a + b;
        const [p1, p2, ask] = pick([['mama', 'tetis', 'add:q'], ['senelis', 'mociute', 'add:q2'], ['mikas', 'benas', 'add:q3']]);
        const g1 = el('div', 'eq-group'); g1.append(avatar(p1, 'mini'), objectGroup('🍎', a, 'tight'));
        const g2 = el('div', 'eq-group'); g2.append(avatar(p2, 'mini'), objectGroup('🍎', b, 'tight'));
        eq.append(g1, el('div', 'op', '+'), g2, el('div', 'op', '='), el('div', 'op q', '?'));
        api.stage.appendChild(eq);
        api.prompt(ask);
      } else {
        const n = between(4, 9), k = between(1, n - 2);
        answer = n - k;
        const g = el('div', 'eq-group wide');
        const objs = objectGroup('🍬', n, 'tight');
        const [eater, ask] = pick([['domantas', 'sub:q'], ['benas', 'sub:q2'], ['mikas', 'sub:q3']]);
        g.append(avatar(eater, 'mini'), objs);
        eq.append(g, el('div', 'op', '='), el('div', 'op q', '?'));
        api.stage.appendChild(eq);
        const items = [...objs.children];
        api.prompt(ask);
        await wait(900);
        for (let i = 0; i < k; i++) { items[n - 1 - i].classList.add('eaten'); audio.sfx.flip(); await wait(250); }
      }
      await api.choose(numberChoices(answer, api.level === 1 ? 3 : 4, 0, 20), 'numbers');
      api.step();
    }
  },
};
