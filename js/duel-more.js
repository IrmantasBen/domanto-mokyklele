// Dar šeši žaidimai dviese (nuo 1.20.0): oro ritulys, virvės traukimas, varlytė, kryžiukai–nuliukai, keturi iš eilės, gyvatėlės ir kopėčios.
// Kiekvienas gauna: game.alive – ar langas dar atverstas, sides – žaidėjai (node, body, pips, score, l – lygis), mid – vidurys, end(laimėtojas arba null).
// Silpnesniam žaidėjui parinktas mažesnis lygis padeda: vartai siauresni, virvė traukiama stipriau. Ėjimų žaidimuose lemia didesnysis lygis – lentos dydis.
import * as audio from './audio.js';
import { FAMILY, rnd, pick } from './data.js';
import { el, button, tap, wait, animate, burst } from './ui.js';
import { avatar } from './art.js';

export const MORE = [
  { id: 'hockey', icon: '🏒', title: 'Oro ritulys' }, { id: 'tug', icon: '💪', title: 'Virvė' }, { id: 'frog', icon: '🐸', title: 'Varlytė' },
  { id: 'ttt', icon: '❌', title: 'Kryžiukai' }, { id: 'four', icon: '🔴', title: '4 iš eilės' }, { id: 'snakes', icon: '🐍', title: 'Gyvatėlės' },
];
export const TURNS = ['ttt', 'four', 'snakes'];                    // ėjimai paeiliui: lenta viduryje, žaidėjai šonuose
const who = s => FAMILY[s.who].say, top = sides => Math.max(sides[0].l, sides[1].l);
const pips = (s, n) => { s.pips.innerHTML = '<i></i>'.repeat(n); };
const point = s => { s.pips.children[s.score++]?.classList.add('on'); };
// Greitas mygtukas be pertraukos tarp paspaudimų (čia svarbus greitis)
const fast = (n, fn) => n.addEventListener('pointerdown', e => { if (e.button > 0) return; e.preventDefault(); fn(e); });
async function countdown(game, mid, box) {
  const c = el('div', 'duel-count over'); (box || mid).appendChild(c);
  for (const t of ['3', '2', '1', '▶']) { c.textContent = t; animate(c, 'pop', 450); audio.sfx.tap(); await wait(620); if (!game.alive) return false; }
  c.remove(); return true;
}

// ---------- oro ritulys ----------
// Ilgis matuojamas pločio šimtosiomis: plotis visada 100, ilgis – pagal ekraną; a – išilgai (0 – pirmojo vartai), b – skersai
const PUCK = 6.5, MAL = 10.5, TO = 5;
export async function hockey(game, sides, mid, end) {
  const ice = el('div', 'ice', '<div class="ice-line"></div><div class="ice-ring"></div>'), puck = el('div', 'puck');
  const gap = sides.map(s => [34, 38, 42, 47, 52][s.l - 1]);                       // vartų plotis: kuo didesnis lygis, tuo sunkiau gintis
  const goals = gap.map((g, k) => { const n = el('div', 'goal g' + k); n.style.setProperty('--g', g + '%'); ice.appendChild(n); return n; });
  const mals = sides.map((s, k) => { const n = el('div', 'mallet m' + k); n.append(avatar(s.who)); ice.appendChild(n); return { n, a: 0, b: 50, va: 0, vb: 0, ta: 0, tb: 50, id: null }; });
  ice.appendChild(puck); mid.appendChild(ice); sides.forEach(s => pips(s, TO));
  const P = { a: 0, b: 50, va: 0, vb: 0, on: false }; ice._puck = P;
  let box, tall, len, unit;
  const measure = () => { box = ice.getBoundingClientRect(); tall = box.height > box.width; unit = Math.min(box.width, box.height) / 100; len = Math.max(box.width, box.height) / unit; ice.style.setProperty('--u', unit + 'px'); ice._len = len; };
  const put = (n, a, b) => { n.style.transform = `translate(${(tall ? b : a) * unit}px, ${(tall ? a : b) * unit}px) translate(-50%, -50%)`; };
  const spot = e => { const x = (e.clientX - box.left) / unit, y = (e.clientY - box.top) / unit; return tall ? [y, x] : [x, y]; };
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const home = () => mals.forEach((m, k) => { if (m.id == null) { m.a = m.ta = k ? len - 24 : 24; m.b = m.tb = 50; } });
  measure(); home(); P.a = len / 2;
  const resize = () => { const was = len; measure(); mals.forEach(m => { m.a *= len / was; m.ta = m.a; }); P.a *= len / was; };
  addEventListener('resize', resize);
  // kiekvienas pirštas valdo tą ritmušą, kurio pusėje palietė
  const aim = (m, k, e) => { const [a, b] = spot(e); m.ta = k ? clamp(a, len / 2 + MAL, len - MAL) : clamp(a, MAL, len / 2 - MAL); m.tb = clamp(b, MAL, 100 - MAL); };
  ice.addEventListener('pointerdown', e => { const k = spot(e)[0] > len / 2 ? 1 : 0, m = mals[k]; e.preventDefault(); m.id = e.pointerId; try { ice.setPointerCapture(e.pointerId); } catch {} aim(m, k, e); });
  ice.addEventListener('pointermove', e => mals.forEach((m, k) => { if (m.id === e.pointerId) aim(m, k, e); }));
  const drop = e => mals.forEach(m => { if (m.id === e.pointerId) m.id = null; });
  ice.addEventListener('pointerup', drop); ice.addEventListener('pointercancel', drop);

  const draw = () => { mals.forEach(m => put(m.n, m.a, m.b)); put(puck, P.a, P.b); };
  draw(); audio.say('duel:hockey');
  if (!await countdown(game, mid, ice)) { removeEventListener('resize', resize); return; }
  const serve = k => { P.a = len / 2; P.b = 50; const dir = k == null ? (rnd(2) ? 1 : -1) : k ? 1 : -1; P.va = dir * 42; P.vb = (Math.random() - 0.5) * 44; P.on = true; };      // kam įmušta, to pusėn ritulys ir rieda
  serve(null);
  let last = performance.now(), knock = 0;
  const hit = (now, loud) => { if (now - knock > 70) { knock = now; loud ? audio.sfx.snap() : audio.sfx.flip(); } };
  function step(dt, now) {
    for (const m of mals) {                                                         // ritmušas vejasi pirštą, bet ne greičiau nei MAX
      const da = m.ta - m.a, db = m.tb - m.b, d = Math.hypot(da, db), go = Math.min(d, 620 * dt);
      const na = d ? da / d * go : 0, nb = d ? db / d * go : 0; m.a += na; m.b += nb; m.va = na / dt; m.vb = nb / dt;
    }
    if (!P.on) return;
    P.a += P.va * dt; P.b += P.vb * dt;
    const k = Math.pow(0.72, dt); P.va *= k; P.vb *= k;
    if (P.b < PUCK) { P.b = PUCK; P.vb = Math.abs(P.vb); hit(now); } if (P.b > 100 - PUCK) { P.b = 100 - PUCK; P.vb = -Math.abs(P.vb); hit(now); }
    for (const k of [0, 1]) {
      const out = k ? P.a - (len - PUCK) : PUCK - P.a; if (out <= 0) continue;
      if (Math.abs(P.b - 50) < gap[k] / 2 - PUCK * 0.4) { if (out > PUCK * 1.6) goal(1 - k); continue; }       // įrieda į vartus
      P.a = k ? len - PUCK : PUCK; P.va = (k ? -1 : 1) * Math.abs(P.va); hit(now);
    }
    for (const m of mals) {
      const da = P.a - m.a, db = P.b - m.b, d = Math.hypot(da, db) || 0.01, over = PUCK + MAL - d; if (over <= 0) continue;
      const na = da / d, nb = db / d; P.a += na * over; P.b += nb * over;
      const rel = (P.va - m.va) * na + (P.vb - m.vb) * nb;
      if (rel < 0) { P.va -= 1.85 * rel * na; P.vb -= 1.85 * rel * nb; hit(now, true); }
      P.b = clamp(P.b, PUCK, 100 - PUCK);
    }
    const v = Math.hypot(P.va, P.vb), max = 250; if (v > max) { P.va *= max / v; P.vb *= max / v; }
    // sustojęs ritulys vidury lauko ar kampe pats lėtai parieda, kad žaidimas nesustotų
    if (v < 7) { P.va += (len / 2 - P.a >= 0 ? 1 : -1) * 16 * dt * (Math.abs(P.a - len / 2) > 4 ? 1 : 0) + (Math.random() - 0.5) * 30 * dt; P.vb += (50 - P.b) * 0.5 * dt; if (Math.abs(P.a - len / 2) <= 4) P.va += (P.va >= 0 ? 1 : -1) * 22 * dt; }
  }
  async function goal(k) {
    P.on = false; point(sides[k]); animate(goals[1 - k], 'flash-goal', 700); animate(sides[k].head, 'pop', 500);
    if (sides[k].score >= TO) { end(sides[k]); return; }
    audio.sfx.cheer(); audio.say('duel:goal'); P.a = len / 2; P.b = 50; P.va = P.vb = 0; puck.classList.add('wait');
    await wait(1300); if (!game.alive) return;
    puck.classList.remove('wait'); serve(1 - k);
  }
  (function frame(now) {
    if (!game.alive) { removeEventListener('resize', resize); return; }
    let dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000)); last = now;
    for (; dt > 0; dt -= 1 / 180) step(Math.min(dt, 1 / 180), now);
    draw(); requestAnimationFrame(frame);
  })(performance.now() + 1);
}

// ---------- virvės traukimas ----------
export async function tug(game, sides, mid, end) {
  const WINS = 2, field = el('div', 'tug-field', '<div class="tug-mark"></div><div class="tug-rope"><i></i></div>'), rope = field.querySelector('.tug-rope');
  sides.forEach((s, k) => { const a = el('div', 'tug-me t' + k); a.append(avatar(s.who)); rope.appendChild(a); pips(s, WINS); });
  mid.appendChild(field);
  let pos = 0, on = false;
  const draw = () => field.style.setProperty('--pull', pos);
  const power = s => [5.4, 4.9, 4.4, 3.9, 3.4][s.l - 1];                            // mažesnio lygio žaidėjas traukia stipriau
  sides.forEach((s, k) => {
    const b = el('button', 'tug-btn', '<span>💪</span>'); s.body.appendChild(b);
    fast(b, () => {
      if (!on || !game.alive) return;
      pos += (k ? 1 : -1) * power(s); field._pos = pos; draw(); animate(b, 'pop', 160); animate(rope.querySelector('.t' + k), 'tugging', 220); audio.sfx.tap();
      if (Math.abs(pos) < 100) return;
      on = false; pos = Math.sign(pos) * 100; draw(); point(s); burst(b, 8);
      if (s.score >= WINS) { end(s); return; }
      audio.sfx.cheer(); audio.say(who(s)); setTimeout(round, 1900);
    });
  });
  async function round() {
    if (!game.alive) return;
    pos = 0; draw();
    if (await countdown(game, mid, field)) on = true;
  }
  audio.say('duel:tug'); await wait(600); round();
}

// ---------- kas greitesnis: iššoko varlytė ----------
const OTHERS = ['🐢', '🐭', '🐰', '🦆', '🦊', '🐷', '🐔'];
export async function frog(game, sides, mid, end) {
  const GOAL = 5, pond = el('div', 'pond', '<div class="pond-lily">🍃</div><div class="pond-guest"></div>'), guest = pond.lastChild;
  mid.appendChild(pond); sides.forEach(s => pips(s, GOAL));
  let live = false, done = null, shown = '';
  sides.forEach(s => {
    const b = el('button', 'frog-btn', '<span>🖐️</span><b></b>'); s.body.appendChild(b); s.btn = b;
    fast(b, () => {
      if (!game.alive || !live || b.classList.contains('off')) return;
      if (shown !== '🐸') {                                                          // per anksti arba ne varlytė – šį kartą nebedalyvauja
        b.classList.add('off'); b.lastChild.textContent = shown ? 'Ne varlytė!' : 'Per anksti!'; audio.sfx.bad(); animate(b, 'shake', 450);
        if (!shown) audio.say('duel:early');
        if (sides.every(x => x.btn.classList.contains('off'))) done?.(null);
        return;
      }
      live = false; done?.(s);
    });
  });
  const show = t => { shown = t; pond._shown = t; guest.textContent = t; guest.classList.toggle('up', !!t); };
  audio.say('duel:frog'); await wait(900);
  if (!await countdown(game, mid, pond)) return;
  const tricky = top(sides) >= 3;
  while (game.alive) {
    sides.forEach(s => { s.btn.classList.remove('off', 'won'); s.btn.lastChild.textContent = ''; });
    live = true; show('');
    const win = await new Promise(resolve => {
      let over = false; done = s => { over = true; resolve(s); };
      (async () => {
        for (let fakes = tricky ? rnd(top(sides) - 1) : 0; fakes >= 0; fakes--) {
          await wait(900 + rnd(2100)); if (over || !game.alive) return;
          show(fakes ? pick(OTHERS) : '🐸'); audio.sfx[fakes ? 'pop' : 'varle']();
          if (!fakes) return;
          await wait(750); if (over || !game.alive) return; show('');
        }
      })();
    });
    done = null; if (!game.alive) return;
    if (win) { win.btn.classList.add('won'); point(win); burst(win.btn, 8); audio.sfx.good(); if (win.score >= GOAL) { end(win); return; } }
    live = false; await wait(win ? 1100 : 1400); if (!game.alive) return;
    show(''); await wait(500);
  }
}

// ---------- paeiliui ----------
function turns(sides, board) {
  let turn = rnd(2);
  const mark = (...say) => { sides.forEach((s, k) => s.node.classList.toggle('turn', k === turn)); board.dataset.turn = turn; audio.say(...say, who(sides[turn])); };
  return { get now() { return turn; }, mark, next() { turn = 1 - turn; mark(); }, start(k) { turn = k; } };
}
// Ieško eilės: cells – žymės (null, 0, 1), w × h lenta, reikia n iš eilės. Grąžina langelių numerius arba null
export function findLine(cells, w, h, n) {
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const v = cells[y * w + x]; if (v == null) continue;
    for (const [dx, dy] of [[1, 0], [0, 1], [1, 1], [-1, 1]]) {
      const ex = x + dx * (n - 1), ey = y + dy * (n - 1); if (ex < 0 || ex >= w || ey >= h) continue;
      const line = Array.from({ length: n }, (_, i) => (y + dy * i) * w + x + dx * i);
      if (line.every(i => cells[i] === v)) return line;
    }
  }
  return null;
}
const MARK = ['<svg viewBox="0 0 100 100"><path d="M22 22 L78 78 M78 22 L22 78" stroke="#F2711C" stroke-width="18" stroke-linecap="round"/></svg>', '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="31" fill="none" stroke="#2F6BFF" stroke-width="17"/></svg>'];

export async function ttt(game, sides, mid, end) {
  const big = top(sides) >= 4, w = big ? 5 : 3, n = big ? 4 : 3, WINS = 2, board = el('div', 'ttt-board b' + w), T = turns(sides, board);
  mid.appendChild(board); let cells, busy = false, games = 0;
  const score = () => sides.forEach((s, k) => { s.pips.innerHTML = `<span class="ttt-mark">${MARK[k]}</span>${'<i class="on"></i>'.repeat(s.score)}${'<i></i>'.repeat(WINS - s.score)}`; });
  function fresh() {
    cells = Array(w * w).fill(null); board.innerHTML = ''; busy = false; score();
    cells.forEach((_, i) => {
      const c = el('button', 'ttt-cell'); c.dataset.i = i;
      tap(c, async () => {
        if (busy || !game.alive || cells[i] != null) return;
        const k = T.now; cells[i] = k; c.innerHTML = MARK[k]; c.classList.add('m' + k); audio.sfx.pop();
        const line = findLine(cells, w, w, n);
        if (!line && cells.includes(null)) { T.next(); return; }
        busy = true;
        if (line) { line.forEach(j => board.children[j].classList.add('win')); sides[k].score++; score(); audio.sfx.cheer(); burst(c, 8); } else audio.sfx.laugh();
        if (sides[k].score >= WINS || ++games >= 5) { await wait(900); const [x, y] = sides; if (game.alive) end(x.score === y.score ? null : x.score > y.score ? x : y); return; }
        audio.say(line ? who(sides[k]) : 'duel:tie'); await wait(1900); if (!game.alive) return;
        T.start(line ? 1 - k : 1 - T.now); fresh(); T.mark();
      });
      board.appendChild(c);
    });
  }
  fresh(); T.mark(big ? 'duel:ttt4' : 'duel:ttt');
}

export async function four(game, sides, mid, end) {
  const [w, h] = top(sides) <= 2 ? [6, 5] : [7, 6], board = el('div', 'four-board'), cells = Array(w * h).fill(null), T = turns(sides, board);
  board.style.setProperty('--w', w); board.style.setProperty('--h', h); mid.appendChild(board);
  sides.forEach((s, k) => { s.pips.innerHTML = `<span class="four-chip c${k}"></span>`; });
  let busy = false;
  for (let x = 0; x < w; x++) {
    const col = el('button', 'four-col'); col.dataset.x = x;
    for (let y = 0; y < h; y++) col.appendChild(el('i', 'four-hole'));
    fast(col, async () => {
      if (busy || !game.alive) return;
      let y = h - 1; while (y >= 0 && cells[y * w + x] != null) y--;
      if (y < 0) { audio.sfx.bad(); animate(col, 'shake', 400); return; }
      busy = true; const k = T.now; cells[y * w + x] = k;
      const chip = el('span', 'four-chip c' + k + ' drop'); chip.style.setProperty('--from', -(y + 1) * 100 + '%'); col.children[y].appendChild(chip); audio.sfx.flip();
      await wait(140 + y * 55); if (!game.alive) return;
      audio.drum('kick');
      const line = findLine(cells, w, h, 4);
      if (line) { line.forEach(i => board.children[i % w].children[Math.floor(i / w)].classList.add('win')); audio.sfx.cheer(); await wait(1300); if (game.alive) end(sides[k]); return; }
      if (!cells.includes(null)) { await wait(700); if (game.alive) end(null); return; }
      busy = false; T.next();
    });
    board.appendChild(col);
  }
  T.mark('duel:four');
}

// ---------- gyvatėlės ir kopėčios ----------
export const TRACKS = [      // [plotis, aukštis, kopėčios (iš, į), gyvatėlės (iš, į)]
  [5, 5, [[4, 14], [9, 19]], [[17, 6], [24, 11]]],
  [6, 6, [[4, 16], [8, 20], [14, 26]], [[24, 12], [34, 21], [29, 18]]],
  [8, 6, [[5, 21], [10, 26], [19, 35]], [[24, 8], [32, 16], [45, 27], [40, 23]]],
];
export const cellAt = (i, w, h) => { const r = Math.floor((i - 1) / w), k = (i - 1) % w; return [r % 2 ? w - 1 - k : k, h - 1 - r]; };      // gyvatėle nuo apačios
const PIPS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
const die = n => Array.from({ length: 9 }, (_, i) => `<i class="${PIPS[n].includes(i) ? 'on' : ''}"></i>`).join('');
export async function snakes(game, sides, mid, end) {
  const lvl = top(sides), [w, h, ups, downs] = TRACKS[lvl <= 2 ? 0 : lvl === 3 ? 1 : 2], last = w * h, xy = i => cellAt(i, w, h).map(v => v * 10 + 5);
  const board = el('div', 'sn-board'), T = turns(sides, board), COL = ['#FFE08A', '#BDE8FF', '#FFC9DC', '#C9F0C4', '#E0D2FF'];
  board.style.setProperty('--w', w); board.style.setProperty('--h', h);
  let art = '';
  for (let i = 1; i <= last; i++) { const [x, y] = cellAt(i, w, h); art += `<rect x="${x * 10 + 0.35}" y="${y * 10 + 0.35}" width="9.3" height="9.3" rx="1.6" fill="${COL[(x + y * 2) % 5]}"/><text x="${x * 10 + 1.3}" y="${y * 10 + 3.6}" font-size="2.7" font-weight="900" fill="#4A5578">${i === last ? '' : i}</text>${i === last ? `<text x="${x * 10 + 5}" y="${y * 10 + 7.6}" font-size="7" text-anchor="middle">🏁</text>` : ''}`; }
  for (const [a, b] of ups) {
    const [x, y] = xy(a), [u, v] = xy(b), d = Math.hypot(u - x, v - y), nx = -(v - y) / d * 1.7, ny = (u - x) / d * 1.7, k = Math.round(d / 2.9);
    art += `<g stroke="#B5742E" stroke-width="1.1" stroke-linecap="round"><path d="M${x + nx} ${y + ny} L${u + nx} ${v + ny} M${x - nx} ${y - ny} L${u - nx} ${v - ny}"/>${Array.from({ length: k - 1 }, (_, i) => { const t = (i + 1) / k, p = x + (u - x) * t, q = y + (v - y) * t; return `<path d="M${p + nx} ${q + ny} L${p - nx} ${q - ny}" stroke="#DDA55C"/>`; }).join('')}</g>`;
  }
  downs.forEach(([a, b], i) => {
    const [x, y] = xy(a), [u, v] = xy(b), mx = (x + u) / 2, my = (y + v) / 2, d = Math.hypot(u - x, v - y), nx = -(v - y) / d * 5, ny = (u - x) / d * 5, c = ['#4FB34F', '#E0684B', '#8A5CF0', '#1E9E9E'][i % 4];
    const path = `M${x} ${y} Q${(x + mx) / 2 + nx} ${(y + my) / 2 + ny} ${mx} ${my} T${u} ${v}`;
    art += `<path d="${path}" stroke="#2B3350" stroke-opacity=".25" stroke-width="3.6" fill="none" stroke-linecap="round"/><path d="${path}" stroke="${c}" stroke-width="2.800" fill="none" stroke-linecap="round"/><path d="${path}" stroke="#fff" stroke-opacity=".55" stroke-width=".9" stroke-dasharray="1.200 2.200" fill="none" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="2.600" fill="${c}"/><circle cx="${x - 0.9}" cy="${y - 0.6}" r=".800" fill="#fff"/><circle cx="${x + 0.9}" cy="${y - 0.6}" r=".800" fill="#fff"/><circle cx="${x - 0.9}" cy="${y - 0.5}" r=".400" fill="#2B2B33"/><circle cx="${x + 0.9}" cy="${y - 0.5}" r=".400" fill="#2B2B33"/>`;
  });
  board.innerHTML = `<svg viewBox="0 0 ${w * 10} ${h * 10}">${art}</svg>`;
  const men = sides.map((s, k) => { const n = el('div', 'sn-man m' + k); n.append(avatar(s.who)); board.appendChild(n); s.at = 0; return n; });
  const place = (k, i) => { const [x, y] = i ? cellAt(i, w, h) : [-0.62, h - 1]; men[k].style.left = (x + (i ? (k ? 0.66 : 0.36) : 0.5)) / w * 100 + '%'; men[k].style.top = (y + (i ? 0.62 : 0.3 + k * 0.5)) / h * 100 + '%'; sides[k].at = i; men[k].dataset.at = i; };
  const show = () => sides.forEach(s => { s.pips.textContent = s.at ? `${s.at} / ${last}` : '▶'; });
  const dice = button('sn-die', die(1)); dice.dataset.n = 1;
  mid.append(board, dice); men.forEach((_, k) => place(k, 0)); show();
  let busy = false;
  tap(dice, async () => {
    if (busy || !game.alive) return;
    busy = true; dice.classList.remove('ready'); audio.stop();
    const k = T.now, s = sides[k], r = 1 + rnd(6);
    for (let i = 0; i < 7; i++) { dice.innerHTML = die(1 + rnd(6)); audio.sfx.flip(); await wait(75); if (!game.alive) return; }
    dice.innerHTML = die(r); dice.dataset.n = r; animate(dice, 'pop', 400); await audio.say('n:' + r); if (!game.alive) return;
    for (let i = 0; i < r && s.at < last; i++) { place(k, s.at + 1); animate(men[k].firstChild, 'sn-hop', 260); audio.sfx.count(i * 2); await wait(300); if (!game.alive) return; }
    show();
    if (s.at >= last) { end(s); return; }
    const up = ups.find(x => x[0] === s.at), down = downs.find(x => x[0] === s.at);
    if (up || down) {
      await wait(200); if (!game.alive) return;
      men[k].classList.add('slide'); place(k, (up || down)[1]); up ? audio.sfx.sparkle() : audio.sfx.boing(); if (up) burst(men[k], 8);
      await audio.say(up ? 'duel:ladder' : 'duel:snake'); if (!game.alive) return;
      men[k].classList.remove('slide'); show();
    }
    busy = false; dice.classList.add('ready'); T.next();
  });
  dice.classList.add('ready'); T.mark('duel:snakes');
}
export const MORE_PLAY = { hockey, tug, frog, ttt, four, snakes };
export const MORE_PHRASES = ['duel:hockey', 'duel:goal', 'duel:tug', 'duel:frog', 'duel:early', 'duel:ttt', 'duel:ttt4', 'duel:four', 'duel:snakes', 'duel:ladder', 'duel:snake'];
