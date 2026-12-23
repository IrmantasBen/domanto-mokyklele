// Dienos nuotykis: trumpas kelias iš penkių stotelių (4 žaidimai ir judėjimas), kelio gale – lobių skrynia.
// Žaidimai parenkami iš skirtingų skilčių, dažniau iš tų, kuriose sekasi sunkiau arba mažai žaista.
import * as audio from './audio.js';
import * as store from './store.js';
import * as learn from './learn.js';
import { WORLDS, GAME_INFO, TREASURES, rnd } from './data.js';
import { el, button, animate, confetti, overlay, wait } from './ui.js';
import { avatar, pic } from './art.js';
import { mascot } from './mascots.js';
import { scene } from './story-art.js';
import { playMoves } from './move.js';

const THEMES = ['forest', 'sea', 'space', 'desert', 'mountain', 'clouds', 'park'];
const LAND = [[11, 74], [28, 50], [45, 74], [61, 48], [76, 72], [90, 40]];           // stotelės gulsčiame ekrane, %
const PORT = [[22, 89], [68, 78], [27, 63], [70, 48], [28, 33], [62, 15]];           // ir stačiame
const SKIP = ['abc'];                                                                 // per ilgi vienai stotelei
const CAP = { memory: 3, en_pairs: 3 };                                               // aukščiausias nuotykio lygis

// Kuo mažiau pažengta, tuo didesnis svoris
function weight(w) {
  const s = w.games.map(g => { const l = store.unlocked(g); return (l - 1 + store.best(g, l) / 3) / store.MAX_LEVEL; });
  // jei yra sunkiai einančių raidžių, skaičių ar skiemenų – jų skiltis pasitaiko dažniau
  const kind = { letters: 'l', numbers: 'n', reading: 's' }[w.id];
  const hard = kind && Object.keys(store.getState().learn).some(k => k[0] === kind && learn.isHard(k));
  return (hard ? 1.8 : 1) / (0.12 + s.reduce((a, b) => a + b, 0) / s.length);
}
export function planStops() {
  const last = (store.getState().adventure?.stops || []).map(s => s.g);               // praėjusio nuotykio žaidimai nekartojami
  const gamesOf = w => w.games.filter(g => !SKIP.includes(g) && !last.includes(g));
  const pool = WORLDS.filter(w => gamesOf(w).length).map(w => ({ w, k: weight(w) * Math.sqrt(w.games.length) })), stops = [];
  while (stops.length < 4) {
    let r = Math.random() * pool.reduce((a, x) => a + x.k, 0), i = 0;
    while (i < pool.length - 1 && (r -= pool[i].k) > 0) i++;
    const [{ w }] = pool.splice(i, 1);
    const played = store.getState().rounds;
    const g = gamesOf(w).map(x => [x, (played[x] || 0) + Math.random() * 3]).sort((a, b) => a[1] - b[1])[0][0];
    stops.push({ g, l: Math.min(store.unlocked(g), CAP[g] || store.MAX_LEVEL) });
  }
  stops.splice(2, 0, { g: 'move', l: 1 });
  return stops;
}
export function todays() {
  const st = store.getState();
  if (st.adventure?.day !== store.today()) {
    st.adventure = { day: store.today(), theme: THEMES[st.adventures % THEMES.length], stops: planStops(), done: 0, chest: false };
    store.save();
  }
  return st.adventure;
}

const smooth = pts => pts.map(([x, y], i) => {
  if (!i) return `M${x} ${y}`;
  const [px, py] = pts[i - 1], mx = (px + x) / 2;
  return `C${mx} ${py} ${mx} ${y} ${x} ${y}`;
}).join(' ');
const upward = pts => pts.map(([x, y], i) => {
  if (!i) return `M${x} ${y}`;
  const [px, py] = pts[i - 1], my = (py + y) / 2;
  return `C${px} ${my} ${x} ${my} ${x} ${y}`;
}).join(' ');
const trail = (cls, d) => `<svg class="adv-trail ${cls}" viewBox="0 0 100 100" preserveAspectRatio="none"><path d="${d}"/><path class="dash" d="${d}"/></svg>`;
const at = (n, i) => ['--lx', '--ly', '--px', '--py'].forEach((v, k) => n.style.setProperty(v, (k < 2 ? LAND : PORT)[i][k % 2] + '%'));

export function showAdventure(app, moved = false) {
  if (!app.enter('adventure theme-adventure', 'adventure', app.hub)) return;
  const a = todays(), { screen } = app;
  const top = el('div', 'world-top');
  top.append(button('round home', '<span>⬅</span>', app.back), el('h2', 'world-title', '🗺️ Dienos nuotykis'),
    el('div', 'pill adv-count', `💎 <b>${store.getState().treasures.length}</b>`));
  const map = el('div', 'adv-map', scene(a.theme) + trail('land', smooth(LAND)) + trail('port', upward(PORT)));

  a.stops.forEach((s, i) => {
    const state = i < a.done ? 'done' : i === a.done ? 'cur' : 'todo';
    const b = button('adv-stop ' + state, '', () => {
      if (state !== 'cur') { audio.sfx.bad(); animate(b, 'shake', 500); if (state === 'todo') audio.say('adv:order'); return; }
      audio.sfx.tap();
      playStop(app, a, i);
    });
    at(b, i);
    b.dataset.game = s.g;
    b.append(s.g === 'move' ? el('span', 'icon', '🤸') : app.icon(GAME_INFO[s.g][1]), state === 'done' ? el('i', 'adv-ok', '✔') : '');
    map.appendChild(b);
  });
  const open = a.done >= a.stops.length;
  const chest = button('adv-chest ' + (a.chest ? 'open' : open ? 'cur' : 'todo'), a.chest ? '<span>💎</span>' : pic('chest'), () => {
    if (a.chest) { audio.say('adv:done'); return; }
    if (!open) { audio.sfx.bad(); animate(chest, 'shake', 500); audio.say('adv:order'); return; }
    openChest(app, a, chest);
  });
  at(chest, 5);
  map.appendChild(chest);

  const hero = el('div', 'adv-hero');
  hero.appendChild(avatar('domantas'));
  const pos = Math.min(a.done, 5);
  at(hero, moved && pos ? pos - 1 : pos);
  map.appendChild(hero);
  if (moved && pos) setTimeout(() => { at(hero, pos); audio.sfx.sparkle(); }, 350);

  const guide = el('div', 'adv-guide');
  const m = mascot('small'), bubble = el('div', 'bubble');
  guide.append(m, bubble);
  audio.setCaptionElement(bubble);
  screen._cleanup = audio.onSpeaking(on => m.classList.toggle('talking', on));
  const hint = () => audio.say(a.chest ? 'adv:done' : open ? 'adv:chest' : a.done === 0 ? 'adv:hi' : a.done === 4 ? 'adv:next:3' : 'adv:next:' + (1 + a.done % 2));
  m.addEventListener('pointerdown', hint);
  screen.append(top, map, guide);
  app.later(hint, moved ? 1300 : 350);
}

async function playStop(app, a, i) {
  const s = a.stops[i];
  let ok;
  if (s.g === 'move') ok = await playMoves(app, { count: 2, back: () => showAdventure(app) });
  else ok = (await app.play(app.games[s.g], { short: true, tasks: 3, level: s.l })) !== 'abort';
  if (!ok) { if (s.g !== 'move') showAdventure(app); return; }
  a.done = Math.max(a.done, i + 1); store.save();
  showAdventure(app, true);
}

async function openChest(app, a, node) {
  const st = store.getState();
  a.chest = true; st.adventures++;
  const missing = TREASURES.map((_, i) => i).filter(i => !st.treasures.includes(i));
  const t = missing.length ? missing[rnd(missing.length)] : rnd(TREASURES.length);
  if (missing.length) st.treasures.push(t);
  store.save();
  audio.sfx.bell(); animate(node, 'wiggle', 600);
  await wait(650);
  audio.sfx.tada(); confetti();
  const { card, close } = overlay('reward treasure');
  const ok = button('big next', '✔', () => { audio.stop(); close(); showAdventure(app); });
  card.append(el('div', 'reward-label', 'Lobis tavo!'), el('div', 'reward-sticker new', TREASURES[t]), el('div', 'reward-unlock', `💎 ${st.treasures.length} iš ${TREASURES.length}`), ok);
  audio.say('adv:treasure');
}

