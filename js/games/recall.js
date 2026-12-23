// Atminties pasaulis: Kas dingo? ir Pakartok melodiją.
import { FAMILY, FAMILY_IDS, shuffle, sample, pick, rnd } from '../data.js';
import { el, tap, wait, animate } from '../ui.js';
import { pic } from '../art.js';
import { ANIMALS, wordFor } from './memory.js';
import * as audio from '../audio.js';

const THINGS = ['🍎', '🍌', '🚗', '✈️', '⚽', '🎈', '🧸', '🧢', '👟', '🌸', '🍦', '📕', '🎂', '🚂', '🥕', '⭐', '🍄', '🥛', ...ANIMALS];

export const gone = {
  id: 'gone', world: 'memory', tasks: 4,
  async play(api) {
    const n = [3, 4, 6, 8, 8][api.level - 1], k = api.level === 1 ? 3 : 4, two = api.level === 5;
    for (let t = 0; t < api.tasks; t++) {
      api.clear();
      const people = sample(FAMILY_IDS, api.level >= 3 ? 3 : 2).map(f => '@' + f);
      const items = shuffle([...people, ...sample(THINGS, n - people.length)]);
      const missing = sample(items, two ? 2 : 1);                         // 5 lygyje dingsta du iškart
      const row = el('div', 'gone-row n' + n);
      const fill = (list, hide) => { row.innerHTML = ''; row._order = list; list.forEach(x => row.appendChild(hide.includes(x) ? el('div', 'gone-hole', '?') : pic(x, 'gone-item'))); };
      fill(items, []);
      api.stage.appendChild(row);
      api.setPrompt('gone:q');
      await api.say('gone:look');
      if (!api.alive) return;
      await wait([2200, 2600, 3600, 5000, 6000][api.level - 1]);
      if (!api.alive) return;
      row.classList.add('hidden');
      audio.sfx.flip();
      await wait(650);
      if (!api.alive) return;
      // nuo 3 lygio likę daiktai dar ir susimaišo (5 lygyje – ne, nes dingsta net du)
      fill(api.level === 3 || api.level === 4 ? shuffle(items) : items, missing);
      row.classList.remove('hidden');
      for (let m = 0; m < missing.length; m++) {
        const lost = missing[m];
        if (m) { if (!api.alive) return; api.stage.querySelector('.choices').remove(); }
        api.prompt(two ? (m ? 'gone:second' : 'gone:two') : 'gone:q');
        const same = lost.startsWith('@') ? FAMILY_IDS.map(f => '@' + f) : THINGS;
        const others = sample(same.filter(x => !items.includes(x)), k - 1);
        const found = () => row.children[row._order.indexOf(lost)]?.replaceWith(pic(lost, 'gone-item back'));
        const sayId = lost.startsWith('@') ? FAMILY[lost.slice(1)].say : (wordFor(lost) ? 'w:' + wordFor(lost).w : null);
        await api.choose(shuffle([lost, ...others]).map(x => ({ node: pic(x), correct: x === lost, say: [sayId], onPick: x === lost ? found : null })), 'pics');
      }
      api.step();
    }
  },
};

const PADS = [['#FF5C8A', 523.25], ['#3D8BFF', 659.25], ['#FFB300', 783.99], ['#22B573', 1046.5], ['#9B6BFF', 880], ['#FF7A2E', 587.33]];

export const simon = {
  id: 'simon', world: 'memory', tasks: 4,
  async play(api) {
    const pads = [3, 4, 4, 5, 6][api.level - 1];
    const lens = [[2, 2, 3, 3], [3, 3, 4, 4], [4, 5, 5, 6], [4, 5, 6, 6], [5, 6, 6, 7]][api.level - 1];
    const board = el('div', 'simon p' + pads);
    const btns = PADS.slice(0, pads).map(([c]) => { const b = el('button', 'spad', '♪'); b.style.setProperty('--c', c); board.appendChild(b); return b; });
    api.stage.appendChild(board);
    let seq = [], pos = 0, resolveRound = null;
    const light = async (i, ms) => { btns[i].classList.add('lit'); audio.sfx.note(PADS[i][1]); await wait(ms); btns[i].classList.remove('lit'); };
    const demo = async () => {
      board.dataset.state = 'demo';
      await wait(350);
      for (const i of seq) { if (!api.alive) return; await light(i, 480); await wait(170); }
      pos = 0; board.dataset.state = 'input';
    };
    btns.forEach((b, i) => tap(b, async () => {
      if (!api.alive || board.dataset.state !== 'input') return;
      light(i, 220);
      if (i === seq[pos]) {
        if (++pos === seq.length) { board.dataset.state = 'done'; await wait(450); resolveRound(); }
      } else {
        board.dataset.state = 'wrong';
        api.mistake(); audio.sfx.bad(); animate(board, 'shake', 500);
        await api.say('sim:again');
        if (api.alive) demo();
      }
    }));
    for (let t = 0; t < api.tasks; t++) {
      seq = [];
      while (seq.length < lens[t]) {
        const i = rnd(pads), m = seq.length;
        if (m < 2 || seq[m - 1] !== i || seq[m - 2] !== i) seq.push(i);   // ne daugiau kaip du vienodi iš eilės
      }
      board.dataset.seq = seq.join(',');
      board.dataset.state = 'demo';
      const done = new Promise(r => (resolveRound = r));
      api.setPrompt('sim:q');
      if (t === 0) await api.say('sim:q');
      if (!api.alive) return;
      demo();
      await done;
      await api.correct(board);
      api.step();
    }
  },
};
