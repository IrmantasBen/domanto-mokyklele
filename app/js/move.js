// Judėjimo pertraukėlė: vedlys rodo pratimą ir kartu skaičiuoja. Frazės – mv:<id>.
import * as audio from './audio.js';
import * as store from './store.js';
import * as music from './music.js';
import { sample, shuffle } from './data.js';
import { el, button, tap, wait, burst, confetti, overlay } from './ui.js';
import { mascot } from './mascots.js';
import * as praise from './praise.js';

// n – kiek kartų (skaičiuojama balsu), sec – kiek sekundžių, be jų – reikia atnešti ar padaryti ir paspausti ✔
const MOVES = [
  { id: 'frog', icon: '🐸', n: 5, a: 'jump' }, { id: 'clap', icon: '👏', n: 10, a: 'stretch' }, { id: 'squat', icon: '🏋️', n: 5, a: 'squat' },
  { id: 'spin', icon: '🌀', n: 3, a: 'spin' }, { id: 'reach', icon: '🙌', n: 5, a: 'stretch' }, { id: 'stork', icon: 'stork', n: 10, a: 'sway' },
  { id: 'kick', icon: '⚽', n: 5, a: 'sway' }, { id: 'toes', icon: '🦶', n: 5, a: 'squat' }, { id: 'star', icon: '⭐', n: 8, a: 'jump' },
  { id: 'leg', icon: '🦩', n: 10, a: 'lean' }, { id: 'leg2', icon: '🦩', n: 10, a: 'lean2' },
  { id: 'run', icon: '🏃', sec: 15, a: 'run' }, { id: 'statue', icon: '🗿', sec: 8, a: '' }, { id: 'dance', icon: '🕺', sec: 20, a: 'dance', music: true },
  { id: 'plane', icon: '✈️', sec: 12, a: 'fly' }, { id: 'bear', icon: '🐻', sec: 12, a: 'sway' }, { id: 'snake', icon: '🐍', sec: 12, a: 'sway' }, { id: 'shake', icon: '💦', sec: 10, a: 'run' },
  { id: 'red', icon: 'color:#F2343B' }, { id: 'blue', icon: 'color:#2F6BFF' }, { id: 'green', icon: 'color:#22B24C' }, { id: 'round', icon: '⚪' }, { id: 'soft', icon: '🧸' },
];
const CALM = [{ id: 'breathe', icon: '🌬️', sec: 14, a: 'breathe' }, { id: 'water', icon: '🥛' }, { id: 'hug', icon: '🤗' }];
export const MOVE_IDS = [...MOVES, ...CALM].map(m => m.id);

function plan(count) {
  if (count <= 2) return sample(MOVES.filter(m => m.n || m.sec), count);
  const act = MOVES.filter(m => m.n || m.sec), fetch = MOVES.filter(m => !m.n && !m.sec);
  return [...shuffle([...sample(act, count - 2), ...sample(fetch, 1)]), sample(CALM, 1)[0]];
}

// Grąžina true, kai atlikti visi pratimai, false – jei vaikas išėjo. back – kur grįžti paspaudus ⬅
export function playMoves(app, { count = 5, back = app.hub, only } = {}) {
  return new Promise(resolve => {
    let alive = true;
    const quit = () => { if (!alive) return; alive = false; resolve(false); back(); };
    if (!app.enter('move theme-move', 'move', quit)) { resolve(false); return; }
    const { screen } = app, list = only ? [...MOVES, ...CALM].filter(m => only.includes(m.id)) : plan(count);
    const top = el('div', 'topbar'), dots = el('div', 'dots', '<i></i>'.repeat(list.length));
    let ids = [], step = 0;                    // step – kad praleistas pratimas nebeskaičiuotų toliau
    top.append(button('round home', '<span>⬅</span>', app.back), dots, button('round replay', '<span>🔊</span>', () => audio.say(...ids)));
    const stage = el('div', 'move-stage'), text = el('p', 'move-text');
    const m = mascot('move-guide'), icon = el('div', 'move-icon'), num = el('div', 'move-num');
    stage.append(icon, m, num);
    const ok = button('ok-btn move-ok', '✔');
    screen.append(top, text, stage, ok);
    audio.setCaptionElement(null);
    const off = audio.onSpeaking(on => m.classList.toggle('talking', on));
    screen._cleanup = () => { alive = false; off(); music.stop(); resolve(false); };

    (async () => {
      for (let i = 0; i < list.length; i++) {
        const mv = list[i];
        let done;
        const pressed = new Promise(r => { done = r; });
        ok._go = done;
        ids = ['mv:' + mv.id];
        text.textContent = audio.phraseText('mv:' + mv.id);
        icon.innerHTML = ''; icon.appendChild(app.icon(mv.icon));
        num.textContent = ''; num.style.removeProperty('--sec'); num.className = 'move-num';
        m.className = 'mascot move-guide'; ok.classList.remove('ready');
        await audio.say(...ids);
        if (!alive) return;
        if (mv.n || mv.sec) await Promise.race([pressed, run(mv, ++step)]);
        else { ok.classList.add('ready'); await pressed; }
        step++;
        if (!alive) return;
        music.stop();
        m.className = 'mascot move-guide';
        audio.sfx.good(); burst(m); dots.children[i].classList.add('on');
        await audio.say(praise.forMove());
        if (!alive) return;
      }
      alive = false;
      screen._cleanup = null; off();
      store.addStars('move', 1); store.emit('move');
      store.breakDone();
      resolve(true);
    })();
    tap(ok, () => ok._go?.());

    async function run(mv, my) {
      if (mv.a) m.classList.add('mv-' + mv.a);
      if (mv.n) {
        num.classList.add('show');
        for (let k = 1; k <= mv.n && alive && my === step; k++) {
          num.textContent = k;
          await Promise.all([audio.say('n:' + k), wait(1050)]);
        }
        return;
      }
      if (mv.music) music.play(true);
      num.classList.add('show', 'ring');
      for (let s = mv.sec; s > 0 && alive && my === step; s--) {
        num.textContent = s; num.style.setProperty('--left', s / mv.sec);
        await wait(1000);
      }
    }
  });
}

export async function showMove(app, done = app.hub) {
  if (!await playMoves(app)) return;
  audio.sfx.tada(); confetti();
  const { card, close } = overlay('reward');
  card.append(el('div', 'reward-sticker', '🤸'), el('div', 'reward-label', 'Puikiai pajudėjai!'), button('big next', '✔', () => { audio.stop(); close(); done(); }));
  audio.say('mv:end');
}
