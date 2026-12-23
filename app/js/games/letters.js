// Raidžių pasaulis: Abėcėlė (tyrinėjimas), Rask raidę, Pirmoji raidė.
import { LETTERS, LETTER, SIMILAR, WORDS, shuffle, sample, pick } from '../data.js';
import { el, tap, animate } from '../ui.js';
import { pic } from '../art.js';
import * as audio from '../audio.js';
import * as learn from '../learn.js';

export const EASY_LETTERS = 'AMOTESDILKNPURBV'.split('');
const PALETTE = ['#FF5C8A', '#3D8BFF', '#FF8A3D', '#22B573', '#9B6BFF', '#14B8C4', '#F5B700', '#F2343B'];
export const letterColor = ch => PALETTE[LETTERS.findIndex(l => l.ch === ch) % PALETTE.length];

// Žodis su paryškinta raide
export function wordWithHighlight(word, ch) {
  const w = el('div', 'hl-word');
  for (const c of word) {
    const s = el('span', c === ch ? 'hl' : '', c);
    w.appendChild(s);
  }
  return w;
}

// Raidžių pasirinkimai: teisinga + panašios / atsitiktinės
function letterOptions(target, k, pool, similar) {
  const set = new Set([target]);
  // raidė, su kuria anksčiau supainiojo, irgi duodama pasirinkti
  if (similar) for (const c of learn.confusedWith('l:' + target).map(x => x.slice(2)).filter(x => pool.includes(x)).slice(0, 1)) set.add(c);
  if (similar) for (const c of shuffle([...(SIMILAR[target] || '')])) { if (set.size >= Math.ceil(k / 2) + 1) break; if (LETTER[c]) set.add(c); }
  for (const c of shuffle(pool)) { if (set.size >= k) break; set.add(c); }
  return shuffle([...set]);
}

export const abc = {
  id: 'abc', world: 'letters', tasksFor: l => (l === 5 ? 5 : 8),
  play: api => [abcExplore, abcFind, abcMissing, abcNext, abcSort][api.level - 1](api),
};

const letterNode = (c, txt = c) => { const n = el('span', 'letter', txt); n.style.color = letterColor(c); return n; };

// 4 lygis: kokia raidė eina prieš arba po
async function abcNext(api) {
  const picks = sample(LETTERS.slice(1, -1).map((_, i) => i + 1), api.tasks);
  for (let t = 0; t < api.tasks; t++) {
    api.clear();
    const i = picks[t], after = t % 2 === 0, target = LETTERS[i + (after ? 1 : -1)].ch;
    const line = el('div', 'abc-line');
    const known = el('div', 'abc-tile', LETTERS[i].ch), hole = el('div', 'abc-tile blank', '?');
    known.style.setProperty('--c', letterColor(LETTERS[i].ch)); hole.style.setProperty('--c', letterColor(target));
    line.append(...(after ? [known, hole] : [hole, known]));
    api.stage.appendChild(line);
    api.prompt(after ? 'abc:after' : 'abc:before', 'l:' + LETTERS[i].ch);
    const near = LETTERS.slice(Math.max(0, i - 4), i + 5).map(l => l.ch).filter(c => c !== target && c !== LETTERS[i].ch);
    await api.choose(shuffle([target, ...sample(near, 4)]).map(c => ({ node: letterNode(c), correct: c === target, say: ['l:' + target],
      onPick: c === target ? () => { hole.textContent = target; hole.classList.remove('blank'); } : null })), 'letters');
    api.step();
  }
}

// 5 lygis: surikiuok raides pagal abėcėlę
async function abcSort(api) {
  for (let t = 0; t < api.tasks; t++) {
    api.clear();
    const row = el('div', 'order-row letters-row');
    row.dataset.back = 0;
    const right = sample(LETTERS.map((_, i) => i), t < 2 ? 4 : 5).sort((a, b) => a - b).map(i => LETTERS[i].ch);
    let next = 0;
    await new Promise(resolve => {
      shuffle(right).forEach(c => {
        const b = el('button', 'ord'), rank = right.indexOf(c);
        b.dataset.rank = rank;
        b.appendChild(letterNode(c));
        tap(b, async () => {
          if (!api.alive || b.classList.contains('done')) return;
          if (rank !== next) { api.wrong(b); return; }
          const last = ++next === right.length;
          b.classList.add('done');
          b.appendChild(el('b', 'badge', String(next)));
          audio.sfx.count(next * 2); animate(b, 'pop', 400);
          await api.say('l:' + c);
          if (last) resolve();
        });
        row.appendChild(b);
      });
      api.stage.appendChild(row);
      api.prompt('abc:sort');
    });
    if (!api.alive) return;
    [...row.children].sort((a, b) => a.dataset.rank - b.dataset.rank).forEach(x => row.appendChild(x));   // galutinė eilė
    await api.correct(row);
    api.step();
  }
}

// 1 lygis: susipažink su raidėmis
async function abcExplore(api) {
    const wrap = el('div', 'abc-wrap');
    const grid = el('div', 'abc-grid');
    const card = el('div', 'abc-card');
    card.appendChild(el('div', 'abc-hint', '👆'));
    wrap.append(grid, card);
    api.stage.appendChild(wrap);
    api.prompt('abc:q');
    const seen = new Set();
    await new Promise(resolve => {
      for (const l of LETTERS) {
        const b = el('button', 'abc-tile', l.ch);
        b.style.setProperty('--c', letterColor(l.ch));
        tap(b, () => {
          if (!api.alive) return;
          audio.sfx.tap();
          grid.querySelectorAll('.sel').forEach(x => x.classList.remove('sel'));
          b.classList.add('sel');
          card.innerHTML = '';
          const big = el('div', 'abc-big', `${l.ch}<small>${l.lo}</small>`);
          big.style.color = letterColor(l.ch);
          card.append(big, pic(l.pic, 'abc-pic'), wordWithHighlight(l.word, l.ch));
          animate(card, 'pop', 400);
          api.say('abc:' + l.ch);
          if (!seen.has(l.ch)) {
            seen.add(l.ch); b.classList.add('seen');
            if (seen.size <= api.tasks) api.step();
            if (seen.size === api.tasks) setTimeout(resolve, 2600);
          }
        });
        grid.appendChild(b);
      }
    });
}

// 2 lygis: surask raidę visoje abėcėlėje
async function abcFind(api) {
  const wrap = el('div', 'abc-wrap solo'), grid = el('div', 'abc-grid');
  wrap.appendChild(grid);
  api.stage.appendChild(wrap);
  const targets = learn.sample(LETTERS, api.tasks, l => 'l:' + l.ch);
  let cur = 0, busy = false, first = true, resolveAll;
  const ask = () => { grid.dataset.target = targets[cur].ch; busy = false; first = true; api.prompt('find:' + targets[cur].ch); };
  for (const l of LETTERS) {
    const b = el('button', 'abc-tile', l.ch);
    b.dataset.ch = l.ch;
    b.style.setProperty('--c', letterColor(l.ch));
    tap(b, async () => {
      if (busy || !api.alive) return;
      if (first) learn.note('l:' + targets[cur].ch, l.ch === targets[cur].ch, 'l:' + l.ch);
      first = false;
      if (l.ch !== targets[cur].ch) { api.wrong(b); return; }
      busy = true;
      b.classList.add('sel');
      await api.correct(b, ['l:' + l.ch]);
      b.classList.replace('sel', 'seen');
      api.step();
      if (++cur < targets.length) ask(); else resolveAll();
    });
    grid.appendChild(b);
  }
  const all = new Promise(r => (resolveAll = r));
  ask();
  await all;
}

// 3 lygis: abėcėlės eilė – kokia raidė pasislėpė?
async function abcMissing(api) {
  let last = -1;
  for (let t = 0; t < api.tasks; t++) {
    api.clear();
    let start, gap;
    do { start = Math.floor(Math.random() * (LETTERS.length - 4)); gap = 1 + Math.floor(Math.random() * 3); } while (start + gap === last);
    last = start + gap;
    const row = LETTERS.slice(start, start + 5), target = row[gap].ch;
    const line = el('div', 'abc-line');
    const cells = row.map((l, i) => {
      const c = el('div', 'abc-tile' + (i === gap ? ' blank' : ''), i === gap ? '?' : l.ch);
      c.style.setProperty('--c', letterColor(l.ch));
      line.appendChild(c);
      return c;
    });
    api.stage.appendChild(line);
    api.prompt('abc:miss');
    const opts = letterOptions(target, 4, LETTERS.map(l => l.ch).filter(c => !row.find(l => l.ch === c)), false);
    await api.choose(opts.map(c => {
      const n = el('span', 'letter', c);
      n.style.color = letterColor(c);
      return { node: n, key: 'l:' + c, correct: c === target, say: ['l:' + target], onPick: c === target ? () => { cells[gap].textContent = target; cells[gap].classList.remove('blank'); } : null };
    }), 'letters');
    api.step();
  }
}

export const findletter = {
  id: 'findletter', world: 'letters', tasks: 6,
  async play(api) {
    if (api.level === 5) return letterInWord(api);
    const pool = api.level === 1 ? EASY_LETTERS : LETTERS.map(l => l.ch);
    const targets = learn.sample(pool, api.tasks, c => 'l:' + c);
    for (let t = 0; t < api.tasks; t++) {
      api.clear();
      const target = targets[t];
      const lower = api.level >= 3 && t % 2 === 1;
      const k = api.level === 1 ? 3 : api.level === 4 ? 6 : 4;
      const opts = letterOptions(target, k, pool, api.level >= 2);
      if (lower) {
        const head = el('div', 'letter-card', target);
        head.style.color = letterColor(target);
        api.stage.appendChild(head);
        api.prompt('findlow:q');
      } else {
        api.prompt('find:' + target);
      }
      await api.choose(opts.map(c => {
        const n = el('span', 'letter', lower ? LETTER[c].lo : c);
        n.style.color = api.level === 4 ? '#26304A' : letterColor(c);      // 4 lygyje spalva nebepadeda
        return { node: n, key: 'l:' + c, correct: c === target, say: ['l:' + target] };
      }), 'letters', 'l:' + target);
      api.step();
    }
  },
};

// 5 lygis: kuriame žodyje yra nurodyta raidė
async function letterInWord(api) {
  const targets = learn.sample(LETTERS.map(l => l.ch).filter(c => !'FHĮŲ'.includes(c) && WORDS.some(w => w.w.includes(c))), api.tasks, c => 'l:' + c);
  for (const target of targets) {
    api.clear();
    const fits = w => w.len >= 3 && w.len <= 8;
    const w = pick(WORDS.filter(x => fits(x) && x.w.includes(target)).length ? WORDS.filter(x => fits(x) && x.w.includes(target)) : WORDS.filter(x => x.w.includes(target)));
    const others = sample(WORDS.filter(x => fits(x) && !x.w.includes(target)), 3);
    const card = el('div', 'letter-card small', target);
    card.style.color = letterColor(target);
    api.stage.appendChild(card);
    api.prompt('findword:q', 'l:' + target);
    await api.choose(shuffle([w, ...others]).map(x => {
      const n = el('span', 'word', x.w);
      return { node: n, correct: x === w, say: ['l:' + target, 'w:' + w.w], onPick: x === w ? () => n.replaceChildren(...wordWithHighlight(w.w, target).childNodes) : null };
    }), 'words hl', 'l:' + target);
    api.step();
  }
}

export const first = {
  id: 'first', world: 'letters', tasks: 6,
  async play(api) {
    if (api.level === 4) return lastLetter(api);
    if (api.level === 5) return startsWith(api);
    let words = WORDS.filter(w => !LETTERS.find(l => l.word === w.w && l.inner));
    if (api.level === 1) words = words.filter(w => w.len <= 5 && EASY_LETTERS.includes(w.w[0]));
    const list = learn.sample(words, api.tasks, w => 'l:' + w.w[0]);
    const allLetters = LETTERS.map(l => l.ch);
    for (let t = 0; t < api.tasks; t++) {
      api.clear();
      const w = list[t], target = [...w.w][0];
      const box = el('div', 'word-pic');
      box.appendChild(pic(w.pic, 'big'));
      if (api.level === 1) {
        const hint = el('div', 'hl-word');
        [...w.w].forEach((c, i) => hint.appendChild(el('span', i === 0 ? 'blank' : '', i === 0 ? '?' : c)));
        box.appendChild(hint);
      }
      api.stage.appendChild(box);
      api.prompt('first:q', 'w:' + w.w);
      const opts = letterOptions(target, api.level === 1 ? 3 : 4, api.level === 1 ? EASY_LETTERS : allLetters, api.level === 3);
      await api.choose(opts.map(c => {
        const n = el('span', 'letter', c);
        n.style.color = letterColor(c);
        return { node: n, key: 'l:' + c, correct: c === target, say: ['l:' + target] };
      }), 'letters', 'l:' + target);
      const blank = box.querySelector('.blank');
      if (blank) { blank.textContent = target; blank.classList.add('filled'); }
      api.step();
    }
  },
};

// 4 lygis: kokia raide žodis baigiasi
async function lastLetter(api) {
  api.screen.classList.add('cap-top');
  const groups = {};
  for (const w of shuffle(WORDS)) (groups[[...w.w].pop()] ||= []).push(w);          // kad vis nekartotų „S“
  const list = [];
  while (list.length < api.tasks) for (const g of shuffle(Object.values(groups))) if (g.length && list.length < api.tasks) list.push(g.pop());
  for (const w of list) {
    api.clear();
    const target = [...w.w].pop();
    const box = el('div', 'word-pic'), hint = el('div', 'hl-word', '&nbsp;');
    box.append(pic(w.pic, 'big'), hint);
    api.stage.appendChild(box);
    api.prompt('last:q', 'w:' + w.w);
    await api.choose(letterOptions(target, 4, ['S', 'A', 'Ė', 'O', 'I', 'E', 'Ų', 'M'], false).map(c => ({ node: letterNode(c), key: 'l:' + c, correct: c === target, say: ['l:' + target],
      onPick: c === target ? () => { hint.innerHTML = `${[...w.w].slice(0, -1).join('')}<span class="hl">${target}</span>`; } : null })), 'letters', 'l:' + target);
    api.step();
  }
}

// 5 lygis: kuris paveikslėlis prasideda nurodyta raide (praleisti tie, kuriuos galima pavadinti ir kitaip)
const VAGUE = ['🐂', '🍓', '🧢', '🐑', '🌲', '🦶', '🛠️', '🍭', '🐔', '🦛', '🍄', '🎂', '📱'];
async function startsWith(api) {
  const pool = WORDS.filter(w => !w.family && !VAGUE.includes(w.pic));
  const letters = learn.sample([...new Set(pool.map(w => w.w[0]))], api.tasks, c => 'l:' + c);
  for (const target of letters) {
    api.clear();
    const w = pick(pool.filter(x => x.w[0] === target));
    const opts = [w];
    for (const x of shuffle(pool)) { if (opts.length === 4) break; if (!opts.some(o => o.w[0] === x.w[0])) opts.push(x); }
    const card = el('div', 'letter-card small', target);
    card.style.color = letterColor(target);
    api.stage.appendChild(card);
    api.prompt('firstpic:q', 'l:' + target);
    await api.choose(shuffle(opts).map(x => ({ node: pic(x.pic), correct: x === w, say: ['w:' + w.w],
      key: 'l:' + x.w[0], onPick: x === w ? () => card.replaceChildren(wordWithHighlight(w.w, target)) : null })), 'pics large', 'l:' + target);
    api.step();
  }
}
