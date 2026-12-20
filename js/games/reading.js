// Skaitymo pasaulis: Kas čia? (šeima), Skiemenys, Žodis ir paveikslėlis, Sudėliok žodį.
import { FAMILY, FAMILY_IDS, WORDS, SYLLABLES, LETTERS, shuffle, sample, pick } from '../data.js';
import { el, tap, animate, wait } from '../ui.js';
import { avatar, pic } from '../art.js';
import * as audio from '../audio.js';

export const who = {
  id: 'who', world: 'reading', tasks: 5,
  async play(api) {
    const order = [...shuffle(FAMILY_IDS), pick(FAMILY_IDS)];
    const label = id => (api.level === 3 ? FAMILY[id].full : FAMILY[id].name);
    for (let t = 0; t < api.tasks; t++) {
      api.clear();
      const id = order[t];
      const box = el('div', 'word-pic');
      box.appendChild(avatar(id, 'big'));
      api.stage.appendChild(box);
      api.prompt('who:q');
      const k = api.level === 1 ? 3 : 4;
      const opts = [id, ...sample(FAMILY_IDS.filter(x => x !== id), k - 1)];
      await api.choose(shuffle(opts).map(x => ({
        node: el('span', 'word', label(x)), correct: x === id, say: [FAMILY[id].say],
      })), 'words');
      api.step();
    }
  },
};

export const syl = {
  id: 'syl', world: 'reading', tasks: 6,
  async play(api) {
    const targets = sample(SYLLABLES, api.tasks);
    for (let t = 0; t < api.tasks; t++) {
      api.clear();
      const s = targets[t];
      const k = api.level === 1 ? 3 : 4;
      let others = SYLLABLES.filter(x => x !== s);
      if (api.level === 3) {
        const close = others.filter(x => x[0] === s[0] || x[1] === s[1]);
        others = [...sample(close, 2), ...sample(others.filter(x => !close.includes(x)), 2)];
      } else if (api.level === 1) {
        others = others.filter(x => x[0] !== s[0] && x[1] !== s[1]);
      }
      const opts = shuffle([s, ...sample(others, k - 1)]);
      api.stage.appendChild(el('div', 'ear', '👂'));
      api.prompt('syl:q', 'syl:' + s);
      await api.choose(opts.map(x => ({ node: el('span', 'word syl', x), correct: x === s, say: ['syl:' + s] })), 'words');
      api.step();
    }
  },
};

export const word = {
  id: 'word', world: 'reading', tasks: 5,
  async play(api) {
    const maxLen = [4, 6, 12][api.level - 1];
    const pool = WORDS.filter(w => w.len <= maxLen && !w.family);
    const targets = sample(pool, api.tasks);
    for (let t = 0; t < api.tasks; t++) {
      api.clear();
      const w = targets[t];
      const k = api.level === 1 ? 3 : 4;
      let others = WORDS.filter(x => x.w !== w.w && x.pic !== w.pic && !x.family);
      if (api.level === 1) others = others.filter(x => x.w[0] !== w.w[0] && x.len <= 5);
      if (api.level === 3) {
        const same = others.filter(x => x.w[0] === w.w[0]);
        others = [...sample(same, 2), ...sample(others, 3)];
      }
      const opts = [w];
      for (const o of shuffle(others)) { if (opts.length >= k) break; if (!opts.find(x => x.w === o.w)) opts.push(o); }
      const box = el('div', 'word-pic');
      box.appendChild(pic(w.pic, 'big'));
      api.stage.appendChild(box);
      api.prompt('word:q');
      await api.choose(shuffle(opts).map(o => ({ node: el('span', 'word', o.w), correct: o.w === w.w, say: ['w:' + w.w] })), 'words');
      api.step();
    }
  },
};

export const build = {
  id: 'build', world: 'reading', tasks: 4,
  async play(api) {
    const [minL, maxL] = [[3, 4], [4, 6], [5, 8]][api.level - 1];
    const pool = WORDS.filter(w => w.len >= minL && w.len <= maxL);
    const targets = sample(pool, api.tasks);
    const allLetters = LETTERS.map(l => l.ch);
    for (let t = 0; t < api.tasks; t++) {
      api.clear();
      const w = targets[t], letters = [...w.w];
      const box = el('div', 'build');
      const top = el('div', 'build-top');
      top.appendChild(pic(w.pic, 'mid'));
      const slots = el('div', 'slots');
      const slotEls = letters.map(c => {
        const s = el('div', 'slot');
        if (api.level === 1) s.appendChild(el('span', 'ghost', c));
        slots.appendChild(s);
        return s;
      });
      top.appendChild(slots);
      let tiles = [...letters];
      if (api.level === 3) tiles.push(...sample(allLetters.filter(c => !letters.includes(c)), 2));
      const tray = el('div', 'tiles');
      box.append(top, tray);
      api.stage.appendChild(box);
      api.prompt('build:q', 'w:' + w.w);
      let next = 0;
      await new Promise(resolve => {
        for (const c of shuffle(tiles)) {
          const b = el('button', 'tile', c);
          tap(b, () => {
            if (!api.alive || b.classList.contains('used') || next >= letters.length) return;
            if (c === letters[next]) {
              b.classList.add('used');
              const s = slotEls[next];
              s.innerHTML = '';
              s.appendChild(el('span', 'placed', c));
              s.classList.add('filled');
              animate(s, 'pop', 400);
              audio.sfx.snap();
              next++;
              if (next === letters.length) resolve();
              else api.say('l:' + c);
            } else {
              api.mistake();
              audio.sfx.bad();
              animate(b, 'shake', 500);
              animate(slotEls[next], 'glow', 800);
            }
          });
          tray.appendChild(b);
        }
      });
      await api.correct(slots, ['w:' + w.w]);
      api.step();
    }
  },
};
