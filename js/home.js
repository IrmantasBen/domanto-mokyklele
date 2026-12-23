// Vedlio namelis: už surinktas žvaigždutes perkami baldai, žaislai, kepurės ir maistas.
// Mokantis pačiam reikia suskaičiuoti žvaigždutes, o brangesniam daiktui – pataupyti (svajonė).
// Frazės: hm:<id> – daikto pavadinimas, home:* – visa kita.
import * as audio from './audio.js';
import * as store from './store.js';
import { FAMILY, FAMILY_IDS, rnd } from './data.js';
import { el, button, tap, wait, animate, burst, confetti, overlay } from './ui.js';
import { avatar, pic } from './art.js';
import { mascot, mascotId } from './mascots.js';
import { paintRoom, wallCard } from './home-art.js';

// [id, paveikslėlis, kaina, dydis (kambario dalis), x, y (apačios vidurys, %), ką daro palietus]
const ITEMS = {
  furniture: [['rug', 'home:rug', 5, 58, 50, 99, 'wiggle'], ['lamp', 'home:lamp', 6, 36, 8, 82, 'light'], ['plant', 'home:plant', 6, 26, 93, 80, 'wiggle'], ['chair', 'home:chair', 7, 28, 74, 92, 'wiggle'],
    ['table', 'home:table', 9, 34, 62, 86, 'wiggle'], ['shelf', 'home:shelf', 12, 44, 22, 74, 'wiggle'], ['sofa', 'home:sofa', 15, 44, 40, 82, 'bounce'], ['bed', 'home:bed', 18, 50, 84, 84, 'sleep'], ['tent', 'home:tent', 20, 48, 14, 94, 'wiggle']],
  decor: [['clock', 'home:clock', 5, 17, 51, 24, 'ring'], ['frame', 'home:frame', 6, 22, 63, 44, 'photo'], ['garland', 'home:garland', 6, 44, 34, 36, 'wiggle'], ['window', 'home:window', 10, 38, 78, 50, 'wiggle'],
    ['aquarium', 'home:aquarium', 14, 34, 52, 80, 'bubbles'], ['tv', 'home:tv', 16, 38, 30, 78, 'tv'], ['fireplace', 'home:fireplace', 22, 46, 60, 76, 'fire']],
  toys: [['balloon', '🎈', 3, 18, 90, 56, 'fly'], ['ball', '⚽', 4, 13, 36, 96, 'jump'], ['bear', '🧸', 5, 18, 24, 95, 'jump'], ['drum', '🥁', 8, 18, 68, 97, 'drum'], ['dino', '🦖', 9, 24, 12, 90, 'roar'],
    ['guitar', '🎸', 10, 22, 92, 92, 'guitar'], ['train', '🚂', 10, 20, 44, 96, 'ride'], ['rocket', '🚀', 12, 24, 80, 74, 'launch'], ['castle', '🏰', 20, 38, 34, 76, 'sparkle']],
  hats: [['bow', 5], ['party', 5], ['cap', 6], ['glasses', 7], ['winter', 8], ['cowboy', 10], ['helmet', 12], ['tophat', 12], ['wizard', 15], ['crown', 25]].map(([id, c]) => [id, 'hat:' + id, c]),
  food: [['apple', '🍎', 1], ['carrot', '🥕', 1], ['leaves', 'home:leaves', 1], ['fish', '🐟', 2], ['bone', 'home:bone', 2], ['honey', '🍯', 2], ['battery', 'home:battery', 2], ['fuel', 'home:fuel', 2], ['icecream', '🍦', 3], ['cake', '🎂', 4]],
  walls: [['stripes', '', 0], ['hearts', '', 8], ['clouds', '', 10], ['jungle', '', 12], ['sea', '', 12], ['space', '', 15]],
};
const CATS = [['furniture', '🛋️'], ['decor', '🖼️'], ['toys', '🧸'], ['hats', '🎩'], ['food', '🍽️'], ['walls', '🎨']];
export const CATALOG = {};
for (const cat in ITEMS) for (const [id, p, price, w, x, y, act] of ITEMS[cat]) CATALOG[id] = { id, cat, p, price, w, x, y, act, wall: ['clock', 'frame', 'garland', 'window'].includes(id), air: ['balloon', 'rocket'].includes(id) };
const FAVOURITE = { giliukas: 'honey', robotas: 'battery', dinozauras: 'leaves', masinyte: 'fuel', suniukas: 'bone', kaciukas: 'fish' };
const FLOOR = 68, FULL = 5, HUNGER = 4 * 3600e3;            // nuo kur prasideda grindys (%), kiek širdelių telpa, kas kiek laiko viena dingsta

function home() {
  const st = store.getState();
  if (!st.home) st.home = { own: ['rug', 'stripes'], at: { rug: [50, 99] }, hat: null, wall: 'stripes', goal: null, frame: 'domantas', food: { t: Date.now(), v: 3 } };
  return st.home;
}
function fullness(h = home()) {
  const gone = Math.floor((Date.now() - h.food.t) / HUNGER);
  if (gone > 0) { h.food.v = Math.max(0, h.food.v - gone); h.food.t += gone * HUNGER; store.save(); }
  return h.food.v;
}
// Svajonė, kuriai taupoma: { item, have, need } arba null
export function goal() {
  const it = CATALOG[store.getState().home?.goal];
  return it ? { item: it, have: Math.min(store.purse(), it.price), need: it.price } : null;
}
export const itemPic = it => (it.cat === 'walls' ? wallCard(it.id) : pic(it.p));
export const goalBar = g => `<span class="goal-bar"><i style="width:${Math.round(100 * g.have / g.need)}%"></i><b>${g.have} / ${g.need}</b></span>`;

export function showHome(app, cat = 'furniture') {
  if (!app.enter('house', 'house', app.hub)) return;
  const { screen } = app, h = home();
  let alive = true, asleep = false;
  const top = el('div', 'world-top'), dream = el('div', 'dream'), hearts = el('div', 'pill hearts'), money = el('div', 'pill stars');
  top.append(button('round home', '<span>⬅</span>', app.back), el('h2', 'world-title', '🏠 Namelis'), dream, hearts, money);
  const room = el('div', 'room'), dusk = el('div', 'dusk'), shop = el('div', 'home-shop'), tabs = el('div', 'shop-tabs'), row = el('div', 'shop-row');
  shop.append(tabs, row);
  screen.append(top, room, shop);
  const me = mascot('ri-me'), nodes = {};
  const off = audio.onSpeaking(on => me.classList.toggle('talking', on));

  // ---------- viršus: sotumas, pinigai, svajonė ----------
  function status() {
    const v = fullness(h);
    hearts.innerHTML = [1, 2, 3, 4, 5].map(i => `<i class="${i <= v ? 'on' : ''}">❤️</i>`).join('');
    money.innerHTML = `⭐ <b>${store.purse()}</b>`;
    dream.innerHTML = '';
    const g = goal();
    if (g) { dream.append(itemPic(g.item)); dream.insertAdjacentHTML('beforeend', goalBar(g)); dream.classList.toggle('ready', g.have >= g.need); }
  }
  tap(dream, () => { const g = goal(); if (!g) return; openTab(g.item.cat); audio.say('hm:' + g.item.id, g.have >= g.need ? 'home:goalok' : 'home:save'); });
  tap(hearts, () => { openTab('food'); audio.say(fullness(h) >= FULL ? 'home:full' : 'home:hungry'); });

  // ---------- kambarys ----------
  const place = (n, x, y, it) => { n.style.left = x + '%'; n.style.top = y + '%'; n.style.zIndex = !it ? 100 + Math.round(y) : it.wall ? 10 : it.id === 'rug' ? 20 : 100 + Math.round(y); };
  function draw() {
    room.innerHTML = '';
    paintRoom(room, h.wall);
    for (const id in h.at) addItem(CATALOG[id]);
    room.append(me, dusk);
    place(me, me._x ?? 50, me._y ?? 90);
  }
  function addItem(it) {
    const n = el('div', 'ri'); n.dataset.id = it.id; n.style.setProperty('--ps', it.w + 'cqmin');
    n.appendChild(pic(it.p));
    if (it.id === 'frame') { const f = el('div', 'ri-photo'); f.appendChild(avatar(h.frame)); n.appendChild(f); }
    place(n, ...h.at[it.id], it);
    draggable(n, it, () => use(it, n), (x, y) => { h.at[it.id] = [x, y]; store.save(); });
    nodes[it.id] = n;
    room.appendChild(n);
    return n;
  }
  function removeItem(id) { nodes[id]?.remove(); delete nodes[id]; delete h.at[id]; store.save(); }

  // Tempiamas daiktas; trumpai palietus – daro savo. Baldai nukrenta ant grindų, paveikslai lieka ant sienos.
  function draggable(n, it, onTap, onDrop) {
    let from = null, moved = false;
    n.addEventListener('pointerdown', e => {
      if (e.button > 0 || from) return;
      from = { x: e.clientX, y: e.clientY, l: parseFloat(n.style.left), t: parseFloat(n.style.top), r: room.getBoundingClientRect() }; moved = false;
      try { n.setPointerCapture(e.pointerId); } catch {}
    });
    n.addEventListener('pointermove', e => {
      if (!from) return;
      const dx = e.clientX - from.x, dy = e.clientY - from.y;
      if (!moved && Math.hypot(dx, dy) < 9) return;
      if (!moved) { moved = true; n.classList.add('drag'); audio.sfx.tap(); }
      place(n, Math.min(97, Math.max(3, from.l + dx / from.r.width * 100)), Math.min(100, Math.max(16, from.t + dy / from.r.height * 100)), it);
    });
    const end = () => {
      if (!from) return;
      from = null;
      if (!moved) return onTap();
      n.classList.remove('drag');
      const x = parseFloat(n.style.left); let y = parseFloat(n.style.top);
      if (it?.wall) y = Math.min(y, 62); else if (!it?.air) y = Math.max(y, FLOOR + 2);
      place(n, x, y, it);
      audio.sfx.snap();
      onDrop(Math.round(x * 10) / 10, Math.round(y * 10) / 10);
    };
    n.addEventListener('pointerup', end); n.addEventListener('pointercancel', end);
  }

  // Palietus daiktą
  function use(it, n) {
    const act = it.act, fx = (cls, ms) => animate(n, cls, ms), S = audio.sfx;
    if (act === 'sleep') return sleep(!asleep);
    if (act === 'light') { room.classList.toggle('night'); S.tap(); }
    else if (act === 'photo') { h.frame = FAMILY_IDS[(FAMILY_IDS.indexOf(h.frame) + 1) % FAMILY_IDS.length]; store.save(); n.querySelector('.ri-photo').replaceChildren(avatar(h.frame)); S.flip(); audio.say(FAMILY[h.frame].say); }
    else if (act === 'ring') { S.bell(); fx('wiggle', 600); }
    else if (act === 'bubbles') { [0, 180, 420].forEach(t => setTimeout(() => alive && S.pop(), t)); fx('wiggle', 600); }
    else if (act === 'tv') { n.classList.toggle('on'); S.robotas(); }
    else if (act === 'fire') { n.classList.toggle('on'); S.flip(); }
    else if (act === 'drum') { ['kick', 'snare', 'kick', 'kick', 'snare'].forEach((d, i) => setTimeout(() => alive && audio.drum(d), i * 170)); fx('hop', 850); }
    else if (act === 'guitar') { [262, 330, 392, 523].forEach((f, i) => setTimeout(() => alive && S.note(f, 0.6), i * 110)); fx('wiggle', 600); }
    else if (act === 'roar') { S.dinozauras(); fx('hop', 850); }
    else if (act === 'ride') { S.masinyte(); fx('ride', 2200); }
    else if (act === 'launch') { S.pop(); setTimeout(() => alive && S.sparkle(), 500); fx('launch', 2200); }
    else if (act === 'fly') { S.sparkle(); fx('launch', 2200); }
    else if (act === 'jump') { S.pop(); fx('hop', 850); }
    else if (act === 'sparkle') { S.sparkle(); burst(n); }
    else if (act === 'bounce') { S.pop(); fx('hop', 850); walk(parseFloat(n.style.left), 96); }
    else { S.tap(); fx('wiggle', 600); }
  }
  function walk(x, y = 90) { me._x = Math.min(95, Math.max(5, x)); me._y = y; place(me, me._x, y); }
  function sleep(on) {
    asleep = on;
    room.classList.toggle('night', on); me.classList.toggle('sleepy', on);
    if (on && h.at.bed) walk(h.at.bed[0], Math.min(100, h.at.bed[1] + 1));
    if (!on) walk(50);
    audio.say(on ? 'home:night' : 'home:morning');
  }
  draggable(me, null, () => {
    if (asleep) return sleep(false);
    audio.sfx[mascotId()](); animate(me, 'hop', 850);
    app.later(() => audio.say(fullness(h) <= 1 ? 'home:hungry' : 'home:hi:' + (1 + rnd(3))), 600);
  }, (x, y) => { me._x = x; me._y = y; });
  const stroll = setInterval(() => { if (!asleep && !me.classList.contains('drag') && Math.random() < 0.5) walk(15 + rnd(70), 88 + rnd(11)); }, 7000);

  // ---------- parduotuvė ----------
  let tab = cat;
  CATS.forEach(([id, icon]) => { const b = button('shop-tab', icon, () => { audio.sfx.tap(); openTab(id); }); b.dataset.cat = id; tabs.appendChild(b); });
  function openTab(id) {
    tab = id;
    tabs.querySelectorAll('.shop-tab').forEach(b => b.classList.toggle('on', b.dataset.cat === id));
    row.innerHTML = '';
    row.className = 'shop-row ' + id;
    for (const it of Object.values(CATALOG).filter(x => x.cat === id)) {
      const own = h.own.includes(it.id), on = it.id in h.at || h.hat === it.id && id === 'hats' || h.wall === it.id && id === 'walls';
      const c = button('shop-card' + (own ? ' own' : store.purse() < it.price ? ' far' : '') + (on ? ' on' : '') + (h.goal === it.id ? ' goal' : ''), itemPic(it), () => choose(it, c));
      c.dataset.id = it.id;
      c.append(el('b', '', own ? (on ? '✔' : '📦') : `⭐ ${it.price}`));
      if (id === 'food' && FAVOURITE[mascotId()] === it.id) c.append(el('i', 'fav', '💛'));
      row.appendChild(c);
    }
  }
  function choose(it, node) {
    if (h.own.includes(it.id)) {
      audio.sfx.flip();
      if (it.cat === 'walls') { h.wall = it.id; draw(); }
      else if (it.cat === 'hats') wear(h.hat === it.id ? null : it.id);
      else if (it.id in h.at) removeItem(it.id);
      else { h.at[it.id] = [it.x, it.y]; animate(addItem(it), 'pop', 400); }
      store.save(); openTab(tab); audio.say('hm:' + it.id);
      return;
    }
    if (it.cat === 'food' && fullness(h) >= FULL) { audio.sfx.tap(); animate(me, 'wiggle', 600); audio.say('home:full'); return; }
    if (store.purse() < it.price) {                                   // dar neužtenka – tampa svajone, kuriai taupoma
      if (it.cat !== 'food') h.goal = it.id;
      store.save(); audio.sfx.bad(); openTab(tab); status(); animate(dream, 'pop', 500);
      audio.say('hm:' + it.id, 'home:save');
      return;
    }
    audio.sfx.tap();
    pay(it, node);
  }

  // Mokėjimas: vaikas pats sudeda tiek žvaigždučių, kiek kainuoja
  function pay(it) {
    const { o, card, close } = overlay('pay');
    o.dataset.price = it.price;
    const what = el('div', 'pay-what'), tray = el('div', 'pay-tray'), sum = el('b', 'pay-sum', '0'), src = el('div', 'pay-src');
    what.append(itemPic(it), el('b', '', `${it.price} ⭐`));
    const coins = it.price <= 5 ? [1] : it.price <= 10 ? [1, 5] : [1, 5, 10];
    const total = () => [...tray.children].reduce((a, c) => a + Number(c.dataset.v), 0);
    const face = v => `<span class="sc v${v}">${'<i>★</i>'.repeat(v)}</span>`;
    const changed = () => { const t = total(); sum.textContent = t; sum.className = 'pay-sum' + (t === it.price ? ' ok' : t > it.price ? ' over' : ''); yes.classList.toggle('ready', t === it.price); };
    coins.forEach(v => {
      const b = button('coin-add', face(v), () => {
        if (total() + v > 60) return;
        const c = button('coin-in', face(v), () => { c.remove(); audio.sfx.flip(); changed(); audio.say('n:' + total()); });
        c.dataset.v = v; tray.appendChild(c);
        const t = total(); audio.sfx.count(Math.min(t, 20)); changed();
        audio.say(t > it.price ? 'home:over' : t <= 50 ? 'n:' + t : null);
      });
      b.dataset.v = v; src.appendChild(b);
    });
    const yes = button('big next', '✔', () => {
      const t = total();
      if (t !== it.price) { audio.sfx.bad(); animate(sum, 'shake', 500); audio.say(t < it.price ? 'home:less' : 'home:over'); return; }
      audio.stop(); close(); bought(it);
    });
    const row2 = el('div', 'reward-buttons');
    row2.append(button('big no', '✕', () => { audio.stop(); close(); }), yes);
    const mid = el('div', 'pay-mid'); mid.append(tray, sum);
    card.append(what, mid, src, row2);
    changed();
    audio.say('hm:' + it.id, 'home:price', 'n:' + it.price);
  }
  function bought(it) {
    store.spend(it.price);
    if (h.goal === it.id) h.goal = null;
    if (it.cat === 'food') { feed(it); return; }
    h.own.push(it.id);
    if (it.cat === 'walls') h.wall = it.id; else if (it.cat !== 'hats') h.at[it.id] = [it.x, it.y];
    store.save(); audio.sfx.tada();
    if (it.price >= 10) confetti(50);
    if (it.cat === 'walls') draw(); else if (it.cat !== 'hats') { const n = addItem(it); animate(n, 'pop', 400); burst(n); }
    openTab(tab); status();
    if (it.cat === 'hats') { wear(it.id); openTab(tab); } else audio.say('home:bought:' + (1 + rnd(2)));
  }
  function wear(id) {
    h.hat = id; store.save();
    me.innerHTML = mascot('', mascotId()).innerHTML;
    animate(me, 'hop', 850);
    if (id) audio.say('home:hat');
  }
  async function feed(it) {
    const fav = FAVOURITE[mascotId()] === it.id;
    fullness(h);
    if (h.food.v >= FULL - 1) h.food.t = Date.now();
    h.food.v = Math.min(FULL, h.food.v + (fav ? 2 : 1));
    store.save(); status(); openTab(tab);
    if (asleep) sleep(false);
    const f = el('div', 'ri food'); f.style.setProperty('--ps', '16cqmin'); f.appendChild(pic(it.p));
    f.style.left = me.style.left; f.style.top = '20%'; f.style.zIndex = 300;
    room.appendChild(f);
    await wait(60);
    f.style.top = parseFloat(me.style.top) - 12 + '%';
    for (let i = 0; i < 3; i++) { await wait(i ? 260 : 620); if (!alive) return; audio.sfx.munch(); animate(me, 'munch', 240); f.style.transform = `translate(-50%, -100%) scale(${0.8 - i * 0.3})`; }
    f.remove(); burst(me);
    audio.say(fav ? 'home:fav' : 'home:yum:' + (1 + rnd(2)));
  }

  screen._cleanup = () => { alive = false; clearInterval(stroll); off(); };
  draw(); openTab(cat); status(); store.save();
  const g = goal();
  app.later(() => audio.say(g && g.have >= g.need ? 'home:goalok' : fullness(h) <= 1 ? 'home:hungry' : 'home:hi:' + (1 + rnd(3))), 350);
}
export const HOME_PHRASES = ['home:goalok', 'home:save', 'home:full', 'home:hungry', 'home:night', 'home:morning', 'home:hi:1', 'home:hi:2', 'home:hi:3', 'home:price', 'home:less', 'home:over', 'home:bought:1', 'home:bought:2', 'home:hat', 'home:fav', 'home:yum:1', 'home:yum:2', ...Object.keys(CATALOG).map(id => 'hm:' + id)];
