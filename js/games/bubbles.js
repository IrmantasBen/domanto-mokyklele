// Raidžių burbulai, Kiek skiemenų? ir Nuo mažo iki didelio.
import { LETTERS, LETTER, SIMILAR, WORD, CLAP_WORDS, shuffle, sample } from '../data.js';
import { el, tap, animate, wait } from '../ui.js';
import { pic } from '../art.js';
import { EASY_LETTERS, letterColor } from './letters.js';
import * as audio from '../audio.js';

// Susprogdink visus burbulus su nurodyta raide
export const bubbles = {
  id: 'bubbles', world: 'letters', tasks: 4,
  async play(api) {
    const [total, need] = [[6, 3], [9, 4], [12, 5]][api.level - 1];
    const pool = api.level === 1 ? EASY_LETTERS : LETTERS.map(l => l.ch);
    const targets = sample(pool, api.tasks);
    for (let t = 0; t < api.tasks; t++) {
      api.clear();
      const target = targets[t];
      const similar = api.level >= 2 ? [...(SIMILAR[target] || '')].filter(c => LETTER[c]) : [];
      const others = [...new Set([...shuffle(similar), ...shuffle(pool)])].filter(c => c !== target);
      // 3 lygyje tinka ir didžioji, ir mažoji raidė
      const show = (c, i) => (api.level === 3 && i % 2 && c !== 'L' ? LETTER[c].lo : c);   // mažoji „l“ atrodo kaip „I“
      const items = shuffle([
        ...Array.from({ length: need }, (_, i) => ({ ok: true, txt: show(target, i) })),
        ...Array.from({ length: total - need }, (_, i) => ({ ok: false, txt: show(others[i], i) })),
      ]);
      if (api.level === 1) {
        const card = el('div', 'letter-card small', target);
        card.style.color = letterColor(target);
        api.stage.appendChild(card);
      }
      const sky = el('div', 'sky');
      const cols = total / 3, cells = shuffle(Array.from({ length: total }, (_, i) => i));
      let left = need;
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
              if (--left === 0) resolve(); else api.say('l:' + target);
            } else api.wrong(b);
          });
          sky.appendChild(b);
        });
        api.stage.appendChild(sky);
        api.prompt('bub:q', 'l:' + target);
      });
      await api.correct(null, ['l:' + target]);
      api.step();
    }
  },
};

// Paplokime žodį: kiek jame skiemenų?
export const clap = {
  id: 'clap', world: 'reading', tasks: 5,
  async play(api) {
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

export const order = {
  id: 'order', world: 'shapes', tasks: 5,
  async play(api) {
    const sizes = [[10, 18, 28], [9, 14, 20, 28], [8, 12, 16.5, 22, 28]][api.level - 1];
    const pics = sample(ORDER_PICS, api.tasks);
    for (let t = 0; t < api.tasks; t++) {
      api.clear();
      const back = api.level === 3 && t % 2 === 1;
      const row = el('div', 'order-row');
      row.dataset.back = back ? 1 : 0;
      const seq = sizes.map((_, i) => (back ? sizes.length - 1 - i : i));
      let next = 0;
      await new Promise(resolve => {
        shuffle(sizes.map((s, rank) => ({ s, rank }))).forEach(({ s, rank }) => {
          const b = el('button', 'ord');
          b.dataset.rank = rank;
          b.style.setProperty('--ps', s + 'vmin');
          b.appendChild(pic(pics[t]));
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
        api.prompt(back ? 'ord:back' : 'ord:q');
      });
      await wait(350);
      await api.correct(row);
      api.step();
    }
  },
};
