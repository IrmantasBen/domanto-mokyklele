// Mokėjimas žvaigždutėmis: vaikas pats sudeda tiek, kiek kainuoja (namelio daiktai, lipdukų pakeliai).
import * as audio from './audio.js';
import { el, button, animate, overlay } from './ui.js';

// Nuo 1.16.0 brangesni daiktai (nuo 10 žvaigždučių) kainuoja dvigubai, bet ne daugiau kaip 50
export const dear = c => (c < 10 ? c : Math.min(50, c * 2));
const said = n => n <= 50 || n <= 500 && n % 10 === 0;         // kokie skaičiai įgarsinti

// node – pirkinio paveikslėlis, say – ką pasakyti prieš kainą, onPaid – kai sumokėta tiksliai
export function payStars({ node, price, say = [], onPaid }) {
  const { o, card, close } = overlay('pay');
  o.dataset.price = price;
  const what = el('div', 'pay-what'), tray = el('div', 'pay-tray'), sum = el('b', 'pay-sum', '0'), src = el('div', 'pay-src');
  what.append(node, el('b', '', `${price} ⭐`));
  const coins = price <= 5 ? [1] : price <= 10 ? [1, 5] : price <= 50 ? [1, 5, 10] : price <= 200 ? [10, 50] : [10, 50, 100];      // brangūs pirkiniai skaičiuojami dešimtimis
  const total = () => [...tray.children].reduce((a, c) => a + Number(c.dataset.v), 0);
  const face = v => `<span class="sc v${v}">${v > 10 ? `<i>★</i><b>${v}</b>` : '<i>★</i>'.repeat(v)}</span>`;
  const changed = () => { const t = total(); sum.textContent = t; sum.className = 'pay-sum' + (t === price ? ' ok' : t > price ? ' over' : ''); yes.classList.toggle('ready', t === price); };
  coins.forEach(v => {
    const b = button('coin-add', face(v), () => {
      if (total() + v > Math.max(60, price + 100)) return;
      const c = button('coin-in', face(v), () => { c.remove(); audio.sfx.flip(); changed(); audio.say('n:' + total()); });
      c.dataset.v = v; tray.appendChild(c);
      const t = total(); audio.sfx.count(Math.min(t, 20)); changed();
      audio.say(t > price ? 'home:over' : said(t) ? 'n:' + t : null);
    });
    b.dataset.v = v; src.appendChild(b);
  });
  const yes = button('big next', '✔', () => {
    const t = total();
    if (t !== price) { audio.sfx.bad(); animate(sum, 'shake', 500); audio.say(t < price ? 'home:less' : 'home:over'); return; }
    audio.stop(); close(); onPaid();
  });
  const row = el('div', 'reward-buttons'), mid = el('div', 'pay-mid');
  row.append(button('big no', '✕', () => { audio.stop(); close(); }), yes);
  mid.append(tray, sum);
  card.append(what, mid, src, row);
  changed();
  audio.say(...say, 'home:price', 'n:' + price);
}
