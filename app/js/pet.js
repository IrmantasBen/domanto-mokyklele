// Augintinis: vaikas išsirenka kiaušinį, iš jo išsirita gyvūnėlis ir auga nuo kasdienio mokymosi (sužaisti raundai) bei priežiūros.
// Už žvaigždutes perkamas maistas, žaislai, puošmenos ir vietos. Užaugęs jis iškeliauja į sodą, o vaikas augina naują kiaušinį.
// Augintinis niekada nesuserga ir nedingsta: ilgai neaplankytas jis tik būna alkanas ir išsipurvinęs.
// Frazės: petk:<rūšis>, petn:<vardo nr.>, petp:<vieta>, petw:<papuošalas>, pet:* – visa kita; daiktų pavadinimai – hm:* ir w:* iš kitų skilčių.
import * as audio from './audio.js';
import * as store from './store.js';
import { rnd, shuffle, sample } from './data.js';
import { el, button, tap, wait, animate, burst, confetti, overlay } from './ui.js';
import { pic } from './art.js';
import { addPics } from './pics.js';
import { scene } from './story-art.js';
import { payStars } from './pay.js';
import { PETS, PET_IDS, NECK, NEST, petSVG, eggSVG, eyesAt } from './pet-art.js';

const STEPS = [0, 4, 24, 70];                                  // kiek augimo taškų reikia: išsiristi, paaugti, užaugti
const ROUNDS_A_DAY = 6, MAX = 4;                               // kiek raundų per dieną augina; kiek telpa į vieną poreikį
const HOURS = { food: 5, clean: 12, joy: 8 };                  // kas kiek valandų poreikis sumažėja per vieną
const EGG_PRICE = 25;
export const NAMES = ['Pūkas', 'Žaibas', 'Kibirkštis', 'Taškius', 'Burbulas', 'Gintaras', 'Pipiras', 'Saulytė', 'Snaigė', 'Lašiukas', 'Perlas', 'Bitutė'];
const STAGE = ['Kiaušinis', 'Mažylis', 'Paauglys', 'Užaugęs'];

addPics('neck', Object.fromEntries(Object.entries(NECK).map(([k, s]) => [k, `<g transform="translate(50 42) scale(1.35)">${s}</g>`])));
// [id, paveikslėlis, kaina, frazė]
const FOOD = [['apple', '🍎', 1, 'hm:apple'], ['carrot', '🥕', 1, 'hm:carrot'], ['leaves', 'home:leaves', 1, 'hm:leaves'], ['banana', '🍌', 1, 'w:BANANAS'], ['berry', '🍓', 2, 'w:UOGA'], ['fish', '🐟', 2, 'hm:fish'], ['cheese', '🧀', 2, 'w:SŪRIS'], ['cake', '🎂', 4, 'hm:cake']];
const TOYS = [['ball', '⚽', 0, 'hm:ball'], ['balloon', '🎈', 4, 'hm:balloon'], ['bear', '🧸', 6, 'hm:bear'], ['drum', '🥁', 8, 'hm:drum'], ['train', '🚂', 10, 'hm:train'], ['guitar', '🎸', 12, 'hm:guitar'], ['rocket', '🚀', 14, 'hm:rocket']];
const WEAR = [['scarf', 'neck:scarf', 5, 'petw:scarf'], ['bowtie', 'neck:bowtie', 6, 'petw:bowtie'], ['bell', 'neck:bell', 8, 'petw:bell'], ['medal', 'neck:medal', 15, 'petw:medal'],
  ['party', 'hat:party', 5, 'hm:party'], ['cap', 'hat:cap', 6, 'hm:cap'], ['glasses', 'hat:glasses', 7, 'hm:glasses'], ['cowboy', 'hat:cowboy', 10, 'hm:cowboy'], ['crown', 'hat:crown', 25, 'hm:crown']];
const PLACES = [['yard', 0], ['forest', 8], ['beach', 10], ['mountain', 10], ['waterfall', 12], ['clouds', 14], ['night', 14], ['space', 18]];
const CHIRP = { drakonas: 420, feniksas: 980, vezlys: 520, krokodilas: 380, peleda: 620, pingvinas: 760, ilgakaklis: 460, vienaragis: 860 };

// ---------- būsena ----------
const S = () => store.getState();
export const petName = p => (p?.name == null ? 'Mažylis' : NAMES[p.name]);
const stageBy = g => STEPS.filter(s => g >= s).length - 1;
export const petReady = (p = S().pet) => !!p && stageBy(p.g) > p.stage;                 // laikas išsiristi arba paaugti
function dayOf(p) { if (p.day?.d !== store.today()) p.day = { d: store.today(), rounds: 0 }; return p.day; }
function level(p, need) {
  const n = p.needs[need], gone = Math.floor((Date.now() - n.t) / (HOURS[need] * 3600e3));
  if (gone > 0) { n.v = Math.max(0, n.v - gone); n.t += gone * HOURS[need] * 3600e3; }
  return n.v;
}
const wants = p => (!p || !p.stage ? null : level(p, 'food') <= 1 ? 'food' : level(p, 'clean') <= 1 ? 'clean' : level(p, 'joy') <= 1 ? 'joy' : null);

function grow(p) {
  if (p.g >= STEPS[3]) return null;
  const was = petReady(p);
  p.g++;
  const now = !was && petReady(p);
  if (!p.stage) return { html: `🥚 ${now ? 'Kiaušinis juda! Eik pažiūrėti!' : `Kiaušinis šyla: ${Math.min(p.g, STEPS[1])} / ${STEPS[1]}`}`, say: now ? 'pet:note:egg' : null };
  return { html: now ? `🐾 ${petName(p)} paaugo! Eik pažiūrėti!` : `🐾 ${petName(p)} auga <b>+1</b>`, say: now ? 'pet:note:grow' : null };
}
store.onEvent(kind => {
  const p = S().pet;
  if (kind !== 'round' || !p) return null;
  const d = dayOf(p);
  return d.rounds >= ROUNDS_A_DAY ? null : (d.rounds++, grow(p));
});
// Pasirūpinta: poreikis pasipildo, o pirmą kartą per dieną dar ir paaugama
function care(p, need, n) {
  level(p, need);
  const x = p.needs[need], d = dayOf(p);
  if (x.v >= MAX - 1) x.t = Date.now();
  x.v = Math.min(MAX, x.v + n);
  if (!d.care) { d.care = true; store.emit('pet'); }
  if (!d[need]) { d[need] = true; grow(p); }
  store.save();
}

// Veidelis pradžios lange ir knygelėse
export const petFace = p => (p.stage ? petSVG(p.kind, p.color, p.stage, p.wear) : eggSVG(p.kind, p.color, Math.min(3, p.g)));
export function petBadge() {
  const p = S().pet;
  return !p ? '' : petReady(p) ? '❗' : { food: '🍎', clean: '🧽', joy: '⚽' }[wants(p)] || '';
}

// ---------- kiaušinio pasirinkimas ----------
function eggChoice() {
  const st = S();
  if (!st.eggs) {
    const have = st.pets.map(p => p.kind + p.color), all = PET_IDS.flatMap(k => [0, 1, 2].map(c => [k, c]));
    const fresh = shuffle(all.filter(([k, c]) => !have.includes(k + c))), unknown = fresh.filter(([k]) => !st.pets.some(p => p.kind === k));
    st.eggs = [];
    for (const e of [...unknown, ...fresh, ...shuffle(all)]) if (st.eggs.length < 3 && !st.eggs.some(x => x[0] === e[0])) st.eggs.push(e);
    store.save();
  }
  return st.eggs;
}
function showEggs(app) {
  if (!app.enter('pet-screen eggs', 'pet', app.hub)) return;
  const top = el('div', 'world-top'), row = el('div', 'egg-row');
  top.append(button('round home', '<span>⬅</span>', app.back), el('h2', 'world-title', '🥚 Pasirink kiaušinį'));
  if (S().pets.length) top.append(button('pill garden-btn', `🌳 <b>${S().pets.length}</b>`, () => { audio.sfx.flip(); showGarden(app); }));
  eggChoice().forEach(([kind, color], i) => {
    const b = button('egg-card', `<div class="egg-pic">${eggSVG(kind, color)}</div><div class="nest">${NEST}</div>`, () => {
      S().pet = { kind, color, name: null, stage: 0, g: 0, needs: Object.fromEntries(Object.entries({ food: 2, clean: 3, joy: 2 }).map(([k, v]) => [k, { t: Date.now(), v }])), own: [], wear: {}, place: 'yard', born: store.today(), day: null };
      S().eggs = null; store.save();
      audio.sfx.tada(); burst(b);
      app.later(() => showPet(app), 700);
    });
    b.dataset.kind = kind; b.style.animationDelay = i * 0.12 + 's';
    row.appendChild(b);
  });
  app.screen.append(top, row);
  audio.say('pet:egg:pick');
}

// ---------- augintinio langas ----------
export function showPet(app, openTab) {
  const p = S().pet;
  if (!p) { showEggs(app); return; }
  if (!app.enter('pet-screen', 'pet', app.hub)) return;
  const { screen } = app;
  let alive = true, busy = false, tab = null;
  const top = el('div', 'world-top'), title = el('h2', 'world-title'), growth = el('div', 'pill growth'), needs = el('div', 'pet-needs'), money = el('div', 'pill stars');
  top.append(button('round home', '<span>⬅</span>', app.back), title, growth, needs, money);
  const yard = el('div', 'pet-yard'), me = el('div', 'pet-me'), bubble = el('div', 'bubble pet-bubble'), shop = el('div', 'home-shop pet-shop');
  screen.append(top, yard, shop);
  const off = audio.onSpeaking(on => me.classList.toggle('talking', on));
  screen._cleanup = () => { alive = false; off(); };
  audio.setCaptionElement(bubble);

  function status() {
    title.textContent = p.stage ? petName(p) : 'Kiaušinis';
    const a = STEPS[p.stage], b = STEPS[p.stage + 1], have = b ? Math.min(p.g, b) - a : 1, need = b ? b - a : 1;
    growth.innerHTML = b ? `<span>${['🥚', '🐣', '🐾'][p.stage]}</span><span class="goal-bar"><i style="width:${Math.round(100 * have / need)}%"></i><b>${have} / ${need}</b></span><span>${['🐣', '🐾', '👑'][p.stage]}</span>` : '<span>👑</span><b>Užaugo!</b>';
    money.innerHTML = `⭐ <b>${store.purse()}</b>`;
    needs.hidden = !p.stage;
    needs.innerHTML = '';
    if (p.stage) for (const [id, icon, t] of [['food', '🍎', 'food'], ['clean', '🧽', 'wash'], ['joy', '⚽', 'toys']]) {
      const v = level(p, id), n = button('need' + (v <= 1 ? ' low' : ''), `<span>${icon}</span><i>${'<u></u>'.repeat(v)}</i>`, () => { audio.sfx.tap(); open(t); });
      n.dataset.need = id; n.dataset.v = v; needs.appendChild(n);
    }
  }
  function draw() {
    yard.innerHTML = scene(p.place);
    me.className = 'pet-me s' + p.stage;
    me.innerHTML = p.stage ? petSVG(p.kind, p.color, p.stage, p.wear) : `<div class="nest back">${NEST}</div>${eggSVG(p.kind, p.color, Math.min(3, p.g))}`;
    yard.append(me, bubble);
    dirt();
  }
  // Purvo dėmės ant augintinio: kuo seniau maudytas, tuo jų daugiau
  function dirt() {
    me.querySelectorAll('.dirt').forEach(n => n.remove());
    if (!p.stage) return;
    const n = (MAX - level(p, 'clean')) * 2;
    [[42, 78], [60, 70], [38, 58], [62, 86], [52, 64], [44, 90], [64, 56], [50, 82]].slice(0, n).forEach(([x, y]) => { const s = el('i', 'dirt'); s.style.left = x + '%'; s.style.top = y + '%'; s._left = 1; me.appendChild(s); });
  }
  const chirp = () => audio.sfx.chirp(CHIRP[p.kind] * [1, 1.35, 1.1, 0.8][p.stage]);
  function talk() {
    const w = wants(p);
    audio.say(w ? { food: 'pet:hungry', clean: 'pet:dirty', joy: 'pet:bored' }[w] : p.stage === 3 && Math.random() < 0.4 ? 'pet:adult' : 'pet:hi:' + (1 + rnd(3)));
  }
  tap(me, () => {
    if (busy) return;
    if (!p.stage) {
      if (petReady(p)) return hatch();
      audio.sfx.crack(); animate(me, 'egg-shake', 700);
      app.later(() => audio.say(p.g >= 2 ? 'pet:egg:warm' : 'pet:egg:hi'), 400);
      return;
    }
    if (tab === 'wash' && me.querySelector('.dirt')) return;
    chirp(); animate(me, 'pet-hop', 800); app.later(talk, 450);
  });

  // ---------- išsiritimas, augimas, vardas ----------
  async function hatch() {
    busy = true; audio.stop(); shop.innerHTML = '';
    for (let i = 0; i < 3; i++) { me.innerHTML = `<div class="nest back">${NEST}</div>${eggSVG(p.kind, p.color, i + 1)}`; audio.sfx.crack(); animate(me, 'egg-shake', 650); await wait(750); if (!alive) return; }
    p.stage = 1; store.save();
    evolve();
    await audio.say('pet:hatched');
    if (alive) askName();
  }
  function evolve() {
    yard.appendChild(el('div', 'flash'));
    audio.sfx.tada(); confetti();
    draw(); status(); animate(me, 'pet-born', 900);
    yard.appendChild(el('div', 'flash')); setTimeout(() => yard.querySelectorAll('.flash').forEach(n => n.remove()), 900);
    app.later(chirp, 500);
  }
  function askName() {
    const { o, card, close } = overlay('pet-name'), row = el('div', 'name-row');
    let pick = null;
    const face = el('div', 'name-pet', petSVG(p.kind, p.color, 1));
    const ok = button('big next', '✔', () => {
      if (pick == null) { audio.sfx.bad(); animate(row, 'shake', 500); return; }
      p.name = pick; store.save(); close(); busy = false;
      audio.sfx.sparkle(); status(); open('food'); animate(me, 'pet-hop', 800); audio.say('petn:' + pick, 'pet:named');
    });
    const used = S().pets.map(x => x.name);
    sample(NAMES.map((_, i) => i).filter(i => !used.includes(i)).concat(used.length > 8 ? used : []), 6).forEach(i => {
      const b = button('name-card', `<b>${NAMES[i]}</b>`, () => { pick = i; row.querySelectorAll('.on').forEach(x => x.classList.remove('on')); b.classList.add('on'); ok.classList.add('ready'); audio.say('petn:' + i); });
      b.dataset.i = i; row.appendChild(b);
    });
    card.append(face, el('div', 'reward-label', 'Koks jo vardas?'), row, ok);
    // uždarius planšetės „atgal“ mygtuku vardo bus paklausta kitą kartą
    new MutationObserver((_, obs) => { if (!o.isConnected) { obs.disconnect(); if (p.name == null && alive) { busy = false; open('food'); } } }).observe(document.body, { childList: true });
  }

  // ---------- skirtukai ----------
  const TABS = [['food', '🍎'], ['wash', '🛁'], ['toys', '⚽'], ['wear', '🎀'], ['places', '🏞️'], ['garden', '🌳']];
  const own = (cat, id) => p.own.includes(cat + ':' + id);
  const row = el('div', 'shop-row'), tabs = el('div', 'shop-tabs');
  function open(id) {
    if (!p.stage) { eggShop(); return; }
    if (id === 'garden') { showGarden(app); return; }
    tab = id;
    if (!tabs.isConnected) {
      shop.innerHTML = ''; tabs.innerHTML = '';
      TABS.forEach(([t, icon]) => { const b = button('shop-tab', icon, () => { audio.sfx.tap(); open(t); if (t === 'wash') audio.say(me.querySelector('.dirt') ? 'pet:wash' : 'pet:isclean'); }); b.dataset.cat = t; tabs.appendChild(b); });
      shop.append(tabs, row);
    }
    tabs.querySelectorAll('.shop-tab').forEach(b => { b.classList.toggle('on', b.dataset.cat === id); b.classList.toggle('ready', b.dataset.cat === 'garden' && p.stage === 3); });
    yard.classList.toggle('washing', id === 'wash');
    row.innerHTML = ''; row.className = 'shop-row ' + id;
    const card = (cat, itemId, node, price, has, on, fn, fav) => {
      const c = button('shop-card' + (has ? ' own' : store.purse() < price ? ' far' : '') + (on ? ' on' : ''), node, () => fn(c));
      c.dataset.id = itemId; c.append(el('b', '', has ? (on ? '✔' : cat === 'toys' ? '▶' : '📦') : `⭐ ${price}`)); if (fav) c.append(el('i', 'fav', '💛'));
      row.appendChild(c);
    };
    if (id === 'food') FOOD.forEach(f => card('food', f[0], pic(f[1]), f[2], false, false, () => buy(f, () => feed(f)), PETS[p.kind].food === f[0]));
    if (id === 'toys') TOYS.forEach(t => { const has = !t[2] || own('toys', t[0]); card('toys', t[0], pic(t[1]), t[2], has, false, () => (has ? play(t) : buy(t, () => { p.own.push('toys:' + t[0]); open(id); play(t); }))); });
    if (id === 'wear') WEAR.forEach(w => { const has = own('wear', w[0]), slot = w[1].split(':')[0], on = p.wear[slot] === w[0]; card('wear', w[0], pic(w[1]), w[2], has, on, () => (has ? dress(w, !on) : buy(w, () => { p.own.push('wear:' + w[0]); dress(w, true); }))); });
    if (id === 'places') PLACES.forEach(([b, price]) => { const has = !price || own('places', b); card('places', b, el('div', 'pic place', scene(b)), price, has, p.place === b, () => (has ? move(b) : buy([b, null, price, 'petp:' + b], () => { p.own.push('places:' + b); move(b); }, el('div', 'pic place', scene(b))))); });
    if (id === 'wash') row.append(el('div', 'wash-tip', '<span>🧽</span><b>Trink kempine, kol dėmės dings!</b>'));
  }
  function eggShop() {
    tab = null;
    const left = Math.max(0, STEPS[1] - p.g);
    shop.innerHTML = '';
    shop.append(el('div', 'egg-warm', Array.from({ length: STEPS[1] }, (_, i) => `<i class="${i < p.g ? 'on' : ''}">☀️</i>`).join('')));
    if (left) shop.append(button('egg-go', '<span>🎮</span><b>Žaisk ir sušildyk!</b>', () => { audio.sfx.tap(); app.hub(); }));
    me.classList.toggle('wobble', !left);
  }
  function buy([, p1, price, say], done, node) {
    if (tab === 'food' && level(p, 'food') >= MAX) { audio.sfx.tap(); animate(me, 'pet-no', 600); audio.say('pet:full'); return; }
    if (store.purse() < price) { audio.sfx.bad(); audio.say(say, 'pet:poor'); return; }
    const paid = () => { store.spend(price); status(); done(); };
    if (price === 1) { audio.sfx.count(1); audio.say(say); paid(); return; }              // vienos žvaigždutės skaičiuoti nereikia
    audio.sfx.tap();
    payStars({ node: node || pic(p1), price, say: [say], onPaid: paid });
  }

  // ---------- priežiūra ----------
  async function feed([id, picture]) {
    const fav = PETS[p.kind].food === id;
    busy = true;
    const f = el('div', 'pet-food'); f.appendChild(pic(picture)); me.appendChild(f);
    await wait(40); if (!alive) return;
    f.style.top = 100 * eyesAt(p.kind, p.stage) + 8 + '%';
    for (let i = 0; i < 3; i++) { await wait(i ? 270 : 620); if (!alive) return; audio.sfx.munch(); animate(me, 'pet-munch', 240); f.style.setProperty('--k', 0.75 - i * 0.3); }
    f.remove(); busy = false;
    care(p, 'food', fav ? 2 : 1);
    burst(me); after(fav ? 'pet:fav' : 'pet:yum');
  }
  function after(say) {
    status(); if (tab) open(tab);
    if (petReady(p)) { app.later(growUp, 900); return; }
    audio.say(say);
  }
  let rubbed = 0;
  yard.addEventListener('pointermove', rub); yard.addEventListener('pointerdown', rub);
  function rub(e) {
    if (tab !== 'wash' || busy || (e.type === 'pointermove' && !e.buttons && e.pointerType === 'mouse')) return;
    const r = me.getBoundingClientRect(), near = r.width * 0.12;
    let hit = false;
    for (const s of me.querySelectorAll('.dirt')) {
      const q = s.getBoundingClientRect();
      if (Math.hypot(q.left + q.width / 2 - e.clientX, q.top + q.height / 2 - e.clientY) > near) continue;
      hit = true; s._left -= 0.12; s.style.opacity = Math.max(0, s._left); if (s._left <= 0) s.remove();
    }
    const now = performance.now();
    if ((hit || me.contains(e.target)) && now - rubbed > 110) { rubbed = now; if (hit) audio.sfx.scrub(); foam(e); }
    if (hit && !me.querySelector('.dirt')) { audio.sfx.splash(); animate(me, 'pet-hop', 800); care(p, 'clean', MAX); app.later(() => { burst(me); after('pet:clean'); }, 500); }
  }
  function foam(e) {
    const r = yard.getBoundingClientRect(), b = el('i', 'foam');
    b.style.left = e.clientX - r.left + (Math.random() - 0.5) * 30 + 'px'; b.style.top = e.clientY - r.top + (Math.random() - 0.5) * 30 + 'px'; b.style.setProperty('--k', 0.6 + Math.random());
    yard.appendChild(b); setTimeout(() => b.remove(), 1100);
  }
  async function play([id, picture]) {
    if (busy) return;
    busy = true; audio.stop();
    const t = el('div', 'pet-toy toy-' + id); t.appendChild(pic(picture)); yard.appendChild(t);
    ({ ball: () => audio.sfx.pop(), balloon: () => audio.sfx.sparkle(), bear: chirp, drum: () => ['kick', 'snare', 'kick', 'kick', 'snare'].forEach((d, i) => setTimeout(() => alive && audio.drum(d), i * 190)), train: () => audio.sfx.masinyte(), guitar: () => [262, 330, 392, 523].forEach((f, i) => setTimeout(() => alive && audio.sfx.note(f, 0.6), i * 130)), rocket: () => audio.sfx.splash() })[id]();
    animate(me, 'pet-jump', 1800);
    await wait(900); if (!alive) return;
    chirp(); await wait(1000); if (!alive) return;
    t.remove(); busy = false;
    const full = level(p, 'joy') >= MAX;
    care(p, 'joy', id === 'ball' ? 1 : 2);
    if (!full) burst(me);
    after('pet:fun');
  }
  function dress(w, on) {
    p.wear[w[1].split(':')[0]] = on ? w[0] : null; store.save();
    draw(); open('wear'); animate(me, 'pet-hop', 800); audio.sfx.flip(); audio.say(w[3], on ? 'pet:pretty' : null);
  }
  function move(b) { p.place = b; store.save(); audio.sfx.flip(); draw(); open('places'); audio.say('petp:' + b, 'pet:place'); }
  function growUp() {
    if (!petReady(p) || !p.stage) return;
    busy = true; audio.stop();
    animate(me, 'pet-jump', 1800);
    app.later(() => { p.stage++; store.save(); evolve(); if (tab) open(tab); busy = false; audio.say('pet:grow:' + p.stage); }, 900);
  }

  // ---------- pradžia ----------
  dayOf(p); draw(); status(); store.save();
  const w = wants(p);
  open(openTab || { clean: 'wash', joy: 'toys' }[w] || 'food');
  if (!p.stage) { app.later(() => audio.say(petReady(p) ? 'pet:egg:ready' : p.g >= 2 ? 'pet:egg:warm' : 'pet:egg:hi'), 350); return; }
  if (p.name == null) { busy = true; app.later(() => { askName(); audio.say('pet:hatched'); }, 400); return; }
  if (petReady(p)) { app.later(growUp, 700); return; }
  app.later(() => { chirp(); app.later(talk, 450); }, 300);
}

// ---------- sodas: užaugę augintiniai ir visa kolekcija ----------
export function showGarden(app) {
  if (!app.enter('pet-screen garden', 'pet', () => showPet(app))) return;
  const st = S(), p = st.pet, top = el('div', 'world-top'), yard = el('div', 'pet-yard', scene('park')), strip = el('div', 'garden-strip');
  const kinds = new Set(st.pets.map(x => x.kind + x.color));
  top.append(button('round home', '<span>⬅</span>', app.back), el('h2', 'world-title', '🌳 Augintinių sodas'), el('div', 'pill', `🐾 <b>${kinds.size} / ${PET_IDS.length * 3}</b>`), el('div', 'pill stars', `⭐ <b>${store.purse()}</b>`));
  // keliomis eilėmis: tolimesni mažesni
  const show = st.pets.slice(-12), back = show.length > 5 ? Math.ceil(show.length / 2) : 0;
  show.forEach((x, i) => {
    const far = i < back, k = far ? i : i - back, b = el('div', 'garden-pet' + (far ? ' far' : ''), petSVG(x.kind, x.color, 3, x.wear));
    b.style.left = 100 * (!back ? (k + 0.5) / show.length : show.length % 2 ? (k + (far ? 0.5 : 1)) / back : (k + (far ? 0.35 : 0.75)) / back) + '%'; b.style.animationDelay = i * 0.08 + 's';
    b.appendChild(el('b', '', petName(x)));
    tap(b, () => { audio.sfx.chirp(CHIRP[x.kind] * 0.8); animate(b, 'garden-hop', 800); app.later(() => audio.say(x.name == null ? 'petk:' + x.kind : 'petn:' + x.name), 400); });
    yard.appendChild(b);
  });
  if (!show.length) yard.appendChild(el('div', 'garden-empty', '🌱'));
  PET_IDS.forEach(k => {
    const got = [0, 1, 2].filter(c => kinds.has(k + c)), c = button('garden-card' + (got.length ? '' : ' unknown'), petSVG(k, got[0] ?? 0, 3), () => { if (got.length) { audio.sfx.chirp(CHIRP[k]); audio.say('petk:' + k); } else { audio.sfx.flip(); animate(c, 'shake', 500); } });
    c.dataset.kind = k;
    c.append(el('span', 'garden-dots', [0, 1, 2].map(i => `<i style="background:${got.includes(i) ? PETS[k].colors[i].m : '#D5DBE8'}"></i>`).join('')));
    strip.appendChild(c);
  });
  if (p) {
    const grown = p.stage === 3;
    const b = button('garden-new' + (grown ? ' ready' : ''), `<div>${petFace(p)}</div><b>${grown ? 'Į sodą!' : `${STAGE[p.stage]}`}</b><span>${grown ? `🥚 ${EGG_PRICE} ⭐` : '👑 dar auga'}</span>`, () => {
      if (!grown) { audio.sfx.bad(); audio.say('pet:notyet'); return; }
      if (store.purse() < EGG_PRICE) { audio.sfx.bad(); audio.say('pet:poor'); return; }
      audio.sfx.tap();
      payStars({ node: el('div', 'pic egg-pay', eggSVG('vienaragis', 0)), price: EGG_PRICE, say: ['pet:newegg'], onPaid: release });
    });
    strip.prepend(b);
  }
  app.screen.append(top, yard, strip);
  audio.setCaptionElement(null);
  audio.say(show.length ? 'pet:garden' : 'pet:garden:empty');

  function release() {
    store.spend(EGG_PRICE);
    st.pets.push({ kind: p.kind, color: p.color, name: p.name, wear: p.wear, day: store.today() });
    st.pet = null; st.eggs = null; store.save();
    showGarden(app); audio.sfx.tada(); confetti();
    audio.say('pet:release');
    app.later(() => showEggs(app), 4200);
  }
}

export const PET_PHRASES = ['pet:egg:pick', 'pet:egg:hi', 'pet:egg:warm', 'pet:egg:ready', 'pet:note:egg', 'pet:note:grow', 'pet:hatched', 'pet:named', 'pet:grow:2', 'pet:grow:3', 'pet:hi:1', 'pet:hi:2', 'pet:hi:3', 'pet:hungry', 'pet:dirty', 'pet:bored',
  'pet:full', 'pet:yum', 'pet:fav', 'pet:clean', 'pet:isclean', 'pet:wash', 'pet:fun', 'pet:pretty', 'pet:place', 'pet:poor', 'pet:adult', 'pet:release', 'pet:newegg', 'pet:notyet', 'pet:garden', 'pet:garden:empty',
  ...PET_IDS.map(k => 'petk:' + k), ...NAMES.map((_, i) => 'petn:' + i), ...PLACES.map(x => 'petp:' + x[0]), ...[...FOOD, ...TOYS, ...WEAR].map(x => x[3])];
