// Cirkas: už bilietą rodomi trys atsitiktiniai numeriai su kaskart kitais artistais; vaikas ploja. Numeriai nesikartoja, kol neparodyti visi.
// Frazės: cir:<numeris> – ką skelbia vedėjas, cir:* – kita (tools/phrases-town.json).
import * as audio from './audio.js';
import * as store from './store.js';
import { FAMILY_IDS, pick, shuffle, sample } from './data.js';
import { el, button, wait, animate, confetti } from './ui.js';
import { avatar, pic } from './art.js';
import { MASCOTS, mascotSVG } from './mascots.js';
import { petSVG } from './pet-art.js';
import { payStars } from './pay.js';
import { ARENA } from './town-art.js';

export const TICKET = 10, ACTS_A_SHOW = 3;
const S = () => store.getState();
const at = (n, x, y, w, cls = '') => { n.className = `ca ${cls} ${n.className || ''}`; n.style.left = x + '%'; n.style.bottom = y + '%'; n.style.setProperty('--w', w); return n; };
const prop = (p, x, y, w, cls) => at(el('div', '', ''), x, y, w, cls).appendChild(pic(p)).parentNode;
// Numeris gauna sceną, artistų fabriką ir „laukti“ (grąžina netiesą, jei vaikas jau išėjo); užtrunka apie 6–8 s
export const ACTS = {
  async juggle({ add, star, sleep, sfx }) {
    const items = pick([['🍎', '🍌', '🍊', '🍐'], ['⚽', '🏀', '🎾', '🏐'], ['🍩', '🧁', '🍪', '🍰'], ['🥚', '🍅', '🥕', '🌽']]);
    add(star(0), 50, 8, 34, 'c-bob'); items.forEach((p, i) => { add(prop(p, 50, 34, 9, 'c-juggle')).style.setProperty('--i', i); });
    for (let i = 0; i < 12; i++) { sfx.count(i % 5 + 4); if (!await sleep(520)) return; }
  },
  async hoop({ add, star, sleep, sfx }) {
    add(prop('cir:hoop', 50, 16, 30, '')); const a = add(star(0), 8, 8, 27);
    for (let i = 0; i < 3; i++) { sfx.boing(); a.classList.remove('c-leap', 'c-leapb'); void a.offsetWidth; a.classList.add(i % 2 ? 'c-leapb' : 'c-leap'); if (!await sleep(1000)) return; sfx.sparkle(); if (!await sleep(1100)) return; }
  },
  async cycle({ add, star, sleep, sfx }) {
    const w = add(el('div'), 50, 6, 26, 'c-ride'); w.append(at(prop('cir:cycle', 50, 0, 'x'), 50, 0, 'x', 'in'), at(star(0), 50, 82, 'x', 'in small'));
    for (let i = 0; i < 6; i++) { sfx[i % 2 ? 'masinyte' : 'bell'](); if (!await sleep(1050)) return; }
  },
  async magic({ add, star, sleep, sfx }) {
    add(star(0), 26, 8, 30, 'c-bob'); add(prop('🎩', 62, 8, 24, 'c-flip'));
    for (const p of sample(['🐇', '🌈', '🦄', '🐘', '🍕', '🦜', '🐙', '🎂', '🚗', '🐳'], 3)) { sfx.drakonas(); if (!await sleep(600)) return; sfx.sparkle(); add(prop(p, 62, 30, 20, 'c-rise')); if (!await sleep(1500)) return; }
  },
  async trapeze({ add, star, sleep, sfx }) {
    const w = add(el('div', '', '<svg viewBox="0 0 100 150" preserveAspectRatio="none"><path d="M12 0 V146 M88 0 V146" stroke="#F3E3BE" stroke-width="2.5"/><rect x="4" y="142" width="92" height="7" rx="3" fill="#FFC531"/></svg>'), 50, 34, 30, 'c-swing'); w.appendChild(at(star(0), 50, -30, 'x', 'in'));
    for (let i = 0; i < 6; i++) { sfx.boing(); if (!await sleep(1050)) return; }
  },
  async cannon({ add, star, sleep, sfx }) {
    add(prop('cir:cannon', 14, 6, 28)); add(prop('cir:hay', 84, 2, 28)); const a = add(star(0), 14, 12, 23, 'c-hide');
    for (let i = 3; i > 0; i--) { sfx.snap(); const n = add(el('div', 'c-num', String(i)), 50, 50, 16); if (!await sleep(650)) return; n.remove(); }
    sfx.dinozauras(); a.classList.remove('c-hide'); a.classList.add('c-shot'); if (!await sleep(1700)) return; sfx.boing(); a.classList.add('c-land'); if (!await sleep(1700)) return;
  },
  async strong({ add, star, sleep, sfx }) {
    const a = add(star(0), 50, 8, 32), b = add(prop('cir:weight', 50, -14, 44));
    for (let i = 0; i < 2; i++) { sfx.meskiukas(); b.classList.add('c-try'); a.classList.add('c-shake'); if (!await sleep(900)) return; b.classList.remove('c-try'); if (!await sleep(500)) return; }
    b.classList.add('c-lift'); sfx.tada(); if (!await sleep(1300)) return;
    b.remove(); sfx.pop(); [38, 50, 62].forEach((x, i) => add(prop('🎈', x, 46 + i % 2 * 5, 13, 'c-up'))); a.classList.remove('c-shake'); a.classList.add('c-up'); if (!await sleep(2400)) return;
  },
  async dance({ add, star, sleep, sfx, drum }) {
    [26, 50, 74].forEach((x, i) => add(star(i), x, 8 - (i === 1 ? 4 : 0), 26, 'c-dance').style.setProperty('--i', i));
    for (let i = 0; i < 14; i++) { drum(i % 4 === 2 ? 'snare' : 'kick'); if (i % 2) sfx.note([523, 659, 784, 659][(i >> 1) % 4], 0.3); if (!await sleep(420)) return; }
  },
  async pyramid({ add, star, sleep, sfx }) {
    for (const [i, x, y] of [[0, 38, 6], [1, 62, 6], [2, 50, 42]]) { sfx.boing(); add(star(i), x, y, 24, 'c-drop c-w'); if (!await sleep(1000)) return; }
    const f = add(prop('🎩', 50, 82, 11, 'c-drop')); sfx.tada(); if (!await sleep(2600)) return; f.classList.add('c-shake'); if (!await sleep(500)) return;
  },
  async cake({ add, star, sleep, sfx }) {
    add(star(0), 20, 8, 29, 'c-bob'); const b = add(star(1), 78, 8, 29);
    for (let i = 0; i < 2; i++) { const c = add(prop('🍰', 30, 34, 12, 'c-throw')); sfx.flip(); if (!await sleep(850)) return; c.remove(); sfx.splash(); b.appendChild(at(prop('cir:splat', 50, 50, 'x'), 34 + i * 34, 46 - i * 12, 'x', 'in splat')); b.classList.add('c-shake'); if (!await sleep(1000)) return; b.classList.remove('c-shake'); }
    sfx.laugh(); if (!await sleep(1500)) return;
  },
  async bubbles({ add, star, sleep, sfx }) {
    const w = add(el('div'), 50, 6, 38, 'c-float'); w.append(at(star(0), 50, 12, 'x', 'in small'), at(prop('cir:bubble', 50, 0, 'x'), 50, 0, 'x', 'in'));
    for (let i = 0; i < 7; i++) { add(prop('cir:bubble', 12 + Math.random() * 76, 4, 6 + Math.random() * 8, 'c-up')); sfx.pop(); if (!await sleep(850)) return; }
    w.remove(); sfx.pop(); add(star(0), 50, 8, 30, 'c-drop'); if (!await sleep(900)) return;
  },
  async vanish({ add, star, sleep, sfx }) {
    let a = add(star(0), 50, 8, 28);
    for (let i = 1; i < 3; i++) { if (!await sleep(500)) return; const b = add(prop('cir:box', 50, 6, 36, 'c-drop')); sfx.boing(); if (!await sleep(900)) return; b.classList.add('c-shake'); sfx.drakonas(); if (!await sleep(800)) return; a.remove(); a = add(star(i), 50, 8, 28); b.classList.add('c-up'); sfx.tada(); if (!await sleep(1300)) return; }
  },
};
export const ACT_IDS = Object.keys(ACTS);
function program() {                                            // trys numeriai be pasikartojimų
  const c = S().circus, out = [];
  while (out.length < ACTS_A_SHOW) { if (!c.bag.length) c.bag = shuffle(ACT_IDS.filter(x => !out.includes(x))); out.push(c.bag.shift()); }
  return out;
}

export function showCircus(app, back) {
  if (!app.enter('circus', 'circus', back)) return;
  const { screen } = app, c = S().circus, p = S().pet;
  const stage = el('div', 'c-stage', ARENA), act = el('div', 'c-act'), cap = el('div', 'bubble c-cap'), crowd = el('div', 'c-crowd'), ctrl = el('div', 'c-ctrl');
  FAMILY_IDS.forEach((id, i) => { const a = avatar(id, 'c-seat'); a.style.animationDelay = -i * 0.13 + 's'; crowd.appendChild(a); });
  stage.append(act, crowd); screen.append(stage, cap, button('round home', '<span>⬅</span>', app.back), el('div', 'pill stars c-money', `⭐ <b>${store.purse()}</b>`), ctrl);
  let alive = true; screen._cleanup = () => { alive = false; };
  audio.setCaptionElement(cap);
  const clap = button('c-clap', '👏', () => {
    audio.sfx.clapping(0.8); crowd.classList.add('joy'); clearTimeout(crowd._t); crowd._t = setTimeout(() => crowd.classList.remove('joy'), 1200);
    for (let i = 0; i < 4; i++) { const x = el('i', 'c-pop', ['👏', '❤️', '⭐', '🎉'][i]); x.style.left = 10 + Math.random() * 80 + '%'; stage.appendChild(x); setTimeout(() => x.remove(), 1400); }
  });

  act.append(at(pic('cir:ticket'), 50, 30, 30, 'c-bob'));
  const buy = button('c-buy' + (store.purse() < TICKET ? ' far' : ''), `<b>▶ ⭐ ${TICKET}</b>`, () => {
    if (store.purse() < TICKET) { audio.sfx.bad(); audio.say('cir:ticket', 'pet:poor'); return; }
    payStars({ node: pic('cir:ticket'), price: TICKET, say: ['cir:ticket'], onPaid() { store.spend(TICKET); c.n++; const list = program(); store.save(); screen.querySelector('.c-money b').textContent = store.purse(); run(list); } });
  });
  ctrl.append(buy);
  app.later(() => audio.say('tw:n:circus', c.n ? 'cir:again' : 'cir:come'), 300);

  async function run(list) {
    ctrl.replaceChildren(clap); act.innerHTML = ''; audio.sfx.tada(); confetti(50);
    await audio.say('cir:hi'); if (!alive) return;
    // vieno numerio žvaigždė – vaiko augintinis, jei jis namie
    const mine = p?.stage && !p.trip ? Math.floor(Math.random() * list.length) : -1, all = shuffle(MASCOTS.map(m => m.id));
    for (const [k, id] of list.entries()) {
      act.innerHTML = '';
      const cast = [0, 1, 2].map(i => (k === mine && !i ? petSVG(p.kind, p.color, p.stage, p.wear) : mascotSVG(all[(k * 3 + i) % all.length])));
      await audio.say(k === mine ? 'cir:pet' : null, 'cir:' + id); if (!alive) return;
      const sleep = async ms => { await wait(ms); return alive; };
      await ACTS[id]({ sleep, sfx: audio.sfx, drum: d => audio.drum(d), star: i => el('div', 'c-star', cast[i]), add: (n, x, y, w, cls = '') => { if (x != null) at(n, x, y, w, cls); act.appendChild(n); return n; } });
      if (!alive) return;
      audio.sfx.clapping(1.2); animate(clap, 'pop', 400); audio.say('cir:clap');
      await new Promise(res => { const n = button('big next', k < list.length - 1 ? '▶' : '✔', () => { n.remove(); res(); }); ctrl.append(n); }); if (!alive) return;
    }
    act.innerHTML = '';
    sample(all, 5).forEach((m, i) => act.append(at(el('div', 'c-star', mascotSVG(m)), 14 + i * 18, 8, 19, 'c-bow')));
    audio.sfx.tada(3); confetti(120); audio.say('cir:end');
    ctrl.append(button('big next', '✔', app.back));
  }
}
export const CIRCUS_PHRASES = [...ACT_IDS.map(id => 'cir:' + id), 'cir:hi', 'cir:come', 'cir:again', 'cir:pet', 'cir:clap', 'cir:end', 'cir:ticket'];
