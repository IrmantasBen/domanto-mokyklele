// Skaičių pasaulis: Krepšelis (įdėk tiek, kiek prašo) ir Praleistas skaičius (traukinukas).
import { shuffle } from '../data.js';
import { el, tap, animate } from '../ui.js';
import { avatar, pic } from '../art.js';
import { between, numberChoices } from './numbers.js';
import * as audio from '../audio.js';

const ORDERS = [{ who: 'mociute', obj: '🍎' }, { who: 'senelis', obj: '🥕' }, { who: 'mikas', obj: '🍪' }, { who: 'benas', obj: '⚽' }, { who: 'vytis', obj: '🍌' }];

export const basket = {
  id: 'basket', world: 'numbers', tasks: 4,
  async play(api) {
    const orders = shuffle(ORDERS);
    let last = 0;
    for (let t = 0; t < api.tasks; t++) {
      api.clear();
      const o = orders[t % orders.length];
      let parts, n, have = 0;
      do {
        // 5 lygis: krepšelyje jau kažkiek yra – reikia tik papildyti; 4 lygis: trys dėmenys
        parts = [() => [between(1, 5)], () => [between(4, 10)], () => { const a = between(2, 6); return [a, between(1, Math.min(4, 10 - a))]; },
          () => [between(2, 5), between(1, 4), between(1, 4)], () => [between(8, 14)]][api.level - 1]();
        n = parts.reduce((x, y) => x + y);
      } while (n === last);
      last = n;
      if (api.level === 5) have = between(3, n - 3);
      const card = el('div', 'order-card');
      card.append(avatar(o.who, 'mid'), el('div', 'order-num', have ? `${have}<small>➜</small>${n}` : parts.join('<small>+</small>')), pic(o.obj, 'order-obj'));
      if (api.level === 1) card.appendChild(el('div', 'order-dots', '●'.repeat(n)));
      const field = el('div', 'basket-field');
      const pile = el('div', 'pile' + (n > 10 ? ' many' : '')), bask = el('div', 'basket'), inner = el('div', 'basket-in');
      bask.append(el('div', 'basket-handle'), inner);
      bask.dataset.n = n;
      if (n > 10) inner.classList.add('many');
      if (api.level >= 4) api.screen.classList.add('cap-top');
      let finished = false;
      for (let i = 0; i < n + 3; i++) {
        const item = el('button', 'pile-item');
        item.appendChild(pic(o.obj));
        tap(item, () => {
          if (finished || !api.alive) return;
          (item.parentNode === pile ? inner : pile).appendChild(item);
          animate(item, 'pop', 350);
          const c = inner.children.length;
          audio.sfx.count(c);
          if (c && !have) api.say('n:' + c);          // 5 lygyje skaičiuoja pats vaikas
        });
        (i < have ? inner : pile).appendChild(item);
      }
      const ask = have ? ['bsk:has', 'n:' + have, 'bsk:total', 'n:' + n] : ['bsk:' + o.who, ...parts.flatMap((x, i) => (i ? ['bsk:plus', 'n:' + x] : ['n:' + x]))];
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
      let seq, gap, step;
      do {
        const len = api.level === 1 ? 4 : 5;
        let start;
        step = 1;
        if (api.level === 5) { step = t % 2 ? 10 : 5; start = step * between(1, 6); }
        else if (api.level === 4) { step = t % 2 ? -2 : 3; start = t % 2 ? between(10, 20) : between(1, 8); }
        else if (api.level === 1) start = between(1, 4);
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
      const choices = step >= 5 ? numberChoices(answer, 4, 0, step === 5 ? 50 : 100, step) : numberChoices(answer, api.level === 1 ? 3 : 4, 0, 23);
      for (const c of choices) if (c.correct) c.onPick = () => { cars[gap].textContent = answer; cars[gap].classList.replace('q', 'filled'); };
      await api.choose(choices, 'numbers', 'n:' + answer);
      api.step();
    }
  },
};
