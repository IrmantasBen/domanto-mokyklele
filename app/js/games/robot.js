// Vesk robotuką: vaikas iš rodyklių sudėlioja kelią ir tik tada paleidžia – pirmoji pažintis su programavimu.
import { shuffle, sample, rnd, pick } from '../data.js';
import { el, tap, animate, wait } from '../ui.js';
import { avatar, pic } from '../art.js';
import * as audio from '../audio.js';

const DIR = { up: [-1, 0, '⬆️'], right: [0, 1, '➡️'], down: [1, 0, '⬇️'], left: [0, -1, '⬅️'] };
const BLOCKS = ['🌳', '🌵', '🧱', '🌲'];
const GOALS = ['mikas', 'benas', 'domantas', 'senelis', 'mociute', 'vytis'];

// Trumpiausias kelias (BFS) – krypčių sąrašas arba null
function shortest(cols, rows, start, goal, blocked) {
  const key = (r, c) => r * cols + c, from = new Map([[key(...start), null]]), q = [start];
  while (q.length) {
    const [r, c] = q.shift();
    if (r === goal[0] && c === goal[1]) {
      const path = []; let k = key(r, c);
      while (from.get(k)) { const [p, d] = from.get(k); path.unshift(d); k = p; }
      return path;
    }
    for (const d of Object.keys(DIR)) {
      const nr = r + DIR[d][0], nc = c + DIR[d][1], k = key(nr, nc);
      if (nr < 0 || nc < 0 || nr >= rows || nc >= cols || blocked.has(k) || from.has(k)) continue;
      from.set(k, [key(r, c), d]); q.push([nr, nc]);
    }
  }
  return null;
}

function makeTask(level) {
  if (level < 3) {
    const [cols, rows, nBlocks, lo, hi, slots] = level === 1 ? [4, 3, 0, 3, 3, 5] : [5, 4, 6, 4, 6, 8];
    for (;;) {
      const cells = shuffle(Array.from({ length: cols * rows }, (_, i) => i));
      const at = i => [Math.floor(i / cols), i % cols];
      const start = at(cells[0]), goal = at(cells[1]), blocked = new Set(cells.slice(2, 2 + nBlocks));
      const p = shortest(cols, rows, start, goal, blocked);
      if (!p || p.length < lo || p.length > hi) continue;
      // 2 lygyje kelyje turi būti bent vienas posūkis
      if (level === 2 && !p.some((d, i) => i && d !== p[i - 1])) continue;
      return { cols, rows, start, goal, blocked, slots, solution: p.map(d => ({ d, n: 1 })) };
    }
  }
  // 4 lygis: pirma baterija, tada draugas. Kelias trumpiausias, telpa į 8 vietas.
  if (level === 4) {
    const cols = 6, rows = 4;
    for (;;) {
      const cells = shuffle(Array.from({ length: cols * rows }, (_, i) => i)), at = i => [Math.floor(i / cols), i % cols];
      const start = at(cells[0]), goal = at(cells[1]), bat = at(cells[2]), blocked = new Set(cells.slice(3, 10));
      const p1 = shortest(cols, rows, start, bat, new Set([...blocked, cells[1]])), p2 = p1 && shortest(cols, rows, bat, goal, blocked);
      const direct = shortest(cols, rows, start, goal, blocked);
      if (!p1 || !p2 || p1.length < 2 || p2.length < 2 || p1.length + p2.length < 5 || p1.length + p2.length > 8 || p1.length + p2.length === direct.length) continue;
      return { cols, rows, start, goal, blocked, bat, slots: 8, solution: [...p1, ...p2].map(d => ({ d, n: 1 })) };
    }
  }
  // 3 ir 5 lygis: ilgos atkarpos, o vietos programoje tik tiek, kiek atkarpų – prireikia „pakartok“ (5 lygyje dar ir baterija)
  const cols = level === 5 ? 7 : 6, rows = level === 5 ? 5 : 4;
  for (;;) {
    const segs = level === 5 ? 3 + rnd(2) : 2 + rnd(2), start = [rnd(rows), rnd(cols)];
    let [r, c] = start, horiz = Math.random() < 0.5;
    const seen = new Set([r * cols + c]), solution = [];
    let ok = true, bat = null;
    for (let s = 0; s < segs && ok; s++) {
      if (level === 5 && s === segs - 1) bat = [r, c];                       // baterija – ties paskutiniu posūkiu
      const d = horiz ? pick(['left', 'right']) : pick(['up', 'down']), n = 2 + rnd(horiz ? 3 : 2);
      for (let i = 0; i < n; i++) {
        r += DIR[d][0]; c += DIR[d][1];
        if (r < 0 || c < 0 || r >= rows || c >= cols || seen.has(r * cols + c)) { ok = false; break; }
        seen.add(r * cols + c);
      }
      solution.push({ d, n }); horiz = !horiz;
    }
    if (!ok) continue;
    const free = Array.from({ length: cols * rows }, (_, i) => i).filter(i => !seen.has(i));
    return { cols, rows, start, goal: [r, c], blocked: new Set(sample(free, level === 5 ? 11 : 6)), bat, slots: segs, solution };
  }
}

export const robot = {
  id: 'robot', world: 'logic', tasks: 4,
  async play(api) {
    api.screen.classList.add('cap-top');
    const goals = shuffle(GOALS);
    for (let t = 0; t < api.tasks; t++) {
      api.clear();
      const task = makeTask(api.level), who = goals[t % goals.length], loops = api.level === 3 || api.level === 5;
      const { cols, rows, start, goal, blocked, slots, bat } = task;
      const board = el('div', 'rb-board');
      board.style.setProperty('--cols', cols); board.style.setProperty('--rows', rows);
      board._solution = task.solution;
      const place = (n, [r, c]) => { n.style.left = `calc(var(--rc) * ${c})`; n.style.top = `calc(var(--rc) * ${r})`; };
      for (let i = 0; i < cols * rows; i++) {
        const cell = el('div', 'rb-cell' + ((Math.floor(i / cols) + i % cols) % 2 ? ' alt' : ''));
        if (blocked.has(i)) cell.appendChild(pic(BLOCKS[i % BLOCKS.length]));
        board.appendChild(cell);
      }
      const target = el('div', 'rb-token goal'); target.appendChild(avatar(who)); place(target, goal);
      const hero = el('div', 'rb-token hero'); hero.append(avatar('azuolas'), el('i', '', '🤖')); place(hero, start);
      const battery = bat && el('div', 'rb-token rb-bat', '🔋');
      if (bat) { place(battery, bat); board.appendChild(battery); }
      board.append(target, hero);

      let prog = [], running = false;
      const strip = el('div', 'rb-prog');
      const draw = () => {
        strip.innerHTML = '';
        for (let i = 0; i < slots; i++) {
          const s = el('button', 'rb-step' + (prog[i] ? ' on' : ''), prog[i] ? `<span>${DIR[prog[i].d][2]}</span>${prog[i].n > 1 ? `<b>×${prog[i].n}</b>` : ''}` : '');
          if (prog[i]) tap(s, () => { if (!running) { prog.splice(i, 1); audio.sfx.flip(); draw(); } });
          strip.appendChild(s);
        }
        board.dataset.state = running ? 'run' : 'edit';
      };
      const pad = el('div', 'rb-pad');
      for (const d of Object.keys(DIR)) {
        const b = el('button', 'rb-key k-' + d, DIR[d][2]);
        b.dataset.d = d;
        b.addEventListener('pointerdown', () => {
          if (running || !api.alive) return;
          if (prog.length >= slots) { audio.sfx.bad(); animate(strip, 'shake', 400); api.say(loops ? 'rob:repeat' : 'rob:full'); return; }
          prog.push({ d, n: 1 }); audio.sfx.tap(); draw();
        });
        pad.appendChild(b);
      }
      if (loops) {
        const rep = el('button', 'rb-key rb-rep', '🔁');
        rep.addEventListener('pointerdown', () => {
          if (running || !api.alive || !prog.length) return;
          const s = prog[prog.length - 1]; s.n = s.n % 5 + 1; audio.sfx.count(s.n); draw();
        });
        pad.appendChild(rep);
      }

      await new Promise(resolve => {
        const go = el('button', 'btn ok-btn rb-go', '▶');
        const del = el('button', 'rb-del', '⌫');
        tap(del, () => { if (!running && prog.length) { prog.pop(); audio.sfx.flip(); draw(); } });
        tap(go, async () => {
          if (running || !api.alive) return;
          if (!prog.length) { audio.sfx.bad(); api.say('rob:how'); return; }
          running = true; draw(); audio.stop();
          let [r, c] = start, fail = '', charged = !bat;
          walk: for (let i = 0; i < prog.length; i++) {
            strip.children[i].classList.add('now');
            for (let k = 0; k < prog[i].n; k++) {
              const nr = r + DIR[prog[i].d][0], nc = c + DIR[prog[i].d][1];
              if (nr < 0 || nc < 0 || nr >= rows || nc >= cols || blocked.has(nr * cols + nc)) { fail = 'rob:wall'; break walk; }
              r = nr; c = nc; place(hero, [r, c]); audio.sfx.count(i + k);
              await wait(430);
              if (!api.alive) return;
              if (!charged && r === bat[0] && c === bat[1]) { charged = true; battery.classList.add('got'); audio.sfx.sparkle(); }
              if (r === goal[0] && c === goal[1]) { if (charged) { resolve(); return; } fail = 'rob:bat'; break walk; }
            }
            strip.children[i].classList.remove('now');
          }
          api.mistake(); audio.sfx.bad(); animate(hero.firstChild, 'shake', 500);
          api.say(fail || 'rob:short');
          await wait(900);
          if (!api.alive) return;
          battery?.classList.remove('got');
          place(hero, start); running = false; draw();
        });
        const top = el('div', 'rb-top'), bottom = el('div', 'rb-bottom');
        top.append(board, pad); bottom.append(strip, del, go);
        draw();
        api.stage.append(top, bottom);
        const extra = [bat ? 'rob:bat' : null, loops ? 'rob:repeat' : null].filter(Boolean);
        api.setPrompt('rob:' + who, 'rob:how', ...extra);
        api.say('rob:' + who, t === 0 && api.level < 4 ? 'rob:how' : null, ...(t < 2 ? extra : extra.slice(0, bat ? 1 : 0)));
      });
      hero.classList.add('there');
      await api.correct(target, ['fam:' + who]);
      api.step();
    }
  },
};
