// „Kūno rentgenas“: vaiko figūra, kurioje mygtukais perjungiami sluoksniai – oda, raumenys, griaučiai ir kitos sistemos.
// Palietus organą, jis suspindi ir apie jį papasakojama. Frazės: bs:f:<sistema>, bo:f:<organas>.
import * as audio from './audio.js';
import * as store from './store.js';
import { el, button, animate, tap, confetti } from './ui.js';
import { pic } from './art.js';
import { mascot } from './mascots.js';
import { VW, VH, ORGANS, SYSTEMS, SYSTEM_IDS, skinSVG, xraySVG, systemSVG, organLayer, spotsOf } from './body-art.js';
import { figure, nameOf } from './games/body.js';

export const LAYERS = ['oda', ...SYSTEM_IDS, 'organai'];
const INFO = { oda: ['Oda', '🧒', '#E8A06F'], organai: ['Visi organai', 'bd:plauciai', '#D8475B'] };
const info = id => INFO[id] || [SYSTEMS[id].name, 'bs:' + id, SYSTEMS[id].color];
const IN = { kraujotaka: ['sirdis'], nervai: ['smegenys'], kvepavimas: ['plauciai'], virskinimas: ['kepenys', 'skrandis', 'zarnynas'], slapimas: ['inkstai', 'pusle'], organai: Object.keys(ORGANS) };
const drawing = id => (id === 'oda' ? skinSVG() : id === 'organai' ? xraySVG(organLayer(IN.organai)) : systemSVG(id));
const seen = () => (store.getState().body ||= {});
export const bodySeen = () => LAYERS.filter(x => seen()[x]).length;

export function showBody(app) {
  if (!app.enter('world theme-body bd-screen', 'body', () => app.go('world:body'))) return;
  const { screen } = app, top = el('div', 'world-top'), main = el('div', 'bd-main'), list = el('div', 'bd-layers'), mid = el('div', 'bd-mid'), side = el('div', 'bd-talk');
  top.append(button('round home', '<span>⬅</span>', app.back), el('h2', 'world-title', 'Kūno rentgenas'));
  const m = mascot('small'), bubble = el('div', 'bubble'), card = el('div', 'bd-card organ');
  side.append(bubble, m, card); audio.setCaptionElement(bubble);
  screen._cleanup = audio.onSpeaking(on => m.classList.toggle('talking', on));
  let cur = null, say = 'bs:hi';
  const tell = id => { say = id; audio.say(id); };
  tap(m, () => audio.say(say));
  function open(id, quiet) {
    cur = id;
    list.querySelectorAll('.cur').forEach(n => n.classList.remove('cur')); list.querySelector(`[data-l="${id}"]`).classList.add('cur');
    mid.innerHTML = ''; card.innerHTML = ''; card.classList.remove('on');
    const { fig, zone } = figure(drawing(id), [VW, VH], 'live'); mid.appendChild(fig); animate(fig, 'scan', 900);
    for (const o of IN[id] || []) for (const z of spotsOf(o, id === 'organai')) tap(zone(o, z, 'tip'), () => {
      audio.sfx.pop(); card.innerHTML = ''; card.append(pic('bd:' + o), el('b', '', nameOf(o))); card.classList.add('on'); animate(card, 'pop', 400);
      tell('bo:f:' + o);
    });
    if (quiet) return;
    audio.sfx.flip(); tell('bs:f:' + id);
    if (!seen()[id]) {
      seen()[id] = 1; store.save(); list.querySelector(`[data-l="${id}"]`).classList.add('seen');
      if (bodySeen() === LAYERS.length) { audio.sfx.tada(); confetti(); }
    }
  }
  for (const id of LAYERS) {
    const [title, icon, color] = info(id), b = button('bd-layer' + (seen()[id] ? ' seen' : ''), '', () => open(id));
    b.dataset.l = id; b.style.setProperty('--c', color); b.append(pic(icon, icon.startsWith('bs:') ? 'slim' : ''), el('b', '', title)); list.appendChild(b);
  }
  main.append(list, mid, side); screen.append(top, main);
  open('oda', true);
  app.later(() => audio.say('bs:hi'), 350);
}
