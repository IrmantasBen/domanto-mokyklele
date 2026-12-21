// Skaičių pasaulis: Krepšelis (įdėk tiek, kiek prašo) ir Praleistas skaičius (traukinukas).
import { shuffle } from '../data.js';
import { el, tap, animate } from '../ui.js';
import { avatar, pic } from '../art.js';
import { between, numberChoices } from './numbers.js';
import * as audio from '../audio.js';

const ORDERS = [{ who: 'mociute', obj: '🍎' }, { who: 'senelis', obj: '🥕' }, { who: 'mikas', obj: '🍪' }, { who: 'benas', obj: '⚽' }];

export const basket = {
  id: 'basket', world: 'numbers', tasks: 4,
  async play(api) {
    const orders = shuffle(ORDERS);
    let last = 0;
    for (let t = 0; t < api.tasks; t++) {
      api.clear();
      const o = orders[t % orders.length];
      let a, b = 0, n;
      do {
        if (api.level === 3) { a = between(2, 6); b = between(1, Math.min(4, 10 - a)); }
        else a = api.level === 1 ? between(1, 5) : between(4, 10);
        n = a + b;
      } while (n === last);
      last = n;
      const card = el('div', 'order-card');
      card.append(avatar(o.who, 'mid'), el('div', 'order-num', b ? `${a}<small>+</small>${b}` : String(a)), pic(o.obj, 'order-obj'));
      if (api.level === 1) card.appendChild(el('div', 'order-dots', '●'.repeat(n)));
      const field = el('div', 'basket-field');
      const pile = el('div', 'pile'), bask = el('div', 'basket'), inner = el('div', 'basket-in');
      bask.append(el('div', 'basket-handle'), inner);
      bask.dataset.n = n;
      let finished = false;
      for (let i = 0; i < Math.min(13, n + 3); i++) {
        const item = el('button', 'pile-item');
        item.appendChild(pic(o.obj));
        tap(item, () => {
          if (finished || !api.alive) return;
          (item.parentNode === pile ? inner : pile).appendChild(item);
          animate(item, 'pop', 350);
          const c = inner.children.length;
          audio.sfx.count(c);
          if (c) api.say('n:' + c);
        });
        pile.appendChild(item);
      }
      const ask = ['bsk:' + o.who, 'n:' + a, ...(b ? ['bsk:plus', 'n:' + b] : [])];
      field.append(pile, bask);
      await new Promise(resolve => {
        const okBtn = el('button', 'btn basket-ok', '✔');
        tap(okBtn, () => {
          if (finished || !api.alive) return;
          const c = inner.children.length;
          if (c === n) { finished = true; resolve(); return; }
          api.mistake(); audio.sfx.bad(); animate(bask, 'shake', 500);
          api.say(c < n ? 'bsk:more' : 'bsk:less');
        });
        field.appendChild(okBtn);
        api.stage.append(card, field);
        api.setPrompt(...ask);
        api.say(...ask, t === 0 ? 'bsk:done' : null);
      });
      await api.correct(bask, ['n:' + n]);
      api.step();
    }
  },
};

export const missing = {
  id: 'missing', world: 'numbers', tasks: 5,
  async play(api) {
    let last = -1;
    for (let t = 0; t < api.tasks; t++) {
      api.clear();
      let seq, gap;
      do {
        const len = api.level === 1 ? 4 : 5;
        let start, step = 1;
        if (api.level === 1) start = between(1, 4);
        else if (api.level === 2) start = between(1, 11);
        else if (t % 2) { step = -1; start = between(6, 20); }   // atgal
        else { step = 2; start = between(1, 12); }                // kas antras
        seq = Array.from({ length: len }, (_, i) => start + i * step);
        gap = between(1, len - 1);
      } while (seq[gap] === last);
      const answer = last = seq[gap];
      const train = el('div', 'train');
      train.appendChild(el('div', 'loco', '🚂'));
      const cars = seq.map((x, i) => {
        const w = el('div', 'wagon' + (i === gap ? ' q' : ''), i === gap ? '?' : String(x));
        w.style.setProperty('--c', ['#FF5C8A', '#3D8BFF', '#22B573', '#9B6BFF', '#14B8C4'][i % 5]);
        train.appendChild(w);
        return w;
      });
      api.stage.appendChild(train);
      api.prompt('mis:q');
      const choices = numberChoices(answer, api.level === 1 ? 3 : 4, 0, 20);
      for (const c of choices) if (c.correct) c.onPick = () => { cars[gap].textContent = answer; cars[gap].classList.replace('q', 'filled'); };
      await api.choose(choices, 'numbers');
      api.step();
    }
  },
};
