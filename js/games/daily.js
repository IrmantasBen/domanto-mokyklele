// Kasdienybė: Kiek valandų? (laikrodis), Parduotuvė ir Kaip jaučiasi?
// Visų frazių tekstai – tools/phrases-more.json.
import { shuffle, sample, pick, range } from '../data.js';
import { el, tap, animate, wait } from '../ui.js';
import { avatar, pic } from '../art.js';
import { between, numberChoices } from './numbers.js';
import { askAloud } from './quiz.js';
import * as audio from '../audio.js';

// ==================== Kiek valandų? ====================
// t – paros laikas (7.5 = 7:30, 13 = pirma po pietų); id -> frazė clk:e:<id>
const EVENTS = [
  { id: 'wake', t: 7, p: '🌅' }, { id: 'breakfast', t: 8, p: '🥣' }, { id: 'garden', t: 9, p: '🧸' }, { id: 'outside', t: 10, p: '🌳' },
  { id: 'lunch', t: 12, p: '🍲' }, { id: 'rest', t: 13, p: '🛏️' }, { id: 'apple', t: 15, p: '🍎' }, { id: 'home', t: 16, p: '🚗' },
  { id: 'football', t: 17, p: '⚽' }, { id: 'dinner', t: 18, p: '🍝' }, { id: 'bath', t: 20, p: '🛁' }, { id: 'sleep', t: 21, p: '🌙' },
  { id: 'teeth', t: 7.5, p: 'toothbrush' }, { id: 'go', t: 8.5, p: '🎒' }, { id: 'draw', t: 10.5, p: '🎨' }, { id: 'wash', t: 11.5, p: '🧼' },
  { id: 'story', t: 14.5, p: '📖' }, { id: 'milk', t: 15.5, p: '🥛' }, { id: 'bike', t: 17.5, p: '🚲' }, { id: 'pancakes', t: 18.5, p: '🥞' },
  { id: 'puzzle', t: 19.5, p: '🧩' }, { id: 'book', t: 20.5, p: '📕' },
];
// 4 lygis – penkiolika minučių po ir be penkiolikos
const QUARTERS = [
  { id: 'dress', t: 7.25, p: '👕' }, { id: 'bus', t: 8.75, p: '🚌' }, { id: 'snack', t: 9.25, p: '🍪' }, { id: 'sing', t: 10.25, p: '🎵' }, { id: 'soup', t: 11.75, p: '🍲' },
  { id: 'dog', t: 15.75, p: '🐕' }, { id: 'train', t: 16.25, p: '🚂' }, { id: 'park', t: 17.25, p: '🛝' }, { id: 'film', t: 18.75, p: '📺' }, { id: 'pyjama', t: 20.25, p: '🌙' },
];
const on12 = t => { const x = t % 12; return x < 1 ? x + 12 : x; };          // 13 -> 1, 0.5 -> 12.5
const digital = (t, pad = false) => (pad ? String(Math.floor(t)).padStart(2, '0') : Math.floor(t)) + ':' + String(Math.round(t % 1 * 60)).padStart(2, '0');

function dialSVG(t) {
  const nums = range(1, 12).map(h => {
    const a = h * Math.PI / 6;
    return `<text x="${(41 * Math.sin(a)).toFixed(1)}" y="${(-41 * Math.cos(a) + 4.6).toFixed(1)}" text-anchor="middle" font-size="13" font-weight="900" fill="#26304A" font-family="system-ui, Roboto, sans-serif">${h}</text>`;
  }).join('');
  return `<svg viewBox="-60 -60 120 120" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <circle r="57" fill="#fff" stroke="#5468D4" stroke-width="5"/>${nums}
    <g class="ck-ghost"><path d="M0 0 V-25" stroke="#22B573" stroke-width="8" stroke-linecap="round"/></g>
    <g class="ck-m" transform="rotate(${(t % 1) * 360})"><path d="M0 6 V-31" stroke="#3D8BFF" stroke-width="4" stroke-linecap="round"/></g>
    <g class="ck-h" transform="rotate(${(t % 12) * 30})"><path d="M0 5 V-21" stroke="#F2343B" stroke-width="7" stroke-linecap="round"/><circle cy="-22" r="6" fill="#F2343B"/></g>
    <circle r="4.5" fill="#26304A"/></svg>`;
}

// Laikrodis, kurio rodyklę galima sukti pirštu. step – tikslumas valandomis: 1, 0.5 arba 0.25.
function makeClock(t0, step, onSet) {
  const box = el('div', 'clock-face', dialSVG(t0));
  const hh = box.querySelector('.ck-h'), mm = box.querySelector('.ck-m'), ghost = box.querySelector('.ck-ghost');
  let t = t0, mode = null;
  const at = e => {
    const r = box.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
    return { a: (Math.atan2(x, -y) * 180 / Math.PI + 360) % 360, d: Math.hypot(x, y) / (r.width / 2) };
  };
  const apart = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180);
  const move = e => {
    const { a, d } = at(e);
    if (d < 0.08) return;
    const n = on12(mode === 'm' ? Math.floor(t) + Math.round(a / 360 / step) * step % 1 : Math.round(a / 30 / step) * step);
    if (n === t) return;
    t = n;
    hh.setAttribute('transform', `rotate(${(t % 12) * 30})`);
    mm.setAttribute('transform', `rotate(${(t % 1) * 360})`);
    audio.sfx.tap();
  };
  box.addEventListener('pointerdown', e => {
    e.preventDefault();
    try { box.setPointerCapture(e.pointerId); } catch {}
    const { a, d } = at(e);
    // ilgąją (minučių) rodyklę galima sukti tik pusvalandžių ir ketvirčių lygiuose ir tik paėmus ją už galo
    mode = step < 1 && d > 0.42 && apart(a, (t % 1) * 360) < 30 && apart(a, (t % 12) * 30) > 30 ? 'm' : 'h';
    move(e);
  });
  box.addEventListener('pointermove', e => { if (mode) move(e); });
  const end = () => { if (mode) { mode = null; onSet(t); } };
  box.addEventListener('pointerup', end);
  box.addEventListener('pointercancel', end);
  return { box, get t() { return t; }, hint(x) { ghost.setAttribute('transform', `rotate(${(x % 12) * 30})`); ghost.classList.add('show'); } };
}

// 3 lygis: dienos įvykiai iš eilės
async function dayOrder(api) {
  for (let r = 0; r < api.tasks; r++) {
    api.clear();
    const n = r < 2 ? 4 : 5;
    let evs;
    do evs = sample(EVENTS, n).sort((a, b) => a.t - b.t); while (evs.some((e, i) => i && e.t - evs[i - 1].t < 1.5));
    const row = el('div', 'day-row n' + n);
    let next = 0;
    await new Promise(resolve => {
      shuffle(evs).forEach(e => {
        const rank = evs.indexOf(e);
        const b = el('button', 'day-card');
        b.dataset.rank = rank;
        b.append(pic(e.p), el('div', 'clock-mini', dialSVG(on12(e.t))), el('b', '', digital(e.t, true)));
        tap(b, async () => {
          if (!api.alive || b.classList.contains('done')) return;
          if (rank !== next) { api.wrong(b); return; }
          next++;
          b.classList.add('done');
          b.appendChild(el('b', 'badge', String(next)));
          audio.sfx.count(next * 2);
          animate(b, 'pop', 400);
          const last = next === n;
          await api.say('clk:e:' + e.id);
          if (last) resolve();
        });
        row.appendChild(b);
      });
      api.stage.appendChild(row);
      api.prompt('clk:order');
    });
    if (!api.alive) return;
    await api.correct(row);
    api.step();
  }
}

// 5 lygis: kiek valandų bus po kurio laiko
async function clockLater(api) {
  let last = 0;
  for (let i = 0; i < api.tasks; i++) {
    api.clear();
    let now;
    do now = between(1, 12); while (now === last);
    last = now;
    if (i >= 3) now = on12(now + 0.5);
    const add = [1, 2, 3, 1, 2][i], ans = on12(now + add);
    const card = el('div', 'clock-later');
    const dial = el('div', 'clock-now', dialSVG(now)), hole = el('div', 'clock-now q', '?');
    card.append(dial, el('div', 'later-arrow', `<b>+${add}</b><span>val. ➜</span>`), hole);
    api.stage.appendChild(card);
    api.prompt('clk:now', 'clk:' + now, 'clk:in' + add);
    const others = sample([now, on12(ans + 1), on12(ans + 2), on12(now + 11), on12(ans + 6)].filter((x, k, a) => x !== ans && a.indexOf(x) === k), 3);
    await api.choose(shuffle([ans, ...others]).map(x => ({ node: el('div', 'clock-mini', dialSVG(x)), correct: x === ans, say: ['clk:' + ans],
      onPick: x === ans ? () => { hole.innerHTML = dialSVG(ans); hole.classList.remove('q'); } : null })), 'clocks');
    api.step();
  }
}

export const clock = {
  id: 'clock', world: 'daily', tasksFor: l => (l === 3 ? 4 : 5),
  async play(api) {
    api.screen.classList.add('cap-top');
    if (api.level === 3) return dayOrder(api);
    if (api.level === 5) return clockLater(api);
    const half = api.level === 2, step = [1, 0.5, 1, 0.25][api.level - 1];
    const evs = sample(api.level === 4 ? QUARTERS : EVENTS.filter(e => !!(e.t % 1) === half), api.tasks);
    for (let i = 0; i < evs.length; i++) {
      api.clear();
      const ev = evs[i], target = on12(ev.t);
      const card = el('div', 'clock-card');
      card.append(pic(ev.p, 'mid'), el('b', '', digital(target)));
      let t0;
      do t0 = between(1, 12); while (Math.abs(t0 - target) < 2);
      const field = el('div', 'clock-field');
      let bad = 0;
      await new Promise(resolve => {
        const c = makeClock(t0, step, t => { if (api.alive && !done) api.say('clk:' + t); });
        c.box.dataset.target = target;
        const ok = el('button', 'btn ok-btn', '✔');
        let done = false;
        tap(ok, () => {
          if (done || !api.alive) return;
          if (c.t === target) { done = true; c.box.classList.add('right'); resolve(); return; }
          api.mistake(); audio.sfx.bad(); animate(c.box, 'shake', 500);
          if (++bad >= 2) c.hint(target);
          api.say('clk:no');
        });
        field.append(card, c.box, ok);
        api.stage.appendChild(field);
        const ask = ['clk:e:' + ev.id, 'clk:q'];
        api.setPrompt(...ask);
        api.say(...ask, i === 0 ? 'clk:ok' : null, i === 0 && half ? 'clk:half' : null, i === 0 && step === 0.25 ? 'clk:quarter' : null);
      });
      await api.correct(field.querySelector('.clock-face'), ['clk:' + target]);
      api.step();
    }
  },
};

// ==================== Parduotuvė ====================
const GOODS = { milk: '🥛', bread: '🍞', apple: '🍎', banana: '🍌', cheese: '🧀', egg: '🥚', carrot: '🥕', tomato: '🍅', fish: '🐟',
  cake: '🎂', icecream: '🍦', cookie: '🍪', honey: '🍯', pear: '🍐', grapes: '🍇', lemon: '🍋' };
const BUYERS = ['mociute', 'senelis', 'mama', 'tetis'];

const coin = v => (v >= 5 ? el('div', 'note n' + v, `${v} €`) : el('div', 'coin c' + v, `<b>${v}</b><i>€</i>`));
const priceTag = v => el('span', 'price', v + ' €');

export const shop = {
  id: 'shop', world: 'daily', tasks: 3,
  async play(api) {
    api.screen.classList.add('cap-top');
    const L = api.level, buyers = shuffle(BUYERS), byHeart = L === 3 || L === 5;      // sąrašas iš atminties ir grąža
    const [shelfN, listN, maxPrice, lo, hi] = [[6, 2, 3, 2, 5], [8, 3, 4, 5, 10], [8, 3, 4, 4, 9], [8, 4, 5, 8, 14], [8, 4, 6, 11, 17]][L - 1];
    for (let r = 0; r < api.tasks; r++) {
      api.clear();
      const who = buyers[r % buyers.length];
      const shelf = sample(Object.keys(GOODS), shelfN), list = shelf.slice(0, listN);
      let price, total;
      do {
        price = Object.fromEntries(shelf.map(g => [g, between(1, maxPrice)]));
        total = list.reduce((a, g) => a + price[g], 0);
      } while (total < lo || total > hi);

      // --- 1 dalis: surinkti prekes pagal sąrašą ---
      const card = el('button', 'shop-list');
      card.appendChild(avatar(who, 'mid'));
      const marks = {};
      list.forEach(g => { const s = el('span', 'sl-item'); s.append(pic(GOODS[g]), el('i', 'sl-q', '?')); marks[g] = s; card.appendChild(s); });
      const rack = el('div', 'shelf n' + shelfN);
      const ask = ['shp:' + who, ...list.map(g => 'it:' + g)];
      let open = !byHeart, left = listN, peek;
      if (!open) rack.classList.add('closed');
      await new Promise(resolve => {
        shuffle(shelf).forEach(g => {
          const b = el('button', 'good');
          b.dataset.ok = list.includes(g) ? 1 : 0;
          b.append(pic(GOODS[g]), priceTag(price[g]));
          tap(b, async () => {
            if (!api.alive || !open || !left || b.classList.contains('bought')) return;
            if (!marks[g]) { api.mistake(); audio.sfx.bad(); animate(b, 'shake', 500); api.say('shp:notin'); return; }
            b.classList.add('bought');
            marks[g].classList.add('got');
            audio.sfx.good();
            const last = --left === 0;
            await api.say('it:' + g, 'eur:' + price[g]);
            if (last) resolve();
          });
          rack.appendChild(b);
        });
        api.stage.append(card, rack);
        api.setPrompt(...ask);
        // 3 ir 5 lygyje sąrašą reikia įsiminti; palietus sąrašą galima trumpai žvilgtelėti
        const cover = () => { card.classList.add('covered'); rack.classList.remove('closed'); open = true; };
        tap(card, () => { if (!byHeart || !open) return; card.classList.remove('covered'); clearTimeout(peek); peek = setTimeout(() => card.classList.add('covered'), 1800); });
        api.say(...ask, byHeart ? 'shp:remember' : null).then(async () => { if (byHeart) { await wait(700); if (api.alive) cover(); } });
      });
      clearTimeout(peek);
      if (!api.alive) return;
      await wait(250);

      // --- 2 dalis: kasa ---
      api.clear();
      const receipt = el('div', 'receipt');
      list.forEach((g, i) => {
        if (i) receipt.appendChild(el('span', 'rc-op', '+'));
        const s = el('span', 'rc-item'); s.append(pic(GOODS[g]), priceTag(price[g])); receipt.appendChild(s);
      });
      receipt.append(el('span', 'rc-op', '='), el('span', 'rc-total', total + ' €'));
      api.stage.appendChild(receipt);

      if (byHeart) {
        const note = total < 5 ? 5 : total < 10 ? 10 : 20;
        const line = el('div', 'change-line');
        line.append(el('div', 'note n' + note, `${note} €`), el('span', 'rc-op', '−'), el('span', 'rc-total', total + ' €'), el('span', 'rc-op', '='), el('span', 'rc-total q', '?'));
        api.stage.appendChild(line);
        api.prompt('shp:total', 'eur:' + total, 'shp:ch' + note);
        const choices = numberChoices(note - total, L === 5 ? 4 : 3, 1, 12);
        for (const c of choices) if (c.correct) { c.say = ['eur:' + (note - total)]; c.onPick = () => { line.lastChild.textContent = note - total + ' €'; }; }
        await api.choose(choices, 'numbers');
      } else {
        const till = el('div', 'till'), tray = el('div', 'tray'), src = el('div', 'coin-srcs'), sumEl = el('b', 'tray-sum', '0 €');
        till.dataset.total = total;
        const sum = () => [...tray.querySelectorAll('.coin-btn')].reduce((a, c) => a + Number(c.dataset.v), 0);
        const upd = () => { sumEl.textContent = sum() + ' €'; };
        tray.appendChild(sumEl);
        let done = false;
        [[1], [1, 2], [], [1, 2, 5]][L - 1].forEach(v => {
          const b = el('button', 'coin-src'); b.dataset.v = v; b.appendChild(coin(v));
          b.addEventListener('pointerdown', () => {                        // monetos dedamos greitai viena po kitos
            if (done || !api.alive || sum() + v > 18) return;
            const c = el('button', 'coin-btn'); c.dataset.v = v; c.appendChild(coin(v));
            tap(c, () => { if (done) return; c.remove(); audio.sfx.flip(); upd(); });
            tray.appendChild(c); audio.sfx.snap(); upd();
          });
          src.appendChild(b);
        });
        await new Promise(resolve => {
          const ok = el('button', 'btn ok-btn', '✔');
          tap(ok, () => {
            if (done || !api.alive) return;
            const s = sum();
            if (s === total) { done = true; resolve(); return; }
            api.mistake(); audio.sfx.bad(); animate(tray, 'shake', 500);
            api.say(s < total ? 'shp:less' : 'shp:more');
          });
          till.append(src, tray, ok);
          api.stage.appendChild(till);
          api.prompt('shp:pay', 'eur:' + total);
        });
        await api.correct(tray, ['eur:' + total]);
      }
      api.step();
    }
  },
};

// ==================== Kaip jaučiasi? ====================
export const MOODS = { joy: '😊', sad: '😢', angry: '😠', scared: '😨', surprised: '😲', tired: '😴' };
// [id, kas, paveikslėlis, jausmas, kurių jausmų nesiūlyti, nes irgi tiktų]
const STORIES = [
  ['icecream', 'benas', '🍦', 'sad', ['angry']], ['gift', 'mikas', '🎁', 'joy', ['surprised']], ['tower', 'azuolas', '🧱', 'angry', ['sad']], ['bike', 'domantas', '🚲', 'joy', ['surprised']],
  ['flowers', 'mociute', '💐', 'joy', ['surprised']], ['teddy', 'mikas', '🧸', 'sad', []], ['car', 'domantas', '🚗', 'angry', ['sad']], ['seaside', 'benas', '🏖️', 'joy', []],
  ['miss', 'azuolas', '🏠', 'sad', []], ['mole', 'senelis', '🥕', 'angry', ['sad']],
  ['thunder', 'domantas', '⚡', 'scared', []], ['dog', 'benas', '🐕', 'scared', []], ['dark', 'mikas', '🌑', 'scared', []],
  ['magic', 'mikas', '🐰', 'surprised', ['joy']], ['elephant', 'azuolas', '🐘', 'surprised', ['joy', 'scared']], ['breakfast', 'mama', '🥞', 'surprised', ['joy']],
  ['yawn', 'azuolas', '🥱', 'tired', ['sad']], ['work', 'tetis', '🛋️', 'tired', ['sad']],
].map(([id, who, p, mood, not]) => ({ id, who, p, mood, not }));
// 3 lygis – kaip pasielgti: pirmas veiksmas tinkamas (frazės fa:<id>:0..2)
const ACTIONS = [
  ['icecream', 'benas', '🍦', ['🤗', '😆', '🙈']], ['teddy', 'mikas', '🧸', ['🔍', '😛', '🏃']], ['pushed', 'benas', '🩹', ['🙏', '🙅', '🏃']],
  ['newkid', null, '🧒', ['👋', '🙈', '😛']], ['sametoy', 'azuolas', '🚗', ['🤝', '✊', '😭']], ['anger', 'domantas', '😠', ['🌬️', '💥', '✊']],
  ['bags', 'mociute', '🛍️', ['💪', '📺', '🙈']], ['storm', 'mikas', '⚡', ['🤗', '👻', '😆']], ['book', 'senelis', '📕', ['😊', '😒', '🗑️']],
  ['cup', 'mama', '☕', ['💬', '🙈', '👉']],
].map(([id, who, p, a]) => ({ id, who, p, a }));

// 4 lygis – sudėtingesni jausmai; face – kurią veido išraišką rodo portretas
export const MOODS2 = { proud: ['🏅', 'joy'], shy: ['😳', 'surprised'], worried: ['😟', 'scared'], bored: ['😑', 'tired'], jealous: ['😒', 'angry'] };
const STORIES2 = [
  ['swim', 'domantas', '🏊', 'proud'], ['bigcastle', 'vytis', '🏰', 'proud'], ['poem', 'benas', '🎤', 'shy'], ['guests', 'azuolas', '🚪', 'shy'], ['doctor', 'mikas', '🩺', 'worried'],
  ['late', 'mama', '🕘', 'worried'], ['rain', 'domantas', '🌧️', 'bored'], ['queue', 'azuolas', '🛒', 'bored'], ['newbike', 'mikas', '🚲', 'jealous'], ['baby', 'benas', '👶', 'jealous'],
].map(([id, who, p, mood]) => ({ id, who, p, mood, not: [] }));
// 5 lygis – sunkesni sprendimai (frazės fa5:<id>:0..2)
const ACTIONS2 = [
  ['lose', 'vytis', '🎲', ['🤝', '🃏', '😤']], ['alone', 'mikas', '⚽', ['🙋', '🙈', '👎']], ['purse', null, '👛', ['👩‍🏫', '💰', '🌿']], ['glasses', 'benas', '👓', ['👍', '😆', '🤐']],
  ['fell', 'vytis', '🤕', ['🗣️', '🤫', '👉']], ['stranger', null, '🚗', ['🏃', '🚪', '🍬']], ['slide', 'azuolas', '🛝', ['⏳', '✋', '🥇']], ['promise', 'mama', '🧸', ['🧹', '🤥', '🛏️']],
  ['nap', 'mama', '🛋️', ['🧩', '🎤', '🤸']], ['lastcookie', 'mikas', '🍪', ['✌️', '😋', '😛']],
].map(([id, who, p, a]) => ({ id, who, p, a }));

export const feel = {
  id: 'feel', world: 'daily', tasks: 5,
  async play(api) {
    api.screen.classList.add('quiz-mode');
    await audio.texts();                                  // tekstai rodomi kortelėje
    let items;
    const acts = { 3: ACTIONS, 5: ACTIONS2 }[api.level], hard = api.level === 4;
    const all = hard ? Object.keys(MOODS2) : Object.keys(MOODS).slice(0, api.level === 1 ? 3 : 6), icon = m => (hard ? MOODS2[m][0] : MOODS[m]);
    if (acts) items = sample(acts, api.tasks);
    else {
      // įvairūs jausmai: imam po vieną iš kiekvienos grupės ratu
      const groups = shuffle(all.map(m => shuffle((hard ? STORIES2 : STORIES).filter(s => s.mood === m))));
      items = [];
      while (items.length < api.tasks) for (const g of groups) if (g.length && items.length < api.tasks) items.push(g.pop());
      items = shuffle(items);
    }
    for (const s of items) {
      if (!api.alive) return;
      api.clear();
      const story = ['fs:', 'fs:', 'fs3:', 'fs4:', 'fs5:'][api.level - 1] + s.id;
      const card = el('div', 'quiz-q feel-card');
      let face = s.who && avatar(s.who, 'feel-av');
      card.append(...[face, pic(s.p, 'mid'), el('span', '', audio.phraseText(story))].filter(Boolean));
      api.stage.appendChild(card);
      let opts;
      if (acts) opts = s.a.map((p, i) => ({ p, id: `${api.level === 5 ? 'fa5' : 'fa'}:${s.id}:${i}`, ok: i === 0 }));
      else {
        const others = shuffle(all.filter(m => m !== s.mood && (api.level === 1 || !s.not.includes(m))));
        opts = [s.mood, ...others.slice(0, api.level === 1 ? 2 : 3)].map(m => ({ p: icon(m), id: 'feel:' + m, ok: m === s.mood }));
      }
      await askAloud(api, {
        card, q: [story, acts ? 'feel:do' : 'feel:q'], after: acts ? [pick(['feel:good1', 'feel:good2'])] : ['feel:' + s.mood],
        opts: shuffle(opts).map(o => ({ ...o, t: audio.phraseText(o.id).replace(/\.$/, '') })),
        onRight() {
          card.classList.add('felt');
          if (!face) return;
          const mood = acts ? 'joy' : hard ? MOODS2[s.mood][1] : s.mood, f = avatar(s.who, 'feel-av', mood);
          if (f.classList.contains('ph-mood')) f.appendChild(el('i', 'mood-badge', acts ? MOODS.joy : icon(s.mood)));   // nuotraukos nekeičiam, tik pridedam veiduką
          face.replaceWith(f); face = f;
          animate(f, 'pop', 500);
        },
      });
      api.step();
    }
  },
};
