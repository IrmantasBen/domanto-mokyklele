// Skaitymo pasaulis: Kas čia? (šeima), Skiemenys, Žodis ir paveikslėlis, Sudėliok žodį.
import { FAMILY, FAMILY_IDS, WORDS, WORD, CLAP_WORDS, SYLLABLES, SYLLABLES3, LETTERS, shuffle, sample, pick } from '../data.js';
import { el, tap, animate, wait } from '../ui.js';
import { avatar, pic } from '../art.js';
import * as audio from '../audio.js';
import * as learn from '../learn.js';

const small = s => s[0] + s.slice(1).toLowerCase();          // „Domantas“

export const who = {
  id: 'who', world: 'reading', tasks: 5,
  async play(api) {
    const order = [...shuffle(FAMILY_IDS), pick(FAMILY_IDS)];
    const label = id => (api.level >= 4 ? small(FAMILY[id].full) : api.level === 3 ? FAMILY[id].full : FAMILY[id].name);
    for (let t = 0; t < api.tasks; t++) {
      api.clear();
      const id = order[t];
      if (api.level === 5) {                                 // perskaityk vardą ir surask portretą
        const card = el('div', 'read-card', label(id));
        api.stage.appendChild(card);
        api.prompt('who:read');
        await api.choose(shuffle([id, ...sample(FAMILY_IDS.filter(x => x !== id), 4)]).map(x => ({ node: avatar(x, 'mid'), correct: x === id, say: [FAMILY[id].say] })), 'pics people');
        api.step();
        continue;
      }
      const box = el('div', 'word-pic');
      box.appendChild(avatar(id, 'big'));
      api.stage.appendChild(box);
      api.prompt('who:q');
      const k = [3, 4, 4, 6][api.level - 1];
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
    if (api.level === 5) return joinSyllables(api);
    const pool = api.level === 4 ? SYLLABLES3 : SYLLABLES;
    const targets = learn.sample(pool, api.tasks, x => 's:' + x);
    for (let t = 0; t < api.tasks; t++) {
      api.clear();
      const s = targets[t], mixed = learn.confusedWith('s:' + s).map(k => k.slice(2)).filter(x => pool.includes(x)).slice(0, 2);
      const k = api.level === 1 ? 3 : 4;
      let others = pool.filter(x => x !== s);
      if (api.level >= 3) {
        const close = others.filter(x => x[0] === s[0] || x[1] === s[1]);
        others = [...sample(close, 2), ...sample(others.filter(x => !close.includes(x)), 2)];
      } else if (api.level === 1) {
        others = others.filter(x => x[0] !== s[0] && x[1] !== s[1]);
      }
      // tarp pasirinkimų – ir tie skiemenys, su kuriais anksčiau supainiojo
      const opts = shuffle([s, ...[...new Set([...(api.level > 1 ? mixed : []), ...sample(others, k - 1)])].slice(0, k - 1)]);
      api.stage.appendChild(el('div', 'ear', '👂'));
      api.prompt('syl:q', 'syl:' + s);
      await api.choose(opts.map(x => ({ node: el('span', 'word syl', x), key: 's:' + x, correct: x === s, say: ['syl:' + s] })), 'words', 's:' + s);
      api.step();
    }
  },
};

// 5 lygis: perskaityk skiemenis, sujunk ir surask paveikslėlį
async function joinSyllables(api) {
  const pool = CLAP_WORDS.filter(w => w.n >= 2 && w.n <= 3 && !WORD[w.w].family);
  for (const w of sample(pool, api.tasks)) {
    api.clear();
    const line = el('div', 'syl-word big');
    w.parts.forEach(p => line.appendChild(el('span', '', p)));
    api.stage.appendChild(line);
    api.prompt('syl:join');
    const near = pool.filter(x => x !== w && (x.w[0] === w.w[0] || x.parts[x.n - 1] === w.parts[w.n - 1]));
    const others = [...new Set([...sample(near, 2), ...shuffle(pool)])].filter(x => x !== w).slice(0, 3);
    await api.choose(shuffle([w, ...others]).map(x => ({ node: pic(WORD[x.w].pic), correct: x === w, say: ['w:' + w.w] })), 'pics large');
    api.step();
  }
}

// 4 lygis – perskaityk žodį ir surask paveikslėlį, 5 lygis – mažosiomis raidėmis ir iš šešių
async function readWord(api) {
  const pool = WORDS.filter(w => !w.family && w.len <= (api.level === 4 ? 7 : 12)), k = api.level === 4 ? 4 : 6;
  for (const w of sample(pool, api.tasks)) {
    api.clear();
    api.stage.appendChild(el('div', 'read-card', api.level === 5 ? w.w.toLowerCase() : w.w));
    api.prompt('word:read');
    const near = shuffle(pool.filter(x => x !== w && (x.w[0] === w.w[0] || x.w.slice(-3) === w.w.slice(-3)))).slice(0, 3);
    const others = [...new Set([...near, ...shuffle(pool)])].filter(x => x !== w).slice(0, k - 1);
    await api.choose(shuffle([w, ...others]).map(x => ({ node: pic(x.pic), correct: x === w, say: ['w:' + w.w] })), k === 6 ? 'pics' : 'pics large');
    api.step();
  }
}

export const word = {
  id: 'word', world: 'reading', tasks: 5,
  async play(api) {
    if (api.level >= 4) return readWord(api);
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
    const [minL, maxL] = [[3, 4], [4, 6], [5, 8], [7, 10], [4, 8]][api.level - 1], heard = api.level === 5;
    const pool = WORDS.filter(w => w.len >= minL && w.len <= maxL);
    const targets = sample(pool, api.tasks);
    const allLetters = LETTERS.map(l => l.ch);
    for (let t = 0; t < api.tasks; t++) {
      api.clear();
      const w = targets[t], letters = [...w.w];
      const box = el('div', 'build');
      const top = el('div', 'build-top');
      const face = heard ? el('div', 'pic mid heard', '👂') : pic(w.pic, 'mid');         // 5 lygyje paveikslėlio nėra – tik girdimas žodis
      if (heard) tap(face, () => api.say('w:' + w.w));
      top.appendChild(face);
      const slots = el('div', 'slots' + (letters.length > 8 ? ' long' : ''));
      const slotEls = letters.map(c => {
        const s = el('div', 'slot');
        if (api.level === 1) s.appendChild(el('span', 'ghost', c));
        slots.appendChild(s);
        return s;
      });
      top.appendChild(slots);
      let tiles = [...letters];
      if (api.level >= 3) tiles.push(...sample(allLetters.filter(c => !letters.includes(c)), [2, 3, 4][api.level - 3]));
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
      if (heard) face.replaceWith(pic(w.pic, 'mid'));
      await api.correct(slots, ['w:' + w.w]);
      api.step();
    }
  },
};
