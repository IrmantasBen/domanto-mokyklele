// Atmintis: šeimos ir gyvūnų kortelių poros.
import { FAMILY, FAMILY_IDS, WORDS, shuffle, sample } from '../data.js';
import { el, tap, wait, burst, animate } from '../ui.js';
import { avatar, pic } from '../art.js';
import * as audio from '../audio.js';

export const ANIMALS = ['🐶', '🐱', '🐭', '🦊', '🐸', '🐰', '🐻', '🐮', '🐷', '🦁', '🐘', '🐧'];
export const wordFor = e => WORDS.find(w => w.pic === e);
export const PAIRS = [3, 4, 6, 8, 10];

export const memory = {
  id: 'memory', world: 'memory',
  tasksFor: level => PAIRS[level - 1],
  play(api) {
    const pairs = PAIRS[api.level - 1];
    const fam = sample(FAMILY_IDS, Math.min(4, pairs - 1));
    const faces = [...fam.map(f => '@' + f), ...sample(ANIMALS, pairs - fam.length)];
    const card = face => ({
      key: face, node: () => (face.startsWith('@') ? avatar(face.slice(1)) : pic(face)),
      say: face.startsWith('@') ? FAMILY[face.slice(1)].say : (wordFor(face) ? 'w:' + wordFor(face).w : null),
    });
    return playPairs(api, [...faces, ...faces].map(card), 'mem:q');
  },
};

// Porų žaidimas: cards – [{ key, node(), say }], poros turi tą patį key (naudoja ir anglų kalbos žaidimas)
export async function playPairs(api, cards, ask) {
    const pairs = cards.length / 2, deck = shuffle(cards);
    if (pairs >= 6) api.screen.classList.add('cap-top');        // didelei lentai užrašas netrukdo viršuje
    const grid = el('div', 'memory-grid p' + pairs);
    api.stage.appendChild(grid);
    api.prompt(ask);

    let open = [], busy = false, found = 0, misses = 0;
    await new Promise(resolve => {
      deck.forEach(({ key: face, node, say: sayId }) => {
        const card = el('button', 'mcard');
        const inner = el('div', 'mcard-inner');
        const back = el('div', 'mface back', '<span>?</span>');
        const front = el('div', 'mface front');
        front.appendChild(node());
        inner.append(back, front);
        card.appendChild(inner);
        card.dataset.face = face;
        tap(card, async () => {
          if (busy || !api.alive || card.classList.contains('open')) return;
          card.classList.add('open');
          audio.sfx.flip();
          if (sayId) api.say(sayId);
          open.push(card);
          if (open.length < 2) return;
          busy = true;
          const [a, b] = open; open = [];
          if (a.dataset.face === b.dataset.face) {
            await wait(450);
            a.classList.add('matched'); b.classList.add('matched');
            audio.sfx.good(); burst(a, 6); burst(b, 6);
            found++; api.step();
            busy = false;
            if (found === pairs) resolve();
          } else {
            misses++;
            if (misses % (pairs > 6 ? 4 : 2) === 0) api.mistake();       // kuo daugiau kortelių, tuo daugiau spėjimų natūralu
            await wait(1100);
            a.classList.remove('open'); b.classList.remove('open');
            busy = false;
          }
        });
        grid.appendChild(card);
      });
    });
    await wait(400);
    animate(grid, 'pop', 500);
    await api.correct(grid);
}
