// Juokeliai: vedlys papasakoja anekdotą, o palietus 😂 – kuo jis baigiasi.
import * as audio from './audio.js';
import { shuffle } from './data.js';
import { el, button, tap, animate } from './ui.js';
import { pic } from './art.js';
import { mascot } from './mascots.js';

// Du atskiri rinkiniai: balso frazės jk:<nr>:a/b ir jk2:<nr>:a/b
export const JOKE_SETS = [
  { id: 'jk', file: 'data/jokes.json', title: 'Pirmieji juokeliai', icon: '😂' },
  { id: 'jk2', file: 'data/jokes2.json', title: 'Nauji juokeliai', icon: '🤣' },
];
const loading = {}, decks = {};          // rinkinys -> įkelti juokeliai; rinkinys -> { order, pos }
export function loadJokes(set) {
  if (!loading[set.id]) loading[set.id] = fetch(set.file).then(r => r.json()).catch(e => { delete loading[set.id]; throw e; });
  return loading[set.id];
}

function laughRain() {
  const layer = el('div', 'fx-layer');
  document.body.appendChild(layer);
  for (let i = 0; i < 16; i++) {
    const s = el('i', 'laugh', ['😂', '🤣', '😄', '😆'][i % 4]);
    s.style.left = (i * 6.2 + Math.random() * 4) + 'vw';
    s.style.animationDelay = Math.random() * 0.5 + 's';
    layer.appendChild(s);
  }
  setTimeout(() => layer.remove(), 3200);
}

// canGoOn – ar dar nesibaigė dienos žaidimo laikas (jei baigėsi, pati parodo poilsio ekraną)
export function buildJokes(screen, set, jokes, { onBack, canGoOn }) {
  const deck = decks[set.id] ||= { order: shuffle(jokes.map((_, i) => i)), pos: 0 };
  let turn = 0, revealed = false;

  const top = el('div', 'topbar');
  const count = el('div', 'joke-count');
  const replay = button('round replay', '<span>🔊</span>', () => tell());
  top.append(button('round home', '<span>⬅</span>', onBack), count, replay);

  const row = el('div', 'joke-row');
  const card = el('div', 'joke-card');
  const pics = el('div', 'joke-pics'), setup = el('p', 'joke-a'), punch = el('p', 'joke-b');
  card.append(pics, setup, punch);
  const prev = button('round joke-nav', '<span>◀</span>', () => go(-1));
  const next = button('round joke-nav', '<span>▶</span>', () => go(1));
  row.append(prev, card, next);
  const main = button('joke-main', '', () => { if (revealed) go(1); else reveal(); });

  const guide = el('div', 'guide');
  const m = mascot('small');
  guide.appendChild(m);
  tap(m, () => tell());
  const offSpeak = audio.onSpeaking(on => m.classList.toggle('talking', on));
  screen._cleanup = offSpeak;

  const cur = () => deck.order[deck.pos];
  const line = part => `${set.id}:${cur()}:${part}`;

  async function tell() {
    const my = ++turn;
    if (revealed) { await audio.say(line('a'), line('b')); return; }
    main.classList.remove('ready');
    await audio.say(line('a'));
    if (my === turn && screen.contains(card)) main.classList.add('ready');
  }
  async function reveal() {
    const my = ++turn;
    revealed = true;
    punch.classList.add('show');
    main.classList.remove('ready');
    main.innerHTML = '<span>➜</span>';
    audio.sfx.pop();
    await audio.say(line('b'));
    if (my !== turn || !screen.contains(card)) return;
    audio.sfx.laugh(); laughRain();
    animate(card, 'giggle', 700);
    main.classList.add('ready');
  }
  function go(d) {
    if (!canGoOn()) return;
    deck.pos = (deck.pos + d + jokes.length) % jokes.length;
    audio.sfx.tap();
    show();
  }
  function show() {
    const j = jokes[cur()];
    revealed = false;
    pics.innerHTML = '';
    j.p.forEach(p => pics.appendChild(pic(p)));
    setup.textContent = j.a;
    punch.textContent = j.b;
    punch.classList.remove('show');
    main.innerHTML = '<span>😂</span><b>?</b>';
    count.textContent = `${set.icon} ${deck.pos + 1} / ${jokes.length}`;
    animate(card, 'joke-in', 350);
    tell();
  }

  screen.append(top, row, main, guide);
  show();
}
