// „Išlaisvink mašiną“ – stumdomas galvosūkis 6 × 6: mašinos juda tik pirmyn ir atgal, raudona turi išvažiuoti pro vartus dešinėje.
// Galvosūkiai sugeneruoti iš anksto (tools/parking-gen.js), o solve() naudojamas užuominai 💡 ir testui.
import { shuffle, sample } from '../data.js';
import { el, button, tap, wait, animate } from '../ui.js';
import { avatar } from '../art.js';
import * as audio from '../audio.js';
import { PUZZLES } from './parking-data.js';

export const N = 6, EXIT = 2;                          // vartai – trečioje eilutėje
const PAINT = ['#3D8BFF', '#FFB300', '#22B573', '#9B6BFF', '#FF7A2E', '#14B8C4', '#F06FB0', '#7A8699', '#8BC34A', '#B0764A', '#5468D4', '#E0C22F', '#4DB6AC'];

// Lenta – 36 ženklai: „.“ tuščia, A – raudona mašina, kitos raidės – kitos mašinos
export function parse(str) {
  const cars = [];
  for (const ch of [...new Set(str.replace(/\./g, ''))].sort()) {
    const cells = [...str].flatMap((x, i) => (x === ch ? [i] : []));
    cars.push({ ch, r: Math.floor(cells[0] / N), c: cells[0] % N, len: cells.length, h: cells[1] === cells[0] + 1 });
  }
  return cars;
}

// Trumpiausias sprendimas: [[mašinos nr., poslinkis], …]; vienas ėjimas – vienos mašinos pastūmimas per kiek nori langelių
export function solve(cars) {
  const pos0 = cars.map(k => (k.h ? k.c : k.r)), goal = N - cars[0].len;
  const seen = new Map([[pos0.join(), null]]);
  let layer = [pos0];
  while (layer.length) {
    const next = [];
    for (const pos of layer) {
      if (pos[0] === goal) {
        const moves = [];
        for (let k = pos.join(), s; (s = seen.get(k)); k = s.from) moves.unshift(s.move);
        return moves;
      }
      const grid = new Uint8Array(N * N);
      cars.forEach((k, i) => { for (let j = 0; j < k.len; j++) grid[k.h ? k.r * N + pos[i] + j : (pos[i] + j) * N + k.c] = 1; });
      const key = pos.join();
      cars.forEach((k, i) => {
        for (const d of [-1, 1]) {
          for (let step = 1; ; step++) {
            const cell = d < 0 ? pos[i] - step : pos[i] + k.len - 1 + step;
            if (cell < 0 || cell >= N || grid[k.h ? k.r * N + cell : cell * N + k.c]) break;
            const p = [...pos];
            p[i] += d * step;
            const pk = p.join();
            if (seen.has(pk)) continue;
            seen.set(pk, { from: key, move: [i, d * step] });
            next.push(p);
          }
        }
      });
    }
    layer = next;
  }
  return null;
}

// Mašina iš viršaus (nupiešta horizontaliai, stačioms – pasukta)
function carSVG(car, color) {
  const L = car.len * 100, truck = car.len === 3;
  const wheels = [[L * 0.2, 6], [L * 0.8, 6], [L * 0.2, 94], [L * 0.8, 94]].map(([x, y]) => `<rect x="${x - 14}" y="${y - 5}" width="28" height="10" rx="4" fill="#26304A"/>`).join('');
  const lights = `<rect x="${L - 15}" y="20" width="7" height="14" rx="3" fill="#FFF3B0"/><rect x="${L - 15}" y="66" width="7" height="14" rx="3" fill="#FFF3B0"/>`;
  const body = truck
    ? `<rect x="7" y="12" width="${L - 92}" height="76" rx="9" fill="${color}"/><path d="M${L * 0.24} 14V86M${L * 0.45} 14V86" stroke="rgba(0,0,0,.14)" stroke-width="5"/><rect x="${L - 78}" y="16" width="70" height="68" rx="16" fill="${color}"/><rect x="${L - 78}" y="16" width="70" height="68" rx="16" fill="rgba(255,255,255,.22)"/><rect x="${L - 44}" y="25" width="19" height="50" rx="7" fill="#CFEFFF"/>`
    : `<rect x="7" y="12" width="${L - 14}" height="76" rx="26" fill="${color}"/><rect x="${L * 0.24}" y="21" width="${L * 0.46}" height="58" rx="16" fill="rgba(0,0,0,.16)"/><rect x="${L * 0.62}" y="25" width="20" height="50" rx="8" fill="#CFEFFF"/><rect x="${L * 0.2}" y="28" width="15" height="44" rx="6" fill="#CFEFFF"/>`;
  const g = wheels + body + lights;
  return car.h ? `<svg viewBox="0 0 ${L} 100">${g}</svg>` : `<svg viewBox="0 0 100 ${L}"><g transform="rotate(90) translate(0,-100)">${g}</g></svg>`;
}

export const car_park = {
  id: 'car_park', world: 'cars', tasksFor: l => [4, 4, 3, 3, 2][l - 1],
  async play(api) {
    api.screen.classList.add('cap-top');
    const list = sample(PUZZLES[api.level - 1], api.tasks).sort((a, b) => solve(parse(a)).length - solve(parse(b)).length);
    for (let t = 0; t < list.length; t++) {
      if (!api.alive) return;
      api.clear();
      await playPuzzle(api, parse(list[t]), t === 0);
      api.step();
    }
  },
};

function playPuzzle(api, cars, first) {
  const start = cars.map(k => ({ ...k })), paint = shuffle(PAINT);
  const wrap = el('div', 'park-wrap'), board = el('div', 'park-board'), side = el('div', 'park-side');
  board.appendChild(el('div', 'park-gate', '<span>➜</span>'));
  const hint = button('round park-btn', '<span>💡</span>'), again = button('round park-btn', '<span>↺</span>');
  side.append(hint, again);
  wrap.append(board, side);
  api.stage.appendChild(wrap);

  let finished = false, hints = 0, resolveDone;
  const done = new Promise(r => (resolveDone = r));
  const cell = () => board.clientWidth / N;
  const place = k => { k.node.style.left = k.c / N * 100 + '%'; k.node.style.top = k.r / N * 100 + '%'; k.node.style.transform = ''; };
  const free = (r, c, self) => r >= 0 && c >= 0 && r < N && c < N && !cars.some(k => k !== self && (k.h ? k.r === r && c >= k.c && c < k.c + k.len : k.c === c && r >= k.r && r < k.r + k.len));
  // kiek langelių mašina gali pajudėti atgal ir pirmyn
  function room(k) {
    let back = 0, fwd = 0;
    while (k.h ? free(k.r, k.c - back - 1, k) : free(k.r - back - 1, k.c, k)) back++;
    while (k.h ? free(k.r, k.c + k.len + fwd, k) : free(k.r + k.len + fwd, k.c, k)) fwd++;
    return [back, fwd];
  }
  const clearHint = () => board.querySelectorAll('.park-car.tip').forEach(n => { n.classList.remove('tip'); n.querySelector('.park-arrow')?.remove(); });

  async function move(i, d) {
    const k = cars[i];
    if (d) { if (k.h) k.c += d; else k.r += d; audio.sfx.snap(); clearHint(); }
    place(k);
    if (i === 0 && k.c + k.len === N && !finished) {
      finished = true;
      board.classList.add('open');
      await wait(150);
      k.node.style.left = '125%';                        // išvažiuoja pro vartus
      await wait(500);
      await api.correct(board, []);
      resolveDone();
    }
  }

  cars.forEach((k, i) => {
    const n = k.node = el('div', 'park-car' + (k.h ? ' h' : ' v') + (i === 0 ? ' hero' : ''), carSVG(k, i === 0 ? '#E5323C' : paint[(i - 1) % paint.length]));
    n.style.width = (k.h ? k.len : 1) / N * 100 + '%';
    n.style.height = (k.h ? 1 : k.len) / N * 100 + '%';
    if (i === 0) n.appendChild(avatar('domantas', 'park-driver'));
    place(k);
    let drag = null;
    n.addEventListener('pointerdown', e => {
      if (finished || !api.alive) return;
      const [back, fwd] = room(k);
      if (!back && !fwd) { animate(n, 'shake', 300); audio.sfx.tap(); return; }
      drag = { x: e.clientX, y: e.clientY, lo: -back, hi: fwd, d: 0 };
      try { n.setPointerCapture(e.pointerId); } catch { /* testas siunčia dirbtinius įvykius */ }
      n.classList.add('drag');
    });
    n.addEventListener('pointermove', e => {
      if (!drag) return;
      drag.d = Math.max(drag.lo, Math.min(drag.hi, (k.h ? e.clientX - drag.x : e.clientY - drag.y) / cell()));
      n.style.transform = k.h ? `translateX(${drag.d * cell()}px)` : `translateY(${drag.d * cell()}px)`;
    });
    const end = () => { if (!drag) return; const d = Math.round(drag.d); drag = null; n.classList.remove('drag'); move(i, d); };
    n.addEventListener('pointerup', end);
    n.addEventListener('pointercancel', end);
    board.appendChild(n);
  });

  tap(hint, () => {
    if (finished) return;
    const m = solve(cars)?.[0];
    if (!m) return;
    clearHint();
    if (++hints % 3 === 0) api.mistake();
    const k = cars[m[0]];
    k.node.classList.add('tip');
    k.node.appendChild(el('div', 'park-arrow', k.h ? (m[1] > 0 ? '➡️' : '⬅️') : (m[1] > 0 ? '⬇️' : '⬆️')));
    animate(k.node, 'glow', 900);
  });
  tap(again, () => {
    if (finished) return;
    clearHint();
    cars.forEach((k, i) => { k.r = start[i].r; k.c = start[i].c; place(k); });
    audio.sfx.flip();
  });

  board._auto = () => { const m = solve(cars)[0]; return { node: cars[m[0]].node, h: cars[m[0]].h, px: m[1] * cell() }; };     // automatiniam testui
  if (first) api.prompt('prk:q', 'prk:hint'); else api.prompt('prk:q');
  return done;
}
