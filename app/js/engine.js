// Žaidimo raundo variklis: viršutinė juosta, vedlys su užrašu, užduotys, apdovanojimas.
import * as audio from './audio.js';
import * as store from './store.js';
import * as learn from './learn.js';
import * as praise from './praise.js';
import { el, button, tap, wait, animate, burst, confetti, overlay } from './ui.js';
import { mascot } from './mascots.js';
import { ALBUMS, STICKERS } from './data.js';
import { stickerFace, progress } from './albums.js';

// Paleidžia žaidimą ekrane `screen`. Grąžina 'again' | 'next' | 'back' | 'abort'.
// opts (nuotykiui ir pasakoms): level, tasks – kitas lygis ar trumpesnis raundas; short – be lygių atrakinimo ir lipduko
export async function runGame(screen, game, opts = {}) {
  screen.innerHTML = '';
  screen.className = 'screen game-screen theme-' + game.world;

  const top = el('div', 'topbar');
  const homeBtn = button('round home', '<span>⬅</span>');
  const dots = el('div', 'dots');
  const replay = button('round replay', '<span>🔊</span>');
  top.append(homeBtn, dots, replay);

  const guide = el('div', 'guide');
  const m = mascot('small');
  const bubble = el('div', 'bubble');
  guide.append(m, bubble);

  const stage = el('div', 'stage');
  screen.append(top, stage, guide);

  const level = opts.level || store.level(game.id);
  const tasks = game.tasksFor ? game.tasksFor(level) : Math.min(game.tasks || 5, opts.tasks || 99);
  for (let i = 0; i < tasks; i++) dots.appendChild(el('i'));

  let alive = true, mistakes = 0, done = 0, missed = false, promptIds = [];       // missed – šioje užduotyje jau klysta
  let abortResolve;
  const aborted = new Promise(r => (abortResolve = r));
  const offSpeak = audio.onSpeaking(on => m.classList.toggle('talking', on));
  audio.setCaptionElement(bubble);

  const api = {
    level,
    tasks,
    stage,
    screen,
    get alive() { return alive; },
    get mistakes() { return mistakes; },
    clear() { stage.innerHTML = ''; stage.className = 'stage'; },
    async say(...ids) { if (alive) await audio.say(...ids); },
    async prompt(...ids) { promptIds = ids.flat(); if (alive) await audio.say(...promptIds); },
    setPrompt(...ids) { promptIds = ids.flat(); },
    // Teisingai: efektas + (pirma pre frazės, pvz. skaičius) + pagyrimas
    async correct(node, pre = []) {
      const p = praise.forAnswer({ world: game.world, retried: missed }); missed = false;
      audio.sfx[p.streak ? 'cheer' : 'good'](); burst(node);
      if (node) animate(node, 'pop', 500);
      animate(m, 'joy', 900);
      if (p.streak) streakBadge(screen, p.streak);
      await api.say(...pre, p.id);
    },
    wrong(node) {
      mistakes++; missed = true;
      audio.sfx.bad();
      if (node) animate(node, 'shake', 500);
      api.say(praise.tryAgainId());
    },
    mistake() { mistakes++; missed = true; },
    step() {
      const d = dots.children[done];
      if (d) { d.classList.add('on'); animate(d, 'pop', 400); }
      done++;
    },
    wait: ms => wait(ms),
    // Pasirinkimai: choices = [{node, correct, say, onPick, key}] – grąžina Promise, kai pasirenkamas teisingas.
    // learnKey – ko čia mokomasi (pvz., 'l:Š'): įsimenama, ar atsakyta iš karto ir su kuo supainiota (js/learn.js)
    choose(choices, cls = '', learnKey = null) {
      return new Promise(resolve => {
        const box = el('div', 'choices ' + cls);
        let finished = false, first = true;
        for (const c of choices) {
          const b = el('button', 'choice');
          b.dataset.ok = c.correct ? 1 : 0;
          b.appendChild(c.node);
          tap(b, async () => {
            if (finished || !alive || b.classList.contains('off')) return;
            c.onPick?.();
            if (first && learnKey) learn.note(learnKey, !!c.correct, c.key);
            first = false;
            if (c.correct) {
              finished = true;
              b.classList.add('right');
              box.classList.add('solved');
              await api.correct(b, c.say || []);
              resolve(b);
            } else {
              api.wrong(b);
              b.classList.add('off');
            }
          });
          box.appendChild(b);
        }
        stage.appendChild(box);
      });
    },
  };

  tap(replay, () => { if (promptIds.length) audio.say(...promptIds); });
  tap(m, () => { if (promptIds.length) audio.say(...promptIds); });
  const abort = () => { alive = false; audio.stop(); abortResolve('abort'); };
  screen._abort = abort;
  tap(homeBtn, abort);

  // žaidimui netikėtai sugedus grįžtama į meniu, o ne paliekamas neveikiantis langas
  const result = await Promise.race([game.play(api).then(() => 'done', e => { console.error('Žaidimo klaida', game.id, e); return 'abort'; }), aborted]);
  offSpeak();
  audio.setCaptionElement(null);
  if (result === 'abort') { alive = false; return 'abort'; }

  alive = false;
  screen._abort = null;
  await wait(400);
  if (opts.short) {
    const stars = store.starsFor(tasks, mistakes);
    store.addStars(game.id, stars);
    store.logRound(game.id, tasks, mistakes, stars);
    return reward({ stars, short: true });
  }
  const res = store.finishRound(game.id, tasks, mistakes);
  return reward(res);
}

// Ženklelis „5 iš eilės!“
function streakBadge(screen, n) {
  screen.querySelector('.streak')?.remove();
  const b = el('div', 'streak', `🔥 <b>${n}</b> iš eilės!`);
  screen.appendChild(b); confetti(26);
  setTimeout(() => b.remove(), 2200);
}

// Apdovanojimas raundo pabaigoje
async function reward({ stars, sticker, isNew, shiny, album, albumDone, newLevel, nextLevel, short }) {
  audio.sfx.tada(stars);
  confetti(stars >= 3 ? 110 : 80);
  const { card, close } = overlay('reward'), notes = store.takeNotes();        // ką raundas davė augintiniui ir misijoms
  const extra = notes.length ? el('div', 'reward-notes', notes.map(n => `<span>${n.html}</span>`).join('')) : '', spoken = notes.map(n => n.say).filter(Boolean).slice(0, 1);
  const starsRow = el('div', 'reward-stars');
  for (let i = 0; i < 3; i++) {
    const s = el('span', 'rstar' + (i < stars ? ' on' : ''), '★');
    s.style.animationDelay = 0.25 + i * 0.25 + 's';
    starsRow.appendChild(s);
  }
  const row = el('div', 'reward-buttons');
  const again = button('big again', '↻');
  const next = button('big next', '✔');
  if (short) {
    row.append(next);
    card.append(starsRow, extra, row);
    audio.say(praise.endId(stars, true), ...spoken);
    return new Promise(resolve => tap(next, () => { audio.stop(); close(); resolve('back'); }));
  }
  const st = el('div', 'reward-sticker' + (isNew ? ' new' : '') + (shiny ? ' shiny' : ''));
  st.appendChild(stickerFace(STICKERS[sticker]));
  const p = progress(album), n = shiny ? p.shiny : p.n;
  const label = el('div', 'reward-label', shiny ? '✨ Blizgantis lipdukas!' : isNew ? 'Naujas lipdukas!' : 'Lipdukas!');
  row.append(again, next);
  card.append(starsRow, st, label);
  if (isNew) card.append(el('div', 'reward-album', albumDone ? `🎁 Albumas „${ALBUMS[album].name}“ pilnas! Dovana laukia albumų lentynoje` : `📒 ${ALBUMS[album].name}: ${n} / ${p.all}`));
  if (newLevel) card.append(el('div', 'reward-unlock', `🔓 Atrakintas ${newLevel} lygis!`));
  card.append(extra, row);
  let up = null;
  if (nextLevel) {
    up = button('big nextlvl' + (newLevel ? ' fresh' : ''), `<span>${nextLevel}</span><small>➜</small>`);
    row.append(up);
  }
  audio.say(praise.endId(stars), newLevel ? 'lvl:new' + newLevel : null, albumDone && !shiny ? 'alb:full' : null, ...spoken);
  return new Promise(resolve => {
    if (up) tap(up, () => { audio.stop(); close(); resolve('next'); });
    tap(again, () => { audio.stop(); close(); resolve('again'); });
    tap(next, () => { audio.stop(); close(); resolve('back'); });
  });
}
