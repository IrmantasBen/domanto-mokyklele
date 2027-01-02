// Augintinis: vaikas išsirenka kiaušinį, iš jo išsirita gyvūnėlis ir auga nuo kasdienio mokymosi (sužaisti raundai) bei priežiūros.
// Už žvaigždutes perkamas maistas, žaislai, puošmenos ir vietos. Užaugęs jis iškeliauja į sodą, o vaikas augina naują kiaušinį.
// Kasdien jis iškrečia kelias išdaigas (js/pet-mess.js), kurias vaikas sutvarko už kelias žvaigždutes, o to paties maisto du kartus iš eilės nevalgo.
// Augintinis niekada nesuserga ir nedingsta: ilgai neaplankytas jis tik būna alkanas ir išsipurvinęs, o neišvalyta išdaiga tiesiog palaukia.
// Frazės: petk:<rūšis>, petn:<vardo nr.>, petp:<vieta>, petw:<papuošalas>, pet:* – visa kita; daiktų pavadinimai – hm:* ir w:* iš kitų skilčių.
import * as audio from './audio.js';
import * as store from './store.js';
import { rnd, shuffle, sample } from './data.js';
import { el, button, tap, wait, animate, burst, confetti, overlay } from './ui.js';
import { pic } from './art.js';
import { addPics } from './pics.js';
import { scene } from './story-art.js';
import { payStars, dear } from './pay.js';
import { PETS, PET_IDS, NECK, NEST, SKINS, skinPic, petSVG, eggSVG, eyesAt, bodyDims } from './pet-art.js';
import { MESS, MESS_LEVELS, MESS_PHRASES, messNodes, trouble, countRound, solved, level2, messPic } from './pet-mess.js';
import { TRICKS, TRICK_PHRASES, PARTY_PRICE, perform, showAll, party } from './pet-tricks.js';
import { TRIPS, TRIP_IDS, TRIP_PHRASES, TRIP_PRICE, TRIP_ROUNDS, postcard, cards, cardCount, tripRounds, tripBack, startTrip, endTrip } from './pet-trips.js';

const STEPS = [0, 4, 24, 70];                                  // kiek augimo taškų reikia: išsiristi, paaugti, užaugti
const ROUNDS_A_DAY = 6, MAX = 4;                               // kiek raundų per dieną augina; kiek telpa į vieną poreikį
const HOURS = { food: 5, clean: 12, joy: 8 };                  // kas kiek valandų poreikis sumažėja per vieną
const EGG_PRICE = 25, EGGS = 6;                                // EGGS – iš kiek kiaušinių renkamasi
const NEST_PRICES = [30, 45];                                  // papildomi lizdai: iš viso galima auginti tris augintinius kartu
export const NAMES = ['Pūkas', 'Žaibas', 'Kibirkštis', 'Taškius', 'Burbulas', 'Gintaras', 'Pipiras', 'Saulytė', 'Snaigė', 'Lašiukas', 'Perlas', 'Bitutė'];
const STAGE = ['Kiaušinis', 'Mažylis', 'Paauglys', 'Užaugęs'];

addPics('skin', Object.fromEntries(SKINS.map(k => [k, skinPic(k)])));
addPics('neck', Object.fromEntries(Object.entries(NECK).map(([k, s]) => [k, `<g transform="translate(50 42) scale(1.35)">${s}</g>`])));
// [id, paveikslėlis, kaina, frazė]
const FOOD = [['apple', '🍎', 1, 'hm:apple'], ['carrot', '🥕', 1, 'hm:carrot'], ['leaves', 'home:leaves', 1, 'hm:leaves'], ['banana', '🍌', 1, 'w:BANANAS'], ['berry', '🍓', 2, 'w:UOGA'], ['fish', '🐟', 2, 'hm:fish'], ['cheese', '🧀', 2, 'w:SŪRIS'], ['cake', '🎂', 4, 'hm:cake'],
  ['honey', '🍯', 2, 'petf:honey'], ['melon', '🍉', 3, 'petf:melon'], ['pancakes', '🥞', 3, 'petf:pancakes'], ['pizza', '🍕', 3, 'petf:pizza'], ['icecream', '🍦', 3, 'petf:icecream']];
const TOYS = [['ball', '⚽', 0, 'hm:ball'], ['balloon', '🎈', 4, 'hm:balloon'], ['bear', '🧸', 6, 'hm:bear'], ['drum', '🥁', 8, 'hm:drum'], ['train', '🚂', 10, 'hm:train'], ['guitar', '🎸', 12, 'hm:guitar'], ['rocket', '🚀', 14, 'hm:rocket'],
  ['bubbles', 'mess:foam', 5, 'pett:bubbles'], ['trumpet', '🎺', 9, 'pett:trumpet'], ['skate', '🛹', 13, 'pett:skate'], ['car', '🏎️', 16, 'pett:car']];
const WEAR = [['scarf', 'neck:scarf', 5, 'petw:scarf'], ['bowtie', 'neck:bowtie', 6, 'petw:bowtie'], ['bell', 'neck:bell', 8, 'petw:bell'], ['medal', 'neck:medal', 15, 'petw:medal'],
  ['party', 'hat:party', 5, 'hm:party'], ['cap', 'hat:cap', 6, 'hm:cap'], ['glasses', 'hat:glasses', 7, 'hm:glasses'], ['cowboy', 'hat:cowboy', 10, 'hm:cowboy'], ['crown', 'hat:crown', 25, 'hm:crown'],
  ...[['dots', 6], ['stripes', 7], ['hearts', 8], ['stars', 9], ['flowers', 11], ['rainbow', 15]].map(([id, price]) => [id, 'skin:' + id, price, 'petw:' + id])];
const PLACES = [['yard', 0], ['forest', 8], ['beach', 10], ['mountain', 10], ['waterfall', 12], ['clouds', 14], ['night', 14], ['space', 18]];
for (const list of [TOYS, WEAR]) for (const x of list) x[2] = dear(x[2]);
for (const x of PLACES) x[1] = dear(x[1]);
const CHIRP = { drakonas: 420, feniksas: 980, vezlys: 520, krokodilas: 380, peleda: 620, pingvinas: 760, ilgakaklis: 460, vienaragis: 860, dramblys: 300, lape: 900, zuikis: 1040, panda: 480, kate: 940, astuonkojis: 560, ateivis: 1180, liutas: 340 };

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
  if (kind !== 'round') return null;
  const back = [];                                              // kiti augintiniai neauga, bet jų kelionės tęsiasi
  for (const o of S().others) if (o.trip) { const was = tripBack(o); o.trip.r++; if (!was && tripBack(o)) back.push({ html: `💌 ${petName(o)} grįžo iš kelionės!`, say: 'pet:note:back' }); }
  const own = p ? ownNotes(p) : null;
  return own || back.length ? [...(own || []), ...back] : null;
});
function ownNotes(p) {
  if (p.trip) {                                                 // keliauja: raundai artina grįžimą
    const was = tripBack(p); p.trip.r++;
    if (!was && tripBack(p)) return [{ html: `💌 ${petName(p)} grįžo iš kelionės!`, say: 'pet:note:back' }];
    return was ? null : [{ html: `🧳 ${petName(p)} keliauja: ${tripRounds(p)} / ${TRIP_ROUNDS}` }];
  }
  const d = dayOf(p), prank = countRound(p) ? { html: `${MESS[p.mess.now.id].icon} ${petName(p)} iškrėtė išdaigą! Eik pažiūrėti!`, say: 'pet:note:mess' } : null;
  return [d.rounds >= ROUNDS_A_DAY ? null : (d.rounds++, grow(p)), prank].filter(Boolean);
}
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
  if (p?.trip) return tripBack(p) ? '💌' : '🧳';
  const m = petReady(p) ? null : trouble(p);
  return !p ? '' : petReady(p) ? '❗' : m ? MESS[m.id].icon : { food: '🍎', clean: '🧽', joy: '⚽' }[wants(p)] || '';
}

// ---------- keli lizdai ----------
// Kol žaidžiama su vienu augintiniu, kitų laikas stovi: jie nealksta, nesipurvina ir nekrečia išdaigų (tik kelionės tęsiasi)
function park(p) { p.off = Date.now(); return p; }
function wake(p) {
  const gone = Math.max(0, Date.now() - (p.off || Date.now()));
  if (!p.trip) { for (const k in p.needs) p.needs[k].t += gone; if (p.mess) p.mess.at += gone; }        // keliavusio laikrodžius pataiso endTrip
  delete p.off; return p;
}
function swapTo(app, i) {
  const st = S(), o = st.others[i], was = st.pet; if (!o) return;
  if (was) st.others[i] = park(was); else st.others.splice(i, 1);
  st.pet = wake(o); store.save();
  audio.sfx.flip(); showPet(app, null, true);
}
// Lizdų juostelė kiemo kampe: kiti augintiniai ir „dar vienas lizdas“
function nestBar(app) {
  const st = S(), box = el('div', 'nest-bar'), n = st.others.length;
  st.others.forEach((o, i) => {
    const m = o.trip ? (tripBack(o) ? '💌' : '🧳') : petReady(o) ? '❗' : '', b = button('nest-pet', petFace(o), () => swapTo(app, i));
    if (m) b.append(el('i', '', m)); b.dataset.i = i; box.appendChild(b);
  });
  if (st.pet && n < NEST_PRICES.length) {
    const price = n < st.nests ? 0 : NEST_PRICES[st.nests];
    const b = button('nest-add' + (store.purse() < price ? ' far' : ''), `<span>🥚</span><b>${price ? `+ ⭐ ${price}` : '+'}</b>`, () => {
      const wait = [st.pet, ...st.others].some(x => !x.stage);
      if (wait) { audio.sfx.bad(); animate(b, 'shake', 500); audio.say('pet:nest:wait'); return; }
      if (store.purse() < price) { audio.sfx.bad(); animate(b, 'shake', 500); audio.say('pet:nest', 'pet:poor'); return; }
      const go = () => { st.others.push(park(st.pet)); st.pet = null; store.save(); audio.sfx.tada(); showEggs(app, 'pet:nest:hi'); };
      audio.sfx.tap();
      if (!price) { go(); return; }
      payStars({ node: el('div', 'pic egg-pay', eggSVG('dramblys', 0)), price, say: ['pet:nest'], onPaid() { store.spend(price); st.nests++; go(); } });
    });
    box.appendChild(b);
  }
  return box;
}

// ---------- kiaušinio pasirinkimas ----------
function eggChoice() {
  const st = S();
  if (!st.eggs || st.eggs.length < EGGS) {
    const have = [...st.pets, ...st.others].map(p => p.kind + p.color), all = PET_IDS.flatMap(k => [0, 1, 2].map(c => [k, c]));
    const fresh = shuffle(all.filter(([k, c]) => !have.includes(k + c))), unknown = fresh.filter(([k]) => !have.some(h => h.startsWith(k)));
    st.eggs ||= [];
    for (const e of [...unknown, ...fresh, ...shuffle(all)]) if (st.eggs.length < EGGS && !st.eggs.some(x => x[0] === e[0])) st.eggs.push(e);
    store.save();
  }
  return st.eggs;
}
function showEggs(app, say = 'pet:egg:pick') {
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
  // kiti kiaušiniai: vėl iš visų rūšių, tik ne tie patys
  const more = button('egg-more', `<span>🔄</span><b>Kiti kiaušiniai</b><small>${PET_IDS.length} rūšių po 3 spalvas</small>`, () => {
    const was = S().eggs.map(x => x[0]); S().eggs = shuffle(PET_IDS.filter(k => !was.includes(k))).slice(0, EGGS).map(k => [k, rnd(3)]); store.save();
    audio.sfx.flip(); showEggs(app, null);
  });
  app.screen.append(top, row, more);
  if (S().others.length) app.screen.append(nestBar(app));
  if (say) audio.say(say);
}

// ---------- augintinio langas ----------
export function showPet(app, openTab, hello) {
  const p = S().pet;
  if (!p) { showEggs(app); return; }
  if (!app.enter('pet-screen', 'pet', app.hub)) return;
  const { screen } = app;
  let alive = true, busy = false, tab = null, rubbed = 0, mess = null, parts = [];       // mess – dabartinė išdaiga, parts – kas dar neišvalyta
  const top = el('div', 'world-top'), title = el('h2', 'world-title'), growth = el('div', 'pill growth'), needs = el('div', 'pet-needs'), money = el('div', 'pill stars');
  top.append(button('round home', '<span>⬅</span>', app.back), title, growth, needs, money);
  const yard = el('div', 'pet-yard'), me = el('div', 'pet-me'), bubble = el('div', 'bubble pet-bubble'), shop = el('div', 'home-shop pet-shop');
  screen.append(top, yard, shop);
  if (p.trip && !tripBack(p)) { away(); return; }
  const off = audio.onSpeaking(on => me.classList.toggle('talking', on));
  screen._cleanup = () => { alive = false; off(); };
  audio.setCaptionElement(bubble);

  // Išvykęs: tuščias kiemas su lagaminu ir kiek dar liko laukti
  function away() {
    const n = tripRounds(p), sign = button('trip-sign', `<span>🧳</span><b>${petName(p)} keliauja</b><span class="trip-dots">${Array.from({ length: TRIP_ROUNDS }, (_, i) => `<i class="${i < n ? 'on' : ''}">🐾</i>`).join('')}</span>`, () => { audio.sfx.tap(); audio.say('pet:away'); });
    title.textContent = petName(p); growth.remove(); needs.remove(); money.innerHTML = `⭐ <b>${store.purse()}</b>`;
    yard.innerHTML = scene(p.place); yard.append(sign, bubble, nestBar(app)); audio.setCaptionElement(bubble);
    shop.classList.add('gone'); shop.append(tripCards(), button('egg-go', '<span>🎮</span><b>Žaisk ir jis grįš!</b>', () => { audio.sfx.tap(); app.hub(); }));
    app.later(() => audio.say('pet:away'), 350);
  }
  function tripCards() {
    const box = el('div', 'trip-cards');
    TRIP_IDS.forEach(id => {
      const has = cards()[id], b = button('trip-card' + (has ? '' : ' unknown'), has ? postcard(id) : '❓', () => { if (has) showCard(id); else { audio.sfx.flip(); animate(b, 'shake', 500); audio.say('pet:trip:unknown'); } });
      b.dataset.id = id; box.appendChild(b);
    });
    return box;
  }
  // Atvirukas: vaizdas, augintinis, suvenyras ir ką jis papasakoja
  function showCard(id, fresh, done) {
    const { card, close } = overlay('postcard'), view = el('div', 'pc', postcard(id, petSVG(p.kind, p.color, p.stage, p.wear)));
    view.append(el('b', 'pc-name', TRIPS[id][0]), el('span', 'pc-gift', TRIPS[id][1]));
    card.append(view, button('big next', '✔', () => { audio.stop(); close(); done?.(); }));
    audio.sfx.flip(); audio.say(fresh ? 'pet:back' : null, 'tripn:' + id, 'trip:' + id);
  }
  function travel() {
    if (store.purse() < TRIP_PRICE) { audio.sfx.bad(); audio.say('pet:poor'); return; }
    if (mess) { audio.sfx.bad(); audio.say('pet:trip:mess'); return; }                                // pirma susitvarko
    audio.sfx.tap();
    payStars({ node: el('div', 'pic emoji', '🧳'), price: TRIP_PRICE, say: ['pet:trip:pay'], async onPaid() {
      if (p.trip) return;
      store.spend(TRIP_PRICE); startTrip(p); status(); busy = true;
      me.append(el('span', 'trip-bag', '🧳')); audio.sfx.masinyte(); me.classList.add('leaving'); audio.say('pet:trip:go');
      await wait(3200); if (alive) showPet(app);
    } });
  }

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
    yard.append(me, bubble, nestBar(app));
    dirt(); showMess();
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
    if (mess) { audio.say((mess.paid ? 'messf:' : 'mess:') + mess.id); return; }
    audio.say(w ? { food: 'pet:hungry', clean: 'pet:dirty', joy: 'pet:bored' }[w] : p.stage === 3 && Math.random() < 0.4 ? 'pet:adult' : 'pet:hi:' + (1 + rnd(3)));
  }
  tap(me, e => {
    if (busy || mess && (mess.paid || touched(e).length)) return;
    if (!p.stage) {
      if (petReady(p)) return hatch();
      audio.sfx.crack(); animate(me, 'egg-shake', 700);
      app.later(() => audio.say(p.g >= 2 ? 'pet:egg:warm' : 'pet:egg:hi'), 400);
      return;
    }
    if (tab === 'wash' && me.querySelector('.dirt')) return;
    if (p.tricks?.length && !wants(p) && Math.random() < 0.35) { doTrick(p.tricks[rnd(p.tricks.length)]); return; }      // kartais parodo, ką moka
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
    const used = [...S().pets, ...S().others].map(x => x.name);
    sample(NAMES.map((_, i) => i).filter(i => !used.includes(i)).concat(used.length > 8 ? used : []), 6).forEach(i => {
      const b = button('name-card', `<b>${NAMES[i]}</b>`, () => { pick = i; row.querySelectorAll('.on').forEach(x => x.classList.remove('on')); b.classList.add('on'); ok.classList.add('ready'); audio.say('petn:' + i); });
      b.dataset.i = i; row.appendChild(b);
    });
    card.append(face, el('div', 'reward-label', 'Koks jo vardas?'), row, ok);
    // uždarius planšetės „atgal“ mygtuku vardo bus paklausta kitą kartą
    new MutationObserver((_, obs) => { if (!o.isConnected) { obs.disconnect(); if (p.name == null && alive) { busy = false; open('food'); } } }).observe(document.body, { childList: true });
  }

  // ---------- skirtukai ----------
  const TABS = [['food', '🍎'], ['wash', '🛁'], ['toys', '⚽'], ['wear', '🎀'], ['places', '🏞️'], ['pranks', '🙈'], ['tricks', '🎓'], ['trips', '🧳'], ['garden', '🌳']];
  let book = level2() ? 1 : 0;                                  // kuris išdaigų knygos puslapis atverstas
  const own = (cat, id) => p.own.includes(cat + ':' + id);
  const row = el('div', 'shop-row'), tabs = el('div', 'shop-tabs');
  function open(id) {
    if (!p.stage) { eggShop(); return; }
    if (id === 'garden') { showGarden(app); return; }
    tab = id;
    if (!tabs.isConnected) {
      shop.innerHTML = ''; tabs.innerHTML = '';
      TABS.forEach(([t, icon]) => { const b = button('shop-tab', icon, () => { audio.sfx.tap(); open(t); if (t === 'wash') audio.say(me.querySelector('.dirt') ? 'pet:wash' : 'pet:isclean'); if (t === 'pranks') audio.say('pet:mess:book'); if (t === 'trips') audio.say('pet:trip:hi'); if (t === 'tricks') audio.say('pet:tricks:hi'); }); b.dataset.cat = t; tabs.appendChild(b); });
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
    if (id === 'food') FOOD.forEach(f => { card('food', f[0], pic(f[1]), f[2], false, false, () => buy(f, () => feed(f)), PETS[p.kind].food === f[0]); row.lastChild.classList.toggle('same', p.ate === f[0]); });
    if (id === 'toys') TOYS.forEach(t => { const has = !t[2] || own('toys', t[0]); card('toys', t[0], pic(t[1]), t[2], has, false, () => (has ? play(t) : buy(t, () => { p.own.push('toys:' + t[0]); open(id); play(t); }))); });
    if (id === 'wear') WEAR.forEach(w => { const has = own('wear', w[0]), slot = w[1].split(':')[0], on = p.wear[slot] === w[0]; card('wear', w[0], pic(w[1]), w[2], has, on, () => (has ? dress(w, !on) : buy(w, () => { p.own.push('wear:' + w[0]); dress(w, true); }))); });
    if (id === 'places') PLACES.forEach(([b, price]) => { const has = !price || own('places', b); card('places', b, el('div', 'pic place', scene(b)), price, has, p.place === b, () => (has ? move(b) : buy([b, null, price, 'petp:' + b], () => { p.own.push('places:' + b); move(b); }, el('div', 'pic place', scene(b))))); });
    if (id === 'trips') {
      const go = button('trip-go' + (store.purse() < TRIP_PRICE ? ' far' : ''), `<span>🧳</span><b>⭐ ${TRIP_PRICE}</b><small>💌 ${cardCount()} / ${TRIP_IDS.length}</small>`, travel);
      row.append(go, tripCards());
    }
    if (id === 'pranks') {
      const { seen } = S().pranks, lvls = el('div', 'prank-count');
      MESS_LEVELS.forEach((ids, i) => {
        const shut = i && !level2(), b = button('prank-lvl' + (book === i ? ' on' : '') + (shut ? ' shut' : ''), `<span>${shut ? '🔒' : ['🙈', '🤪'][i]}</span><b>${ids.filter(k => seen[k]).length} / ${ids.length}</b>`, () => { if (shut) { audio.sfx.bad(); animate(b, 'shake', 500); audio.say('pet:mess:locked'); return; } audio.sfx.flip(); book = i; open('pranks'); });
        b.dataset.lvl = i + 1; lvls.appendChild(b);
      });
      row.append(lvls);
      MESS_LEVELS[book].forEach(k => {
        const c = button('shop-card prank' + (seen[k] ? '' : ' unknown'), seen[k] ? pic(messPic(k)) : pic('❓'), () => { if (seen[k]) { audio.sfx[MESS[k].sound](); app.later(() => audio.say('mess:' + k), 350); } else { audio.sfx.flip(); animate(c, 'shake', 500); audio.say('pet:mess:unknown'); } });
        c.dataset.id = k; c.title = seen[k] ? MESS[k].title : ''; row.appendChild(c);
      });
    }
    if (id === 'tricks') {
      const side = el('div', 'trick-side'), known = TRICKS.filter(t => p.tricks?.includes(t[0])).map(t => t[0]);
      side.append(button('trick-show' + (known.length < 2 ? ' far' : ''), '<span>🎪</span><b>Pasirodymas</b>', () => stageShow(known)),
        button('trick-party' + (store.purse() < PARTY_PRICE ? ' far' : ''), `<span>🎉</span><b>Vakarėlis</b><small>⭐ ${PARTY_PRICE}</small>`, throwParty));
      row.append(side);
      TRICKS.forEach(t => { const has = known.includes(t[0]); card('tricks', t[0], pic(t[1]), t[2], has, false, () => (has ? doTrick(t[0]) : buy([t[0], t[1], t[2], 'trick:' + t[0]], () => { (p.tricks ||= []).push(t[0]); store.save(); open('tricks'); doTrick(t[0], 'pet:tricks:new'); }))); if (has) row.lastChild.querySelector('b').textContent = '▶'; });
    }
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
  function buy([id, p1, price, say], done, node) {
    const no = tab !== 'food' ? null : level(p, 'food') >= MAX ? 'pet:full' : p.ate === id ? 'pet:same:' + (1 + rnd(2)) : null;
    if (no) { audio.sfx.tap(); animate(me, 'pet-no', 600); audio.say(no); return; }
    if (store.purse() < price) { audio.sfx.bad(); audio.say(say, 'pet:poor'); return; }
    const paid = () => { store.spend(price); status(); done(); };
    if (price === 1) { audio.sfx.count(1); audio.say(say); paid(); return; }              // vienos žvaigždutės skaičiuoti nereikia
    audio.sfx.tap();
    payStars({ node: node || pic(p1), price, say: [say], onPaid: paid });
  }

  // ---------- triukai, pasirodymas, vakarėlis ----------
  const ctx = { me, yard, alive: () => alive };
  async function doTrick(id, say) {
    if (busy) return;
    if (mess) { audio.sfx.bad(); talk(); return; }                                // pirma sutvarkoma išdaiga
    busy = true; audio.stop(); if (say) audio.say(say);
    await perform(ctx, id); if (!alive) return;
    busy = false; burst(me); cheerUp();
  }
  async function stageShow(known) {
    if (busy) return;
    if (mess) { audio.sfx.bad(); talk(); return; }
    if (known.length < 2) { audio.sfx.bad(); audio.say('pet:tricks:few'); return; }
    busy = true; shop.classList.add('hush');
    try { await showAll(ctx, known); } finally { busy = false; shop.classList.remove('hush'); yard.querySelector('.stage-light')?.remove(); }
    if (alive) cheerUp(2);
  }
  function throwParty() {
    if (busy) return;
    if (mess) { audio.sfx.bad(); talk(); return; }
    buy(['party', '🎉', PARTY_PRICE, 'pet:party'], async () => {
      busy = true; shop.classList.add('hush');
      try { await party(ctx, [...S().others.filter(o => o.stage), ...S().pets.slice(-8)]); } finally { busy = false; shop.classList.remove('hush'); }
      if (alive) cheerUp(MAX);
    });
  }
  function cheerUp(n = 1) { care(p, 'joy', n); status(); if (petReady(p)) app.later(growUp, 900); }

  // ---------- priežiūra ----------
  async function feed([id, picture]) {
    const fav = PETS[p.kind].food === id;
    busy = true;
    const f = el('div', 'pet-food'); f.appendChild(pic(picture)); me.appendChild(f);
    await wait(40); if (!alive) return;
    f.style.top = 100 * eyesAt(p.kind, p.stage) + 8 + '%';
    for (let i = 0; i < 3; i++) { await wait(i ? 270 : 620); if (!alive) return; audio.sfx.munch(); animate(me, 'pet-munch', 240); f.style.setProperty('--k', 0.75 - i * 0.3); }
    f.remove(); busy = false; p.ate = id;
    care(p, 'food', fav ? 2 : 1);
    burst(me); after(fav ? 'pet:fav' : 'pet:yum');
  }
  function after(...say) {
    status(); if (tab) open(tab);
    if (petReady(p)) { app.later(growUp, 900); return; }
    audio.say(...say);
  }

  // ---------- išdaigos: sumokama už įrankį, tada bėda nutrinama ar surenkama pirštu ----------
  function showMess() {
    yard.querySelectorAll('.mess, .pet-fix, .mess-tool').forEach(n => n.remove());
    parts = []; mess = trouble(p); yard.dataset.m = mess && MESS[mess.id].cls || '';
    if (!mess) return;
    parts = messNodes(mess.id, bodyDims(p.kind, p.stage), me, yard); me.style.setProperty('--f', 1);
    if (mess.paid) takeTool(); else offer();
  }
  function offer() {
    const M = MESS[mess.id], box = el('div', 'pet-fix'), far = store.purse() < M.price, b = button('fix-go' + (far ? ' far' : ''), pic(M.tool), fix);
    b.append(el('b', '', `⭐ ${M.price}`)); box.append(b);
    if (far) box.append(button('fix-play', '🎮', () => { audio.sfx.tap(); app.hub(); }));       // trūksta žvaigždučių – yra kur jų užsidirbti
    yard.append(box);
  }
  function fix() {
    if (busy || !mess || mess.paid || document.querySelector('.overlay.pay')) return;
    const M = MESS[mess.id], say = 'messt:' + mess.id;
    if (store.purse() < M.price) { audio.sfx.bad(); audio.say(say, 'pet:mess:poor'); return; }
    audio.sfx.tap();
    payStars({ node: pic(M.tool), price: M.price, say: [say], onPaid() {
      if (!mess || mess.paid) return;
      store.spend(M.price); mess.paid = true; store.save(); status(); if (tab) open(tab);
      takeTool(); audio.say('messf:' + mess.id);
    } });
  }
  function takeTool() {
    yard.querySelector('.pet-fix')?.remove();
    const t = el('div', 'mess-tool'); t.appendChild(pic(MESS[mess.id].tool)); yard.appendChild(t);
    requestAnimationFrame(() => { if (parts[0]) { const q = parts[0].getBoundingClientRect(); toolAt(q.left + q.width / 2, q.top + q.height / 2); } });
  }
  function toolAt(x, y) { const t = yard.querySelector('.mess-tool'), r = yard.getBoundingClientRect(); if (t) { t.style.left = x - r.left + 'px'; t.style.top = y - r.top + 'px'; } }
  function touched(e) {
    const pad = Math.min(innerWidth, innerHeight) * 0.02;
    return e.target.closest?.('.btn') ? [] : parts.filter(n => { const q = n.getBoundingClientRect(); return Math.abs(q.left + q.width / 2 - e.clientX) < q.width / 2 + pad && Math.abs(q.top + q.height / 2 - e.clientY) < q.height / 2 + pad; });
  }
  function rubMess(e) {
    const hit = touched(e), down = e.type === 'pointerdown', M = MESS[mess.id];
    if (!mess.paid) { if (down && hit.length) fix(); return; }
    toolAt(e.clientX, e.clientY);
    if (!hit.length) return;
    for (const n of hit) {
      n._left -= (down ? 0.4 : 0.09) / n._hard; n.style.setProperty('--left', Math.max(0, n._left));
      if (n._left > 0) continue;
      parts = parts.filter(x => x !== n); n.classList.add('gone'); audio.sfx.pop(); setTimeout(() => n.remove(), 350);
    }
    me.style.setProperty('--f', parts.length ? parts.reduce((a, n) => a + n._left, 0) / parts.length : 0);
    const now = performance.now();
    if (down || now - rubbed > 130) { rubbed = now; if (down) audio.sfx[M.sound](); else audio.sfx.scrub(); }
    if (!parts.length) tidy();
  }
  async function tidy() {
    const id = mess.id, all = solved(p);
    busy = true; mess = null; yard.dataset.m = '';
    yard.querySelector('.mess-tool')?.remove();
    care(p, 'joy', 1); status();
    audio.sfx.sparkle(); confetti(50); animate(me, 'pet-jump', 1800);
    await wait(700); if (!alive) return;
    busy = false; burst(me); chirp(); if (all) confetti();
    if (all === 1) book = 1;
    after('messd:' + id, [null, 'pet:mess:lvl2', 'pet:mess:all2'][all]);
  }

  yard.addEventListener('pointermove', rub); yard.addEventListener('pointerdown', rub);
  function rub(e) {
    if (mess && !busy) { if (e.type === 'pointerdown' || e.buttons || e.pointerType !== 'mouse') rubMess(e); if (!mess || mess.paid) return; }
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
    ({ ball: () => audio.sfx.pop(), balloon: () => audio.sfx.sparkle(), bear: chirp, drum: () => ['kick', 'snare', 'kick', 'kick', 'snare'].forEach((d, i) => setTimeout(() => alive && audio.drum(d), i * 190)), train: () => audio.sfx.masinyte(), guitar: () => [262, 330, 392, 523].forEach((f, i) => setTimeout(() => alive && audio.sfx.note(f, 0.6), i * 130)), rocket: () => audio.sfx.splash(),
      bubbles: () => [0, 200, 420, 700, 900].forEach(t => setTimeout(() => alive && audio.sfx.pop(), t)), trumpet: () => [392, 392, 523, 659].forEach((f, i) => setTimeout(() => alive && audio.playNote('robot', f, i === 3 ? 0.6 : 0.2), i * 190)), skate: () => audio.sfx.boing(), car: () => audio.sfx.traktorius() })[id]();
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
  const from = p.trip ? endTrip(p) : null;
  dayOf(p); draw(); status(); store.save();
  const w = wants(p);
  open(openTab || { clean: 'wash', joy: 'toys' }[w] || 'food');
  if (!p.stage) { app.later(() => audio.say(petReady(p) ? 'pet:egg:ready' : p.g >= 2 ? 'pet:egg:warm' : 'pet:egg:hi'), 350); return; }
  if (from) { app.later(() => { confetti(60); showCard(from, true, () => { if (alive) { chirp(); app.later(() => (petReady(p) ? growUp() : talk()), 500); } }); }, 400); return; }
  if (p.name == null) { busy = true; app.later(() => { askName(); audio.say('pet:hatched'); }, 400); return; }
  if (petReady(p)) { app.later(growUp, 700); return; }
  app.later(() => { if (mess) audio.sfx[MESS[mess.id].sound](); else chirp(); app.later(() => (hello && !mess && !wants(p) ? audio.say('pet:nest:back') : talk()), 450); }, 300);
}

// ---------- sodas: užaugę augintiniai ir visa kolekcija ----------
export function showGarden(app) {
  if (!app.enter('pet-screen garden', 'pet', () => showPet(app))) return;
  const st = S(), p = st.pet, top = el('div', 'world-top'), yard = el('div', 'pet-yard', scene('park')), strip = el('div', 'garden-strip');
  const kinds = new Set([...st.pets, ...st.others.filter(o => o.stage)].map(x => x.kind + x.color));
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
    const grown = p.stage === 3 && !p.trip;
    const b = button('garden-new' + (grown ? ' ready' : ''), `<div>${petFace(p)}</div><b>${grown ? 'Į sodą!' : `${STAGE[p.stage]}`}</b><span>${grown ? `🥚 ${EGG_PRICE} ⭐` : p.trip ? '🧳 keliauja' : '👑 dar auga'}</span>`, () => {
      if (!grown) { audio.sfx.bad(); audio.say(p.trip ? 'pet:away' : 'pet:notyet'); return; }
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
  'pet:note:mess', 'pet:mess:poor', 'pet:mess:book', 'pet:mess:unknown', 'pet:mess:lvl2', 'pet:mess:all2', 'pet:mess:locked', 'pet:same:1', 'pet:same:2', ...MESS_PHRASES, ...TRIP_PHRASES, ...TRICK_PHRASES,
  'pet:nest', 'pet:nest:hi', 'pet:nest:wait', 'pet:nest:back',
  'pet:note:back', 'pet:away', 'pet:back', 'pet:trip:hi', 'pet:trip:pay', 'pet:trip:go', 'pet:trip:mess', 'pet:trip:unknown',
  ...PET_IDS.map(k => 'petk:' + k), ...NAMES.map((_, i) => 'petn:' + i), ...PLACES.map(x => 'petp:' + x[0]), ...[...FOOD, ...TOYS, ...WEAR].map(x => x[3])];
