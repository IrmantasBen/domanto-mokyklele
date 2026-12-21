// Raidžių pasaulis: Abėcėlė (tyrinėjimas), Rask raidę, Pirmoji raidė.
import { LETTERS, LETTER, SIMILAR, WORDS, shuffle, sample, pick } from '../data.js';
import { el, tap, animate } from '../ui.js';
import { pic } from '../art.js';
import * as audio from '../audio.js';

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
  if (similar) for (const c of shuffle([...(SIMILAR[target] || '')])) { if (set.size >= Math.ceil(k / 2) + 1) break; if (LETTER[c]) set.add(c); }
  for (const c of shuffle(pool)) { if (set.size >= k) break; set.add(c); }
  return shuffle([...set]);
}

export const abc = {
  id: 'abc', world: 'letters', tasks: 8,
  play: api => [abcExplore, abcFind, abcMissing][api.level - 1](api),
};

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
  const targets = sample(LETTERS, api.tasks);
  let cur = 0, busy = false, resolveAll;
  const ask = () => { grid.dataset.target = targets[cur].ch; busy = false; api.prompt('find:' + targets[cur].ch); };
  for (const l of LETTERS) {
    const b = el('button', 'abc-tile', l.ch);
    b.dataset.ch = l.ch;
    b.style.setProperty('--c', letterColor(l.ch));
    tap(b, async () => {
      if (busy || !api.alive) return;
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
      return { node: n, correct: c === target, say: ['l:' + target], onPick: c === target ? () => { cells[gap].textContent = target; cells[gap].classList.remove('blank'); } : null };
    }), 'letters');
    api.step();
  }
}

export const findletter = {
  id: 'findletter', world: 'letters', tasks: 6,
  async play(api) {
    const pool = api.level === 1 ? EASY_LETTERS : LETTERS.map(l => l.ch);
    const targets = sample(pool, api.tasks);
    for (let t = 0; t < api.tasks; t++) {
      api.clear();
      const target = targets[t];
      const lower = api.level === 3 && t % 2 === 1;
      const k = api.level === 1 ? 3 : 4;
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
        n.style.color = letterColor(c);
        return { node: n, correct: c === target, say: ['l:' + target] };
      }), 'letters');
      api.step();
    }
  },
};

export const first = {
  id: 'first', world: 'letters', tasks: 6,
  async play(api) {
    let words = WORDS.filter(w => !LETTERS.find(l => l.word === w.w && l.inner));
    if (api.level === 1) words = words.filter(w => w.len <= 5 && EASY_LETTERS.includes(w.w[0]));
    const list = sample(words, api.tasks);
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
        return { node: n, correct: c === target, say: ['l:' + target] };
      }), 'letters');
      const blank = box.querySelector('.blank');
      if (blank) { blank.textContent = target; blank.classList.add('filled'); }
      api.step();
    }
  },
};
