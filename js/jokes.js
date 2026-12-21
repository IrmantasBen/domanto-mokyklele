// Juokeliai: Giliukas papasakoja anekdotą, o palietus 😂 – kuo jis baigiasi.
import * as audio from './audio.js';
import { shuffle } from './data.js';
import { el, button, tap, animate } from './ui.js';
import { pic, mascot } from './art.js';

let loading = null, deck = [], pos = 0;
export function loadJokes() {
  if (!loading) loading = fetch('data/jokes.json').then(r => r.json()).catch(e => { loading = null; throw e; });
  return loading;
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
export function buildJokes(screen, jokes, { onBack, canGoOn }) {
  if (deck.length !== jokes.length) { deck = shuffle(jokes.map((_, i) => i)); pos = 0; }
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

  const cur = () => deck[pos];

  async function tell() {
    const my = ++turn;
    if (revealed) { await audio.say(`jk:${cur()}:a`, `jk:${cur()}:b`); return; }
    main.classList.remove('ready');
    await audio.say(`jk:${cur()}:a`);
    if (my === turn && screen.contains(card)) main.classList.add('ready');
  }
  async function reveal() {
    const my = ++turn;
    revealed = true;
    punch.classList.add('show');
    main.classList.remove('ready');
    main.innerHTML = '<span>➜</span>';
    audio.sfx.pop();
    await audio.say(`jk:${cur()}:b`);
    if (my !== turn || !screen.contains(card)) return;
    audio.sfx.laugh(); laughRain();
    animate(card, 'giggle', 700);
    main.classList.add('ready');
  }
  function go(d) {
    if (!canGoOn()) return;
    pos = (pos + d + deck.length) % deck.length;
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
    count.textContent = `${pos + 1} / ${deck.length}`;
    animate(card, 'joke-in', 350);
    tell();
  }

  screen.append(top, row, main, guide);
  show();
}
