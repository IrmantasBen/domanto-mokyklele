// Raidžių burbulai, Kiek skiemenų? ir Nuo mažo iki didelio.
import { LETTERS, LETTER, SIMILAR, WORD, CLAP_WORDS, shuffle, sample, pick, range } from '../data.js';
import { el, tap, animate, wait } from '../ui.js';
import { pic } from '../art.js';
import { EASY_LETTERS, letterColor } from './letters.js';
import { askAloud } from './quiz.js';
import * as audio from '../audio.js';
import * as learn from '../learn.js';

// Susprogdink visus burbulus su nurodyta raide
export const bubbles = {
  id: 'bubbles', world: 'letters', tasks: 4,
  async play(api) {
    if (api.level >= 4) api.screen.classList.add('cap-top');
    const [total, need] = [[6, 3], [9, 4], [12, 5], [15, 5], [15, 6]][api.level - 1];
    const pool = api.level === 1 ? EASY_LETTERS : LETTERS.map(l => l.ch);
    const targets = learn.sample(pool, api.tasks * 2, c => 'l:' + c);
    for (let t = 0; t < api.tasks; t++) {
      api.clear();
      const target = targets[t], second = api.level === 5 ? targets[api.tasks + t] : target;       // 5 lygyje – dvi raidės iškart
      const similar = api.level >= 2 ? [...new Set((SIMILAR[target] || '') + (SIMILAR[second] || ''))].filter(c => LETTER[c]) : [];
      const others = [...new Set([...shuffle(similar), ...shuffle(pool)])].filter(c => c !== target && c !== second);
      // nuo 3 lygio tinka ir didžioji, ir mažoji raidė
      const show = (c, i) => (api.level >= 3 && i % 2 && c !== 'L' ? LETTER[c].lo : c);   // mažoji „l“ atrodo kaip „I“
      const items = shuffle([
        ...Array.from({ length: need }, (_, i) => ({ ok: true, ch: i < need / 2 ? target : second, txt: show(i < need / 2 ? target : second, i) })),
        ...Array.from({ length: total - need }, (_, i) => ({ ok: false, ch: others[i], txt: show(others[i], i) })),
      ]);
      if (api.level === 1) {
        const card = el('div', 'letter-card small', target);
        card.style.color = letterColor(target);
        api.stage.appendChild(card);
      }
      const sky = el('div', 'sky' + (total > 12 ? ' tight' : ''));
      const cols = total / 3, cells = shuffle(Array.from({ length: total }, (_, i) => i));
      let left = need, clean = true;
      await new Promise(resolve => {
        items.forEach((it, i) => {
          const b = el('button', 'lbub', `<span>${it.txt}</span>`);
          b.dataset.ok = it.ok ? 1 : 0;
          b.style.left = (10 + (cells[i] % cols) * (84 / cols) + Math.random() * 6) + '%';
          b.style.top = (1 + Math.floor(cells[i] / cols) * 33 + Math.random() * 4) + '%';
          b.style.setProperty('--h', Math.floor(Math.random() * 360));
          b.style.animationDelay = (-Math.random() * 3) + 's';
          tap(b, () => {
            if (!api.alive || !left || b.classList.contains('gone')) return;
            if (it.ok) {
              audio.sfx.pop(); b.classList.add('gone');
              if (--left === 0) resolve(); else api.say('l:' + it.ch);
            } else {
              if (clean) learn.note('l:' + ((SIMILAR[second] || '').includes(it.ch) ? second : target), false, 'l:' + it.ch);
              clean = false;
              api.wrong(b);
            }
          });
          sky.appendChild(b);
        });
        api.stage.appendChild(sky);
        if (second !== target) api.prompt('bub:two', 'l:' + target, 'l:' + second); else api.prompt('bub:q', 'l:' + target);
      });
      if (clean) new Set([target, second]).forEach(c => learn.note('l:' + c, true));
      await api.correct(null, second !== target ? [] : ['l:' + target]);
      api.step();
    }
  },
};

// 4 lygis – kuris žodis ilgiausias, 5 lygis – surask žodį su nurodytu skiemenų skaičiumi (žodžiai perskaitomi balsu)
async function clapFind(api) {
  api.screen.classList.add('quiz-mode');
  const by = n => CLAP_WORDS.filter(w => w.n === n), counts = shuffle([2, 3, 4, 4, 3]);
  let last = null;
  for (let t = 0; t < api.tasks; t++) {
    api.clear();
    let w, others;
    if (api.level === 4) {
      const n = t === 0 ? 3 : between35(t);
      w = pick(by(n).filter(x => x !== last));
      others = sample(range(1, n - 1).flatMap(by), 2);
    } else {
      w = pick(by(counts[t]).filter(x => x !== last));
      others = sample(range(1, 4).filter(n => n !== w.n).flatMap(by), 3);
    }
    last = w;
    if (new Set([w, ...others].map(x => WORD[x.w].pic)).size <= others.length) { t--; continue; }      // du žodžiai su tuo pačiu portretu
    const card = el('div', 'quiz-q'), text = el('span', '', api.level === 4 ? 'Kuris žodis turi daugiausia skiemenų?' : `Kuriame žodyje ${w.n} skiemenys? ${'👏'.repeat(w.n)}`);
    card.appendChild(text);
    api.stage.appendChild(card);
    await askAloud(api, {
      card, q: [api.level === 4 ? 'clap:long' : 'clap:has' + w.n], after: ['w:' + w.w, 'clap:' + w.n],
      opts: shuffle([w, ...others]).map(x => ({ p: WORD[x.w].pic, t: x.w, id: 'w:' + x.w, ok: x === w })),
      onRight() { const d = el('div', 'syl-word'); w.parts.forEach(p => d.appendChild(el('span', '', p))); text.replaceChildren(d); card.classList.add('felt'); },
    });
    if (!api.alive) return;
    api.step();
  }
}
const between35 = t => (t === 4 ? 5 : 3 + Math.floor(Math.random() * 2));

// Paplokime žodį: kiek jame skiemenų?
export const clap = {
  id: 'clap', world: 'reading', tasks: 5,
  async play(api) {
    if (api.level >= 4) return clapFind(api);
    const [lo, hi] = [[1, 3], [1, 4], [2, 5]][api.level - 1];
    // kad atsakymai būtų įvairūs – imam iš skirtingų ilgių grupių
    const opts = [], groups = [];
    for (let n = lo; n <= hi; n++) { opts.push(n); groups.push(shuffle(CLAP_WORDS.filter(w => w.n === n))); }
    const targets = [];
    while (targets.length < api.tasks) for (const g of shuffle(groups)) if (g.length && targets.length < api.tasks) targets.push(g.pop());
    for (let t = 0; t < api.tasks; t++) {
      api.clear();
      const w = targets[t];
      const box = el('div', 'word-pic');
      box.appendChild(pic(WORD[w.w].pic, 'big'));
      const split = () => { const d = el('div', 'syl-word'); w.parts.forEach(p => d.appendChild(el('span', '', p))); return d; };
      const text = api.level === 1 ? split() : el('div', 'hl-word', api.level === 2 ? w.w : '&nbsp;');
      box.appendChild(text);
      api.stage.appendChild(box);
      api.prompt('clap:q', 'w:' + w.w);
      await api.choose(opts.map(n => ({
        node: el('div', 'claps', `<b>${n}</b><span>${'👏'.repeat(n)}</span>`), correct: n === w.n, say: ['clap:' + n],
        onPick: n === w.n && api.level > 1 ? () => text.replaceWith(split()) : null,
      })), 'clapping');
      api.step();
    }
  },
};

const ORDER_PICS = ['🐘', '🐻', '🍎', '🚗', '⭐', '🌳', '🎈', '🐟', '🧸', '⚽', '🏠', '🐢', '🚀', 'acorn', '@mikas', '@benas', '@azuolas'];

// 5 lygis: visi paveikslėliai vienodo dydžio – reikia žinoti, kas iš tikrųjų didesnis
const REAL_SIZES = [['🐜', '🐭', '🐱', '🐴', '🐘'], ['🐞', '🐥', '🐶', '🐮', '🐳'], ['🍒', '🍎', '🍉', '🚲', '🚌'], ['🔑', '📕', '🚪', '🏠', '🏔️'],
  ['🥜', '🥚', '⚽', '🚗', '🏰'], ['🐝', '🐸', '🐰', '🐻', '🦕'], ['✏️', '👟', '🎒', '🛏️', '✈️']];

export const order = {
  id: 'order', world: 'shapes', tasks: 5,
  async play(api) {
    const real = api.level === 5 ? sample(REAL_SIZES, api.tasks) : null;
    const sizes = [[10, 18, 28], [9, 14, 20, 28], [8, 12, 16.5, 22, 28], [7, 10, 13.5, 17.5, 22, 27], [17, 17, 17, 17, 17]][api.level - 1];
    const pics = sample(ORDER_PICS, api.tasks);
    for (let t = 0; t < api.tasks; t++) {
      api.clear();
      const back = api.level >= 3 && t % 2 === 1;
      const row = el('div', 'order-row');
      row.dataset.back = back ? 1 : 0;
      const seq = sizes.map((_, i) => (back ? sizes.length - 1 - i : i));
      let next = 0;
      await new Promise(resolve => {
        shuffle(sizes.map((s, rank) => ({ s, rank }))).forEach(({ s, rank }) => {
          const b = el('button', 'ord');
          b.dataset.rank = rank;
          b.style.setProperty('--ps', s + 'vmin');
          b.appendChild(pic(real ? real[t][rank] : pics[t]));
          tap(b, () => {
            if (!api.alive || b.classList.contains('done') || next >= seq.length) return;
            if (rank !== seq[next]) { api.wrong(b); return; }
            next++;
            b.classList.add('done');
            b.appendChild(el('b', 'badge', String(next)));
            audio.sfx.count(next * 2);
            animate(b, 'pop', 400);
            if (next === seq.length) resolve();
          });
          row.appendChild(b);
        });
        api.stage.appendChild(row);
        api.prompt((real ? (back ? 'ord:realback' : 'ord:real') : back ? 'ord:back' : 'ord:q'));
      });
      await wait(350);
      await api.correct(row);
      api.step();
    }
  },
};
