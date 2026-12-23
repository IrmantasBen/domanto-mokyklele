// Skaičių pasaulis: Suskaičiuok, Kas turi daugiau, Balionai iš eilės, Sudėk ir atimk.
import { COUNT_STORIES, FAMILY, FAMILY_IDS, shuffle, sample, pick, rnd, range } from '../data.js';
import { el, tap, animate, wait } from '../ui.js';
import { avatar, pic, balloonSVG } from '../art.js';
import * as audio from '../audio.js';
import * as learn from '../learn.js';

export const between = (a, b) => a + rnd(b - a + 1);

// Skaičių pasirinkimai šalia teisingo atsakymo (step – kas kiek)
export function numberChoices(n, k, lo = 0, hi = 20, step = 1) {
  const set = new Set([n]);
  const near = shuffle([-1, 1, -2, 2, 3, -3]).map(d => n + d * step).filter(x => x >= lo && x <= hi);
  for (const x of near) { if (set.size >= k) break; set.add(x); }
  return shuffle([...set]).map(x => ({ node: el('span', 'num', String(x)), key: 'n:' + x, correct: x === n, say: ['n:' + x] }));
}

export function objectGroup(obj, n, cls = '') {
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
    const [lo, hi] = [[1, 5], [3, 10], [6, 15], [12, 20], [7, 13]][api.level - 1];
    const stories = shuffle(COUNT_STORIES), numbers = learn.sample(range(lo, hi), api.tasks, x => 'n:' + x);
    for (let t = 0; t < api.tasks; t++) {
      api.clear();
      const s = stories[t % stories.length];
      const n = numbers[t];
      const head = el('div', 'count-head');
      if (s.who) head.appendChild(avatar(s.who, 'mini'));
      // 5 lygyje tarp skaičiuojamų daiktų įsimaišo kitokie
      const alien = api.level === 5 ? pick(stories.filter(x => x !== s)).obj : null;
      const all = shuffle([...Array(n).fill(s.obj), ...(alien ? Array(between(5, 8)).fill(alien) : [])]);
      const field = el('div', 'count-field' + (all.length > 15 ? ' s xs' : n > 10 || alien ? ' s' : n > 5 ? ' m' : ''));
      let counted = 0;
      for (const obj of all) {
        const item = el('button', 'count-item');
        item.appendChild(pic(obj));
        item.style.setProperty('--r', (rnd(20) - 10) + 'deg');
        tap(item, () => {
          if (item.classList.contains('counted') || !api.alive) return;
          if (obj === alien) { audio.sfx.bad(); animate(item, 'shake', 400); return; }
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
      await api.choose(numberChoices(n, api.level === 1 ? 3 : 4, 1, 23), 'numbers', 'n:' + n);
      api.step();
    }
  },
};

// 4 lygis – trys žmonės ir klausimas „daugiausia / mažiausiai“; 5 lygis – vietoj daiktų parašytos sumos
async function moreOfThree(api, obj, askLeast) {
  const people = sample(FAMILY_IDS, 3), sums = api.level === 5;
  let v;
  do v = people.map(() => (sums ? [between(1, 7), between(1, 6)] : [between(3, 12), 0])); while (new Set(v.map(([a, b]) => a + b)).size < 3);
  const totals = v.map(([a, b]) => a + b), best = askLeast ? Math.min(...totals) : Math.max(...totals);
  api.prompt(askLeast ? 'least:q' : 'most:q');
  await api.choose(people.map((who, i) => {
    const d = el('div', 'panel'), [a, b] = v[i];
    const sum = sums && el('div', 'sum-text', `${a}<small>+</small>${b}`);
    d.append(avatar(who, 'mid'), sum || objectGroup(obj, a));
    return { node: d, correct: totals[i] === best, say: [FAMILY[who].say, 'n:' + best], onPick: sums && totals[i] === best ? () => { sum.innerHTML += `<small>=</small>${best}`; } : null };
  }), 'two-panels three');
}

export const more = {
  id: 'more', world: 'numbers', tasks: 5,
  async play(api) {
    const objs = ['🍎', '🍓', '⚽', '🎈', '🍪', '⭐', '🐟', '🚗', 'acorn'];
    for (let t = 0; t < api.tasks; t++) {
      api.clear();
      if (api.level >= 4) { await moreOfThree(api, pick(objs), t % 2 === 1); api.step(); continue; }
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
      const up = (list, q) => ({ order: [...list].sort((a, b) => a - b), q }), down = list => ({ order: [...list].sort((a, b) => b - a), q: 'bal:back' });
      const { order, q } = [
        () => up(range(1, 5), 'bal:q'),
        () => up(range(1, 8), 'bal:q'),
        () => (t % 2 ? down(range(1, 10)) : up(range(1, 10), 'bal:q')),
        () => (t === 0 ? up(range(1, 8).map(x => x * 2), 'bal:two') : t === 1 ? up(range(0, 7).map(x => x * 2 + 1), 'bal:two') : up(sample(range(1, 20), 9), 'bal:asc')),
        () => (t === 0 ? up(range(1, 10).map(x => x * 10), 'bal:tens') : t === 1 ? down(sample(range(1, 30), 9)) : up(sample(range(10, 50), 10), 'bal:asc')),
      ][api.level - 1]();
      const n = order.length;
      const sky = el('div', 'sky');
      // išdėstymas: tinklelis su atsitiktiniu poslinkiu
      const cols = n <= 6 ? 3 : n <= 8 ? 4 : 5, rows = Math.ceil(n / cols);
      const cells = shuffle(Array.from({ length: cols * rows }, (_, i) => i)).slice(0, n);
      let next = 0;
      await new Promise(resolve => {
        shuffle(order).forEach((num, i) => {
          const b = el('button', 'balloon');
          b.innerHTML = balloonSVG(colors[i % colors.length], String(num));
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
        api.prompt(q);
      });
      await wait(300);
      await api.correct(null);
      api.step();
    }
  },
};

// 5 lygis: kiek reikia pridėti arba trijų skaičių suma
async function addHard(api, t) {
  const eq = el('div', 'equation'), num = (x, cls = '') => el('div', 'eq-num ' + cls, String(x));
  let answer, hole;
  if (t % 2 === 0) {
    const c = between(7, 14), a = between(2, Math.min(9, c - 2));
    answer = c - a;
    const side = (n, who) => { const g = el('div', 'eq-group'); g.append(...[who && avatar(who, 'mini'), num(n), objectGroup('🍎', n, 'tight')].filter(Boolean)); return g; };
    hole = num('?', 'q');
    eq.append(side(a, pick(FAMILY_IDS)), el('div', 'op', '+'), hole, el('div', 'op', '='), side(c));
    api.stage.appendChild(eq);
    api.prompt('add:miss');
  } else {
    const p = [between(1, 6), between(1, 5), between(1, 5)];
    answer = p[0] + p[1] + p[2];
    p.forEach((x, i) => { if (i) eq.appendChild(el('div', 'op', '+')); const g = el('div', 'eq-group'); g.append(num(x), objectGroup(['🍎', '🍐', '🍓'][i], x, 'tight')); eq.appendChild(g); });
    hole = num('?', 'q');
    eq.append(el('div', 'op', '='), hole);
    api.stage.appendChild(eq);
    api.prompt('add:three');
  }
  const choices = numberChoices(answer, 4, 1, 20);
  for (const c of choices) if (c.correct) c.onPick = () => { hole.textContent = answer; hole.classList.replace('q', 'ok'); };
  await api.choose(choices, 'numbers');
}

export const add = {
  id: 'add', world: 'numbers', tasks: 5,
  async play(api) {
    if (api.level >= 4) api.screen.classList.add('cap-top');
    for (let t = 0; t < api.tasks; t++) {
      api.clear();
      if (api.level === 5) { await addHard(api, t); api.step(); continue; }
      const sub = api.level >= 3 && t % 2 === 1, big = api.level === 4;
      let answer;
      const eq = el('div', 'equation');
      if (!sub) {
        const max = big ? 20 : api.level === 1 ? 5 : 10;
        const a = big ? between(6, 12) : between(1, max - 1), b = big ? between(5, Math.min(9, max - a)) : between(1, max - a);
        answer = a + b;
        const [p1, p2, ask] = pick([['mama', 'tetis', 'add:q'], ['senelis', 'mociute', 'add:q2'], ['mikas', 'benas', 'add:q3'], ['domantas', 'vytis', 'add:q4']]);
        const g1 = el('div', 'eq-group'); g1.append(avatar(p1, 'mini'), objectGroup('🍎', a, 'tight'));
        const g2 = el('div', 'eq-group'); g2.append(avatar(p2, 'mini'), objectGroup('🍎', b, 'tight'));
        eq.append(g1, el('div', 'op', '+'), g2, el('div', 'op', '='), el('div', 'op q', '?'));
        api.stage.appendChild(eq);
        api.prompt(ask);
      } else {
        const n = big ? between(11, 15) : between(4, 9), k = big ? between(3, 8) : between(1, n - 2);
        answer = n - k;
        const g = el('div', 'eq-group wide');
        const objs = objectGroup('🍬', n, 'tight');
        const [eater, ask] = pick([['domantas', 'sub:q'], ['benas', 'sub:q2'], ['mikas', 'sub:q3'], ['vytis', 'sub:q4']]);
        g.append(avatar(eater, 'mini'), objs);
        eq.append(g, el('div', 'op', '='), el('div', 'op q', '?'));
        api.stage.appendChild(eq);
        const items = [...objs.children];
        api.prompt(ask);
        await wait(900);
        for (let i = 0; i < k; i++) { items[n - 1 - i].classList.add('eaten'); audio.sfx.flip(); await wait(250); }
      }
      await api.choose(numberChoices(answer, api.level === 1 ? 3 : 4, 0, 23), 'numbers');
      api.step();
    }
  },
};
