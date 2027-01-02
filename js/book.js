// Mano knygelės: vaikas išsirenka veikėjus ir vietą, sudėlioja lapus, įrašo savo balsą, o paskui knygelę varto ir klausosi.
// Knygelė saugoma tik planšetėje (IndexedDB, raktas book:<laikas>):
// { id, day, who: [veikėjai], done, pages: [{ bg, draw (piešinio Blob), items: [{ p, x, y, s, f }], voice (Blob) }] }; x, y – daikto vidurys (%), s – dydis (lapo aukščio dalis, %).
// Frazės: bk:p0–bk:p4 – ką pasakoti kiekviename lape, bka:<veikėjas> – „apie ką“ (pavadinimui), bk:* – visa kita.
import * as audio from './audio.js';
import * as store from './store.js';
import { FAMILY_IDS } from './data.js';
import { el, button, tap, wait, animate, confetti, overlay } from './ui.js';
import { avatar, pic } from './art.js';
import { MASCOTS, mascot, mascotSVG } from './mascots.js';
import { scene, BG_NAMES } from './story-art.js';
import { PETS, petSVG } from './pet-art.js';
import { drawKeys } from './draw.js';
import { record } from './mic.js';

const MAX_BOOKS = 60, MAX_PAGES = 12, START = 5, MAX_SEC = 60;
const COVERS = ['#7C5CE6', '#E8505B', '#1E9E9E', '#F2711C', '#3D8BFF', '#C94F7C', '#3BA55D', '#A64FE0'];
const FAMILY_ACC = { tetis: 'tėtį', mama: 'mamą', domantas: 'Domantą', azuolas: 'Ąžuolą', senelis: 'senelį', mociute: 'močiutę', mikas: 'Miką', benas: 'Beną', vytis: 'Vytį' };
const MASCOT_ACC = { giliukas: 'Giliuką', robotas: 'robotą', dinozauras: 'dinozaurą', masinyte: 'mašinytę', suniukas: 'šuniuką', kaciukas: 'kačiuką',
  zuikis: 'zuikutį', lape: 'laputę', meskiukas: 'meškiuką', panda: 'pandą', pingvinas: 'pingviną', peleda: 'pelėdą', varle: 'varlytę', vienaragis: 'vienaragę', drakonas: 'drakoniuką', ateivis: 'ateiviuką', traktorius: 'traktorių', herojus: 'superherojų' };
const PET_ACC = { drakonas: 'drakoniuką', feniksas: 'ugnies paukštelį', vezlys: 'vėžliuką', krokodilas: 'krokodiliuką', peleda: 'pelėdžiuką', pingvinas: 'pingviniuką', ilgakaklis: 'ilgakaklį', vienaragis: 'vienaragiuką' };
// [id frazei, paveikslėlis, „pasaka apie…“]
const TALE = [['princess', '👸', 'princesę'], ['prince', '🤴', 'princą'], ['wizard', '🧙', 'burtininką'], ['fairy', '🧚', 'fėją'], ['mermaid', '🧜‍♀️', 'undinę'], ['genie', '🧞', 'džiną'], ['dragon', '🐉', 'drakoną'], ['unicorn', '🦄', 'vienaragį'],
  ['ghost', '👻', 'vaiduokliuką'], ['alien', '👽', 'ateivį'], ['snowman', '⛄', 'sniego senį'], ['santa', '🎅', 'Kalėdų Senelį'], ['police', '👮', 'policininką'], ['astronaut', '👨‍🚀', 'astronautą']];
const ANIMALS = [['bear', '🐻', 'mešką'], ['fox', '🦊', 'lapę'], ['wolf', '🐺', 'vilką'], ['bunny', '🐰', 'zuikį'], ['mouse', '🐭', 'pelytę'], ['lion', '🦁', 'liūtą'], ['elephant', '🐘', 'dramblį'], ['monkey', '🐵', 'beždžionę'],
  ['frog', '🐸', 'varlę'], ['hedgehog', '🦔', 'ežį'], ['owl', '🦉', 'pelėdą'], ['bee', '🐝', 'bitę'], ['fish', '🐟', 'žuvytę'], ['trex', '🦖', 'tiranozaurą'], ['horse', '🐴', 'arkliuką'], ['cow', '🐮', 'karvę']];
const THINGS = ['🏠', '🏰', '⛺', '🌳', '🌲', '🌸', '🍄', '🌵', '☀️', '🌙', '⭐', '🌈', '☁️', '⚡', '🔥', '❄️', '🚗', '🚒', '🚂', '✈️', '🚀', '⛵', '🚲', '🎈', '🎁', '🎂', '🍎', '🍦', '🍯', '⚽', '🧸', '🎒', '🗝️', '💎', '👑', '🔮', '🗺️', '🧺', '💡', '🔔', '❤️', '💤', '💦', '🎵'];
const ACC = { ...Object.fromEntries(FAMILY_IDS.map(id => ['@' + id, [id, FAMILY_ACC[id]]])), ...Object.fromEntries(MASCOTS.map(m => ['m:' + m.id, ['m-' + m.id, MASCOT_ACC[m.id]]])),
  ...Object.fromEntries([...TALE, ...ANIMALS].map(([id, p, t]) => [p, [id, t]])) };
const accOf = p => (p.startsWith('pet:') ? ['pet-' + p.split(':')[1], PET_ACC[p.split(':')[1]]] : ACC[p]);
// Lapų pavadinimai redagavimo lange; kiekvieną vedlys ir pasako
const ASK = ['Kas čia gyvena?', 'Kur jie iškeliavo?', 'Kas nutiko?', 'Kas padėjo?', 'Kaip viskas baigėsi?'];
const askId = i => (i < ASK.length ? 'bk:p' + i : 'bk:pn');

export const titleOf = b => 'Pasaka apie ' + b.who.map(p => accOf(p)[1]).join(', ').replace(/, ([^,]*)$/, ' ir $1');
const titleVoice = b => ['bk:about', ...b.who.flatMap((p, i) => [i && i === b.who.length - 1 ? 'bk:and' : null, 'bka:' + accOf(p)[0]])];
const petsOf = () => { const st = store.getState(), all = [...[st.pet, ...(st.others || [])].filter(p => p?.stage), ...st.pets.map(p => ({ ...p, stage: 3 }))]; return [...new Set(all.map(p => `pet:${p.kind}:${p.color}:${p.stage}`))].slice(0, 12); };

// ---------- lapo piešimas ----------
function figure(p) {
  if (p.startsWith('m:')) return el('div', 'pic', mascotSVG(p.slice(2)));
  if (p.startsWith('pet:')) { const [, kind, color, stage] = p.split(':'); return el('div', 'pic', petSVG(kind, Number(color), Number(stage))); }
  return pic(p);
}
function itemNode(it) {
  const n = el('div', 'bi');
  n.appendChild(figure(it.p));
  n._it = it; place(n);
  return n;
}
function place(n) { const it = n._it; n.style.left = it.x + '%'; n.style.top = it.y + '%'; n.style.setProperty('--ps', it.s + 'cqh'); n.classList.toggle('flip', !!it.f); }
// urls – čia sudedami laikini paveikslėlių adresai, kuriuos uždarant langą reikia atlaisvinti
function paint(node, page, urls) {
  node.innerHTML = page.draw ? '' : scene(page.bg);
  node.classList.toggle('drawn', !!page.draw);
  if (page.draw) { const img = el('img', 'bp-draw'), u = URL.createObjectURL(page.draw); urls.push(u); img.src = u; img.alt = ''; img.draggable = false; node.appendChild(img); }
  page.items.forEach(it => node.appendChild(itemNode(it)));
  return node;
}
const free = urls => urls.splice(0).forEach(u => URL.revokeObjectURL(u));

// ---------- saugykla ----------
let saving = Promise.resolve();
const bookKeys = async () => (await store.mediaKeys()).filter(k => String(k).startsWith('book:')).sort();
const saveBook = b => (saving = saving.then(() => store.mediaPut(b.id, b)).catch(() => { audio.sfx.bad(); }));

// ---------- lentyna ----------
export async function showBooks(app) {
  if (!app.enter('world theme-stories books', 'books', () => app.go('own:stories'))) return;
  const { screen } = app, top = el('div', 'world-top'), shelf = el('div', 'bk-shelf'), urls = [];
  top.append(button('round home', '<span>⬅</span>', app.back), el('h2', 'world-title', '📖 Mano knygelės'));
  const add = button('bk-cover bk-new', '<span>➕</span><b>Nauja knygelė</b>');
  add.addEventListener('click', () => {
    if (shelf.children.length > MAX_BOOKS) { audio.sfx.bad(); audio.say('bk:full'); return; }
    audio.sfx.good(); newBook(app);
  });
  shelf.appendChild(add);
  screen.append(top, shelf);
  screen._cleanup = () => free(urls);
  await saving;
  const keys = (await bookKeys().catch(() => [])).reverse();
  if (!shelf.isConnected) return;
  audio.say(keys.length ? 'bk:shelf' : 'bk:new');
  for (const k of keys) {
    const b = await store.mediaGet(k).catch(() => null);
    if (!shelf.isConnected) return;
    if (!b?.pages) continue;
    const c = button('bk-cover', coverNode(b, urls)); c.dataset.id = b.id;
    if (!b.done) c.appendChild(el('i', 'bk-mark', '✏️'));
    c.addEventListener('click', () => { audio.sfx.flip(); if (b.done) readBook(app, b); else editBook(app, b, 0); });
    shelf.appendChild(c);
  }
}
function coverNode(b, urls) {
  const n = el('div', 'bk-face'), t = el('b'); t.textContent = titleOf(b);
  n.style.setProperty('--c', COVERS[Number(b.id.slice(5)) % COVERS.length]);
  n.append(paint(el('div', 'bp'), b.pages[0], urls), t);
  return n;
}

// ---------- nauja knygelė: veikėjai ir vieta ----------
const GROUPS = () => [['family', '👨‍👩‍👦', FAMILY_IDS.map(id => '@' + id)], ['friends', '🐣', [...petsOf(), ...MASCOTS.map(m => 'm:' + m.id)]], ['tale', '🧚', TALE.map(x => x[1])], ['animals', '🦊', ANIMALS.map(x => x[1])]];
function newBook(app) {
  if (!app.enter('book pick theme-stories', 'book', () => showBooks(app))) return;
  const who = [], top = el('div', 'world-top'), chosen = el('div', 'bk-chosen'), tabs = el('div', 'bk-tabs'), grid = el('div', 'bk-grid');
  const ok = button('ok-btn', '✔', () => { if (!who.length) { audio.sfx.bad(); animate(grid, 'shake', 500); audio.say('bk:who'); return; } audio.sfx.good(); pickPlace(app, who); });
  top.append(button('round home', '<span>⬅</span>', app.back), el('h2', 'world-title', 'Kas bus pasakoje?'), chosen, ok);
  const show = () => { chosen.innerHTML = ''; [0, 1, 2].forEach(i => { const s = el('div', 'bk-slot'); if (who[i]) { s.appendChild(figure(who[i])); tap(s, () => toggle(who[i])); } chosen.appendChild(s); }); ok.classList.toggle('ready', !!who.length); grid.querySelectorAll('.bk-pick').forEach(b => b.classList.toggle('on', who.includes(b.dataset.p))); };
  const toggle = p => {
    const i = who.indexOf(p);
    if (i >= 0) { who.splice(i, 1); audio.sfx.flip(); } else { if (who.length === 3) who.shift(); who.push(p); audio.sfx.pop(); audio.say('bka:' + accOf(p)[0]); }
    show();
  };
  GROUPS().forEach(([id, icon, list], k) => {
    const t = button('shop-tab', icon, () => { audio.sfx.tap(); open(); });
    const open = () => {
      tabs.querySelectorAll('.on').forEach(x => x.classList.remove('on')); t.classList.add('on'); grid.innerHTML = '';
      list.forEach(p => { const b = button('bk-pick', figure(p)); b.addEventListener('click', () => toggle(p)); b.dataset.p = p; grid.appendChild(b); });
      show();
    };
    t.dataset.id = id; tabs.appendChild(t);
    if (!k) open();
  });
  app.screen.append(top, tabs, grid);
  audio.setCaptionElement(null);
  audio.say('bk:who');
}
function pickPlace(app, who) {
  if (!app.enter('book pick theme-stories', 'book', () => newBook(app))) return;
  const top = el('div', 'world-top'), grid = el('div', 'bk-grid places');
  top.append(button('round home', '<span>⬅</span>', app.back), el('h2', 'world-title', 'Kur vyks pasaka?'));
  BG_NAMES.forEach(bg => {
    const b = button('bk-place', scene(bg));
    b.dataset.bg = bg;
    b.addEventListener('click', () => {
      const spots = { 1: [50], 2: [32, 68], 3: [22, 50, 78] }[who.length];
      const page = () => ({ bg, draw: null, voice: null, items: who.map((p, i) => ({ p, x: spots[i], y: 66, s: 42, f: false })) });
      const book = { id: 'book:' + Date.now(), day: store.today(), who: [...who], done: false, pages: Array.from({ length: START }, page) };
      audio.sfx.sparkle(); saveBook(book); editBook(app, book, 0);
    });
    grid.appendChild(b);
  });
  app.screen.append(top, grid);
  audio.say('bk:where');
}

// ---------- kūrimas ----------
export function editBook(app, book, start = 0) {
  if (!app.enter('book edit theme-stories', 'book', () => showBooks(app))) return;
  const { screen } = app, urls = [], drawUrls = [];
  let alive = true, closing = false, at = Math.min(start, book.pages.length - 1), sel = null, rec = null, starting = false, dirty = false, timer = null, tray = null, said = false;
  const page = () => book.pages[at];
  const changed = () => { dirty = true; clearTimeout(timer); timer = setTimeout(keep, 1500); };
  const keep = () => { clearTimeout(timer); if (dirty) { dirty = false; saveBook(book); } };

  const top = el('div', 'world-top'), strip = el('div', 'bk-strip');
  const okBtn = button('ok-btn bk-ok', '✔', () => finish());
  top.append(button('round home', '<span>⬅</span>', app.back), strip, okBtn);
  const left = el('div', 'bk-side'), right = el('div', 'bk-side'), mid = el('div', 'bk-mid'), sheet = el('div', 'bp big'), tools = el('div', 'bk-tools'), trayBox = el('div', 'bk-tray');
  const ask = el('div', 'bk-ask'), m = mascot('small'), text = el('b');
  ask.append(m, text);
  const wrap = el('div', 'bk-wrap'); wrap.append(sheet, tools);
  mid.append(wrap, trayBox);
  const main = el('div', 'bk-main'); main.append(left, mid, right);
  screen.append(top, main, ask);
  audio.setCaptionElement(null);
  const off = audio.onSpeaking(on => m.classList.toggle('talking', on));
  tap(ask, () => { if (!rec) audio.say(askId(at)); });

  // ---- lapai ----
  function drawStrip() {
    strip.innerHTML = ''; free(urls);
    book.pages.forEach((p, i) => {
      const b = button('bk-thumb' + (i === at ? ' on' : ''), paint(el('div', 'bp'), p, urls)); b.append(el('i', '', String(i + 1)), p.voice ? el('u', '', '🎙') : '');
      b.addEventListener('click', () => { if (i !== at) { audio.sfx.flip(); go(i); } });
      strip.appendChild(b);
    });
    const add = button('bk-thumb bk-plus', '➕');
    add.addEventListener('click', () => {
      if (book.pages.length >= MAX_PAGES) { audio.sfx.bad(); audio.say('bk:pages'); return; }
      const p = page(); book.pages.splice(at + 1, 0, { bg: p.bg, draw: null, voice: null, items: p.items.map(x => ({ ...x })) }); changed(); audio.sfx.pop(); go(at + 1);
    });
    strip.appendChild(add);
    strip.children[at]?.scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  function go(i, quiet) {
    rec?.stop(); at = i; select(null); closeTray();
    drawSheet(); drawStrip(); buttons();
    text.textContent = ASK[at] || 'Kas buvo toliau?';
    if (!quiet && !page().voice) audio.say(askId(at)); else if (!quiet) audio.stop();
  }
  function drawSheet() { free(drawUrls); paint(sheet, page(), drawUrls); sheet.querySelectorAll('.bi').forEach(live); }

  // ---- daiktai lape: tempiami, didinami, apverčiami ----
  function select(n) {
    sheet.querySelectorAll('.sel').forEach(x => x.classList.remove('sel'));
    sel = n; n?.classList.add('sel'); tools.classList.toggle('show', !!n);
  }
  function live(n) {
    let from = null;
    n.addEventListener('pointerdown', e => {
      if (e.button > 0 || from) return;
      e.stopPropagation(); closeTray();
      from = { x: e.clientX, y: e.clientY, ix: n._it.x, iy: n._it.y, r: sheet.getBoundingClientRect(), moved: false };
      try { n.setPointerCapture(e.pointerId); } catch {}
      // paliestas atsiduria priekyje
      const list = page().items, i = list.indexOf(n._it);
      if (i < list.length - 1) { list.push(list.splice(i, 1)[0]); sheet.appendChild(n); changed(); }
      select(n);
    });
    n.addEventListener('pointermove', e => {
      if (!from) return;
      const dx = e.clientX - from.x, dy = e.clientY - from.y;
      if (!from.moved && Math.hypot(dx, dy) < 6) return;
      from.moved = true;
      n._it.x = Math.round(10 * Math.min(100, Math.max(0, from.ix + dx / from.r.width * 100))) / 10;
      n._it.y = Math.round(10 * Math.min(100, Math.max(4, from.iy + dy / from.r.height * 100))) / 10;
      place(n);
    });
    const end = () => { if (from?.moved) { audio.sfx.snap(); changed(); thumb(); } from = null; };
    n.addEventListener('pointerup', end); n.addEventListener('pointercancel', end);
  }
  function thumb() { const b = strip.children[at]; if (b) paint(b.querySelector('.bp'), page(), urls); }
  sheet.addEventListener('pointerdown', () => { select(null); closeTray(); });
  [['➖', -1], ['➕', 1], ['↔️', 0], ['🗑', null]].forEach(([label, k]) => {
    const b = button('tool', `<span>${label}</span>`, () => {
      if (!sel) return;
      const it = sel._it;
      if (k === null) { page().items.splice(page().items.indexOf(it), 1); sel.remove(); select(null); audio.sfx.flip(); }
      else { if (k) it.s = Math.min(110, Math.max(12, Math.round(it.s * (k > 0 ? 1.2 : 1 / 1.2)))); else it.f = !it.f; place(sel); audio.sfx.tap(); }
      changed(); thumb();
    });
    b.dataset.k = String(k); tools.appendChild(b);
  });
  function put(p, s) {
    if (page().items.length >= 20) { audio.sfx.bad(); return; }
    const it = { p, x: 30 + Math.random() * 40, y: 45 + Math.random() * 25, s, f: false }, n = itemNode(it);
    page().items.push(it); sheet.appendChild(n); live(n); select(n); animate(n, 'bi-pop', 400);
    audio.sfx.pop(); changed(); thumb();
  }

  // ---- lentynėlė su paveikslėliais ----
  const TRAYS = { places: ['🏞️', 'Vieta'], heroes: ['🧚', 'Veikėjai'], things: ['🎁', 'Daiktai'], draws: ['🖼️', 'Mano piešiniai'] };
  const trayUrls = [];
  function closeTray() { tray = null; trayBox.classList.remove('open'); trayBox.innerHTML = ''; free(trayUrls); left.querySelectorAll('.on').forEach(b => b.classList.remove('on')); }
  async function openTray(id, btn) {
    const same = tray === id;
    closeTray(); audio.sfx.tap();
    if (same) return;
    tray = id; select(null); btn.classList.add('on'); trayBox.classList.add('open'); trayBox.dataset.id = id;
    const add = (node, fn, cls = '') => { const b = button('bk-pick ' + cls, node); b.addEventListener('click', fn); trayBox.appendChild(b); return b; };
    const bg = change => { Object.assign(page(), change); changed(); drawSheet(); thumb(); audio.sfx.flip(); closeTray(); };
    if (id === 'places') BG_NAMES.forEach(x => { add(el('div', 'pic place', scene(x)), () => bg({ bg: x, draw: null }), 'wide').dataset.bg = x; });
    if (id === 'heroes') GROUPS().flatMap(g => g[2]).forEach(p => { add(figure(p), () => put(p, 42)); });
    if (id === 'things') THINGS.forEach(p => { add(pic(p), () => put(p, 26)); });
    if (id === 'draws') {
      const keys = (await drawKeys().catch(() => [])).sort().reverse().slice(0, 40);
      if (tray !== id || !alive) return;
      if (!keys.length) { trayBox.appendChild(el('p', 'bk-none', '🖌️ Čia atsiras piešinių studijoje išsaugoti darbeliai')); audio.say('bk:nodraw'); return; }
      for (const k of keys) {
        const d = await store.mediaGet(k).catch(() => null);
        if (tray !== id || !alive) return;
        if (!d?.blob) continue;
        const img = el('img'), u = URL.createObjectURL(d.thumb || d.blob); trayUrls.push(u); img.src = u; img.alt = ''; img.draggable = false;
        const box = el('div', 'pic place'); box.appendChild(img); add(box, () => bg({ draw: d.blob }), 'wide');
      }
    }
  }
  Object.entries(TRAYS).forEach(([id, [icon, name]]) => { const b = button('tool bk-tab', `<span>${icon}</span><small>${name}</small>`, () => openTray(id, b)); b.dataset.id = id; left.appendChild(b); });

  // ---- balsas ----
  const mic = button('bk-mic', '<i></i><span>🎙</span><small>Pasakok</small>', () => toggleRec()), listen = button('tool bk-listen', '▶', () => playVoice());
  const del = button('tool bk-del', '🗑', () => {
    if (book.pages.length < 2) { audio.sfx.bad(); return; }
    if (!del.classList.contains('sure')) { del.classList.add('sure'); audio.sfx.bad(); setTimeout(() => del.classList.remove('sure'), 2500); return; }
    del.classList.remove('sure'); rec?.stop(); book.pages.splice(at, 1); changed(); audio.sfx.flip(); go(Math.max(0, at - 1), true);
  });
  right.append(mic, listen, del);
  function buttons() { listen.classList.toggle('dim', !page().voice); mic.classList.toggle('has', !!page().voice); okBtn.classList.toggle('ready', book.pages.filter(p => p.voice).length >= Math.min(3, book.pages.length)); }
  async function playVoice() {
    if (rec) return;
    if (!page().voice) { audio.sfx.bad(); audio.say(askId(at)); return; }
    const mine = page(); let b = null;
    try { b = await audio.decode(mine.voice); } catch {}
    if (b && alive && mine === page() && !rec) await audio.say(b);
  }
  async function toggleRec() {
    if (rec) { rec.stop(); return; }
    if (starting) return;
    starting = true; audio.stop(); closeTray(); select(null);
    const mine = page();
    let r = null;
    try { r = await record(MAX_SEC); } catch {}
    starting = false;
    if (!r) { if (alive) { audio.sfx.bad(); audio.say('bk:nomic'); } return; }
    if (!alive || mine !== page()) { r.stop(); return; }
    rec = r; mic.classList.add('on');
    const t0 = performance.now(), label = mic.querySelector('small'), show = setInterval(() => { label.textContent = Math.floor((performance.now() - t0) / 1000) + ' s'; mic.style.setProperty('--lv', 1 + r.level() * 0.5); }, 120);
    const blob = await r.done;
    clearInterval(show); if (rec === r) rec = null;
    mic.classList.remove('on'); mic.style.removeProperty('--lv'); label.textContent = 'Pasakok';
    if (blob) { mine.voice = blob; dirty = true; keep(); }
    if (!alive || closing) return;
    drawStrip(); buttons();
    if (mine !== page()) return;
    if (!blob) { audio.say('bk:short'); return; }
    audio.sfx.good();
    await playVoice();
    if (alive && mine === page() && !rec && !said) { said = true; audio.say('bk:good'); }
  }

  // ---- pabaiga ----
  async function finish() {
    if (closing) return;
    closing = true;
    rec?.stop(); audio.stop(); closeTray(); select(null);
    if (rec) { await rec.done; await wait(0); }
    if (!alive) return;
    const first = !book.done, told = book.pages.filter(p => p.voice).length;
    book.done = true; dirty = true; keep();
    if (!first) { readBook(app, book); return; }
    const stars = told >= 3 ? 5 : told ? 3 : 1;
    store.addStars('book', stars); store.emit('book');
    audio.sfx.tada(); confetti();
    const notes = store.takeNotes(), { card, close } = overlay('reward bk-done'), face = el('div', 'bk-cover', '');
    face.appendChild(coverNode(book, drawUrls));
    card.append(face, el('div', 'reward-label', 'Knygelė baigta!'), el('div', 'reward-unlock', `+${stars} ⭐`), notes.length ? el('div', 'reward-notes', notes.map(n => `<span>${n.html}</span>`).join('')) : '',
      button('big next', '✔', () => { audio.stop(); close(); readBook(app, book); }));
    audio.say('bk:done');
  }

  const onHide = () => { if (document.visibilityState === 'hidden') { rec?.stop(); keep(); } };
  document.addEventListener('visibilitychange', onHide);
  screen._cleanup = () => { alive = false; rec?.stop(); keep(); off(); free(urls); free(drawUrls); free(trayUrls); document.removeEventListener('visibilitychange', onHide); };
  go(at);
}

// ---------- vartymas ----------
export function readBook(app, book) {
  if (!app.enter('book read theme-stories', 'book', () => showBooks(app))) return;
  const { screen } = app, urls = [], total = book.pages.length + 2;       // viršelis, lapai, pabaiga
  let at = 0, busy = false, turn = 0, alive = true;
  const top = el('div', 'world-top'), stage = el('div', 'bk-stage'), dots = el('div', 'bk-dots', '<i></i>'.repeat(total));
  const del = button('tool bk-del', '🗑', () => {
    if (!del.classList.contains('sure')) { del.classList.add('sure'); audio.sfx.bad(); audio.say('bk:delete'); setTimeout(() => del.classList.remove('sure'), 6000); return; }
    saving = saving.then(() => store.mediaDel(book.id)).catch(() => {}); audio.sfx.flip(); showBooks(app);
  });
  top.append(button('round home', '<span>⬅</span>', app.back), dots, button('tool', '✏️', () => { audio.sfx.tap(); editBook(app, book, Math.min(book.pages.length - 1, Math.max(0, at - 1))); }), del);
  const prev = button('big bk-turn', '◀', () => go(-1)), next = button('big next bk-turn', '▶', () => go(1)), row = el('div', 'bk-read');
  row.append(prev, stage, next);
  screen.append(top, row);
  audio.setCaptionElement(null);
  screen._cleanup = () => { alive = false; free(urls); };

  function sheet(i) {
    const s = el('div', 'bk-sheet');
    if (i === 0) { const c = coverNode(book, urls); c.appendChild(el('small', '', '')); c.lastChild.append(avatar('domantas'), 'Pasakoja Domantas'); s.classList.add('cover'); s.appendChild(c); }
    else if (i === total - 1) { s.classList.add('last'); s.append(el('b', '', 'Pabaiga'), avatar('domantas'), el('span', '', 'Šią knygelę sukūrė Domantas'), el('small', '', book.day)); }
    else { s.append(paint(el('div', 'bp'), book.pages[i - 1], urls), el('i', 'bk-no', String(i))); }
    return s;
  }
  async function go(d) {
    if (busy) return;
    if (at + d < 0 || at + d >= total) { if (d > 0) { at = 1; turnTo(0, -1); } else audio.sfx.bad(); return; }      // iš pabaigos – vėl į pradžią
    turnTo(at + d, d);
  }
  async function turnTo(to, d) {
    busy = true; turn++; audio.stop(); audio.sfx.flip();
    const old = stage.lastChild, now = sheet(to);
    if (d > 0) { stage.prepend(now); old?.classList.add('out'); } else { stage.appendChild(now); now.classList.add('in'); }
    await wait(700);
    if (!alive) return;
    old?.remove(); now.classList.remove('in');
    at = to; busy = false; show();
  }
  function show() {
    [...dots.children].forEach((x, i) => x.classList.toggle('on', i === at));
    prev.classList.toggle('dim', !at); next.classList.remove('ready'); next.innerHTML = at === total - 1 ? '↻' : '▶';
    tell();
  }
  async function tell() {
    const my = ++turn;
    if (at === 0) await audio.say(...titleVoice(book));
    else if (at === total - 1) await audio.say('bk:end');
    else {
      const v = book.pages[at - 1].voice; let b = null;
      if (v) try { b = await audio.decode(v); } catch {}
      if (!alive || my !== turn) return;
      if (b) await audio.say(b); else await wait(900);
    }
    if (alive && my === turn) next.classList.add('ready');
  }
  // braukiant pirštu – verčiama, trumpai palietus – pasakoma dar kartą
  let from = null;
  stage.addEventListener('pointerdown', e => { from = e.clientX; try { stage.setPointerCapture(e.pointerId); } catch {} });
  stage.addEventListener('pointerup', e => { if (from === null) return; const dx = e.clientX - from; from = null; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1); else if (!busy) tell(); });
  stage.addEventListener('pointercancel', () => { from = null; });
  stage.appendChild(sheet(0)); show();
}

export const BOOK_PHRASES = ['bk:shelf', 'bk:new', 'bk:who', 'bk:where', 'bk:p0', 'bk:p1', 'bk:p2', 'bk:p3', 'bk:p4', 'bk:pn', 'bk:good', 'bk:short', 'bk:nomic', 'bk:done', 'bk:end', 'bk:full', 'bk:pages', 'bk:delete', 'bk:nodraw', 'bk:about', 'bk:and',
  ...Object.values(ACC).map(x => 'bka:' + x[0]), ...Object.keys(PETS).map(k => 'bka:pet-' + k)];
export { ACC, PET_ACC };
