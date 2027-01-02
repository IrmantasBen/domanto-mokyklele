// Žaidimas dviese vienoje planšetėje: ekranas padalijamas pusiau, kiekvienas žaidėjas turi savo lygį.
// Stačiame ekrane viršutinė pusė apversta, kad vaikai galėtų sėdėti vienas prieš kitą.
import * as audio from './audio.js';
import { getState, save, addStars } from './store.js';
import { FAMILY, FAMILY_IDS, LETTERS, SIMILAR, WORDS, CATEGORIES, rnd, pick, shuffle, sample, range } from './data.js';
import { el, button, tap, wait, animate, burst, confetti, overlay } from './ui.js';
import { avatar, pic } from './art.js';
import { ANIMALS } from './games/memory.js';
import { MORE, MORE_PLAY, TURNS } from './duel-more.js';

const GOAL = 7;
const GAMES = [
  { id: 'numbers', icon: '🔢', title: 'Skaičiai' }, { id: 'letters', icon: '🔤', title: 'Raidės' }, { id: 'pics', icon: '🖼️', title: 'Paveikslėliai' },
  { id: 'pairs', icon: '🃏', title: 'Poros' }, { id: 'coop', icon: '🏰', title: 'Kartu' }, ...MORE,
];
const nameOf = id => ({ tetis: 'Tėtis', mama: 'Mama', senelis: 'Senelis', mociute: 'Močiutė' }[id] || FAMILY[id].name[0] + FAMILY[id].name.slice(1).toLowerCase());

function players() {
  const st = getState();
  if (!st.duel) st.duel = [{ who: 'domantas', l: 2 }, { who: 'azuolas', l: 2 }];
  return st.duel;
}

// ---------- žaidėjų ir žaidimo pasirinkimas ----------
export function showDuel(app) {
  if (!app.enter('world duel-set theme-duel', 'duelset', app.hub)) return;
  const ps = players(), top = el('div', 'world-top');
  top.append(button('round home', '<span>⬅</span>', app.back), el('h2', 'world-title', '🤝 Žaidimas dviese'));
  const row = el('div', 'duel-players');
  ps.forEach((p, k) => {
    const card = el('div', 'duel-player p' + k), face = button('duel-face', ''), name = el('b'), lv = el('div', 'duel-levels');
    const draw = () => { face.innerHTML = ''; face.append(avatar(p.who), el('i', '', '🔄')); name.textContent = nameOf(p.who); };
    tap(face, () => {
      const other = ps[1 - k].who;
      do p.who = FAMILY_IDS[(FAMILY_IDS.indexOf(p.who) + 1) % FAMILY_IDS.length]; while (p.who === other);
      save(); audio.sfx.flip(); draw(); audio.say(FAMILY[p.who].say);
    });
    range(1, 5).forEach(l => {
      const b = button('duel-lv' + (l === p.l ? ' on' : ''), String(l), () => { p.l = l; save(); audio.sfx.tap(); lv.querySelectorAll('.on').forEach(x => x.classList.remove('on')); b.classList.add('on'); });
      lv.appendChild(b);
    });
    draw();
    card.append(face, name, lv);
    row.appendChild(card);
    if (!k) row.appendChild(el('div', 'duel-vs', '⚡'));
  });
  const games = el('div', 'duel-games');
  GAMES.forEach((g, i) => {
    const t = button('duel-game', `<span>${g.icon}</span><b>${g.title}</b>`, () => { audio.sfx.tap(); startDuel(app, g.id); });
    t.dataset.id = g.id; t.style.animationDelay = i * 0.06 + 's';
    games.appendChild(t);
  });
  app.screen.append(top, row, games);
  audio.say('wd:duel', 'duel:pick');
}

export function startDuel(app, id) {
  if (!app.enter('duel theme-duel ' + (TURNS.includes(id) ? 'pairs ' : '') + id, 'duel', () => showDuel(app))) return;
  audio.setCaptionElement(null);
  const { screen } = app, ps = players(), game = { alive: true };
  screen._cleanup = () => { game.alive = false; };
  const sides = ps.map((p, k) => {
    const s = el('div', 'side s' + k), head = el('div', 'side-head'), body = el('div', 'side-body');
    head.append(avatar(p.who), el('b', '', nameOf(p.who)), el('div', 'pips'));
    s.append(head, body);
    return { ...p, k, node: s, head, body, pips: head.lastChild, score: 0 };
  });
  const mid = el('div', 'duel-mid');
  screen.append(button('round home duel-home', '<span>⬅</span>', app.back), sides[0].node, mid, sides[1].node);
  const end = (winner, coop) => finish(app, id, game, sides, winner, coop);
  if (MORE_PLAY[id]) MORE_PLAY[id](game, sides, mid, end);
  else if (id === 'pairs') playTurns(game, sides, mid, end);
  else if (id === 'coop') playTogether(game, sides, mid, end);
  else race(game, sides, mid, id, end);
}

async function finish(app, id, game, sides, winner, coop) {
  if (!game.alive) return;
  game.alive = false;
  addStars('duel', 2);
  await wait(500);
  if (!app.screen.contains(sides[0].node)) return;
  audio.sfx.tada(); confetti();
  const { card, close } = overlay('reward duel-end');
  const row = el('div', 'duel-result');
  sides.forEach(s => {
    const d = el('div', !coop && winner && s !== winner ? '' : 'won');
    d.append(el('span', '', coop || !winner || s === winner ? '👑' : '⭐'), avatar(s.who), el('b', '', nameOf(s.who)));
    row.appendChild(d);
  });
  const btns = el('div', 'reward-buttons');
  btns.append(button('big again', '↻', () => { audio.stop(); close(); startDuel(app, id); }), button('big next', '✔', () => { audio.stop(); close(); showDuel(app); }));
  card.append(row, el('div', 'reward-label', coop ? 'Pilis pastatyta!' : winner ? 'Laimėtojas!' : 'Lygiosios!'), btns);
  audio.say(coop ? 'duel:coopend' : winner ? 'duel:win:' + winner.who : 'duel:tie');
}

// ---------- kas greičiau ----------
const big = (t, cls = '') => el('span', 'dq-big ' + cls, String(t));
const nums = (ok, n, lo, hi) => { const s = new Set([ok]); while (s.size < n) { const x = ok + (rnd(2) ? 1 : -1) * (1 + rnd(4)); if (x >= lo && x <= hi) s.add(x); } return shuffle([...s]); };
const objects = (e, n) => { const d = el('div', 'dq-objs' + (n > 6 ? ' many' : '')); for (let i = 0; i < n; i++) d.appendChild(pic(e)); return d; };
const PICS = [...CATEGORIES.fruit, ...CATEGORIES.animals, ...CATEGORIES.vehicles];
const wordsWithPic = WORDS.filter(w => w.len <= 8);

// Klausimas: { show: mazgas, opts: [[mazgas, ar teisingas]] }
export const ASK = {
  numbers(l) {
    if (l <= 2) { const n = 1 + rnd(l === 1 ? 5 : 10); return { show: objects(pick(['🍎', '⚽', '⭐', '🚗', '🍪', '🐟']), n), opts: nums(n, l === 1 ? 3 : 4, 1, l === 1 ? 6 : 12).map(x => [big(x), x === n]) }; }
    let a, b, r, op = '+';
    if (l === 3) { a = 1 + rnd(6); b = 1 + rnd(4); r = a + b; }
    else if (l === 4) { if (rnd(2)) { a = 4 + rnd(9); b = 2 + rnd(7); r = a + b; } else { a = 8 + rnd(12); b = 1 + rnd(7); r = a - b; op = '−'; } }
    else { a = 2 + rnd(8); b = 2 + rnd(8); r = a * b; op = '×'; }
    return { show: big(`${a} ${op} ${b}`), opts: nums(r, 4, 0, 99).map(x => [big(x), x === r]) };
  },
  letters(l) {
    if (l >= 4) {
      const w = pick(wordsWithPic);
      if (l === 5) return { show: pic(w.pic), opts: shuffle([w, ...sample(wordsWithPic.filter(x => x.pic !== w.pic), 2)]).map(x => [big(x.w, 'word'), x === w]) };
      const ok = w.w[0], others = sample(LETTERS.map(x => x.ch).filter(c => c !== ok && !(SIMILAR[ok] || '').includes(c)), 3);
      return { show: pic(w.pic), opts: shuffle([ok, ...others]).map(c => [big(c), c === ok]) };
    }
    const t = pick(LETTERS), sim = [...(SIMILAR[t.ch] || '')].filter(c => LETTERS.some(x => x.ch === c));
    const rest = shuffle(LETTERS.map(x => x.ch).filter(c => c !== t.ch && !sim.includes(c)));
    const others = [...(l > 1 ? shuffle(sim) : []), ...rest].slice(0, l === 1 ? 2 : 3);
    const f = c => (l === 3 ? LETTERS.find(x => x.ch === c).lo : c);
    return { show: big(t.ch, 'huge'), opts: shuffle([t.ch, ...others]).map(c => [big(f(c)), c === t.ch]) };
  },
  pics(l) {
    const shade = (p, cls) => { const n = pic(p); n.classList.add(...cls.split(' ')); return n; };
    if (l === 5) {
      const [a, b, c] = sample(PICS, 3), [seq, ok] = pick([[[a, b, a, b, a], b], [[a, a, b, a, a], b], [[a, b, c, a, b], c]]);
      const show = el('div', 'dq-seq'); seq.forEach(p => show.appendChild(pic(p))); show.appendChild(el('i', '', '?'));
      return { show, opts: shuffle([a, b, c]).map(p => [pic(p), p === ok]) };
    }
    const cat = pick([CATEGORIES.fruit, CATEGORIES.animals, CATEGORIES.vehicles]), ok = pick(cat), set = shuffle([ok, ...sample(cat.filter(x => x !== ok), l === 1 ? 2 : 3)]);
    if (l === 1) return { show: pic(ok), opts: set.map(p => [pic(p), p === ok]) };
    if (l === 2) return { show: shade(ok, 'shadow'), opts: set.map(p => [pic(p), p === ok]) };
    if (l === 3) return { show: pic(ok), opts: set.map(p => [shade(p, 'shadow'), p === ok]) };
    return { show: shade(ok, pick(['cut-l', 'cut-r', 'cut-t', 'cut-b'])), opts: set.map(p => [pic(p), p === ok]) };
  },
};

async function race(game, sides, mid, type, end) {
  mid.innerHTML = '<div class="duel-count"></div>';
  sides.forEach(s => { s.pips.innerHTML = '<i></i>'.repeat(GOAL); });
  audio.say('duel:race');
  for (const t of ['3', '2', '1', '▶']) { mid.firstChild.textContent = t; animate(mid.firstChild, 'pop', 450); audio.sfx.tap(); await wait(620); if (!game.alive) return; }
  mid.innerHTML = '<span class="duel-flag">🏁</span>';
  const next = s => {
    if (!game.alive) return;
    const q = ASK[type](s.l), show = el('div', 'dq'), opts = el('div', 'dq-opts n' + q.opts.length);
    show.appendChild(q.show);
    let done = false;
    q.opts.forEach(([n, ok]) => {
      const b = el('button', 'dq-opt'); b.dataset.ok = ok ? 1 : 0; b.appendChild(n);
      tap(b, async () => {
        if (done || !game.alive || b.classList.contains('off') || s.body.classList.contains('frozen')) return;
        if (!ok) {                                                             // suklydus – trumpa pauzė, kad neapsimokėtų spėlioti
          b.classList.add('off'); audio.sfx.bad(); animate(s.body, 'shake', 450);
          s.body.classList.add('frozen'); await wait(1100); s.body.classList.remove('frozen');
          return;
        }
        done = true; b.classList.add('right'); audio.sfx.good(); burst(b, 6);
        s.pips.children[s.score++].classList.add('on');
        if (s.score >= GOAL) { end(s); return; }
        await wait(420); next(s);
      });
      opts.appendChild(b);
    });
    s.body.innerHTML = ''; s.body.append(show, opts);
  };
  sides.forEach(next);
}

// ---------- poros paeiliui ----------
function playTurns(game, sides, mid, end) {
  const n = [6, 6, 8, 8, 10][Math.max(sides[0].l, sides[1].l) - 1];
  const fam = sample(FAMILY_IDS, 4), faces = [...fam.map(f => '@' + f), ...sample(ANIMALS, n - 4)];
  const grid = el('div', 'memory-grid duel-grid p' + n);
  mid.appendChild(grid);
  let turn = 0, open = [], busy = false, left = n;
  const mark = say => { sides.forEach((s, k) => s.node.classList.toggle('turn', k === turn)); grid.dataset.turn = turn; if (say) audio.say(say, FAMILY[sides[turn].who].say); };
  const score = () => sides.forEach(s => { s.pips.textContent = '🃏 ' + s.score; });
  score(); mark('duel:pairs');
  shuffle([...faces, ...faces]).forEach(f => {
    const c = el('button', 'mcard'), inner = el('div', 'mcard-inner'), front = el('div', 'mface front');
    front.appendChild(pic(f)); inner.append(el('div', 'mface back', '<span>?</span>'), front); c.appendChild(inner); c.dataset.face = f;
    tap(c, async () => {
      if (busy || !game.alive || c.classList.contains('open')) return;
      c.classList.add('open'); audio.sfx.flip(); open.push(c);
      if (open.length < 2) return;
      busy = true;
      const [a, b] = open; open = [];
      await wait(a.dataset.face === b.dataset.face ? 450 : 1200);
      if (!game.alive) return;
      if (a.dataset.face === b.dataset.face) {                                 // radus porą – dar vienas ėjimas
        [a, b].forEach(x => { x.classList.add('matched', 'by' + turn); burst(x, 5); });
        audio.sfx.good(); sides[turn].score++; score(); busy = false;
        if (!--left) { const [x, y] = sides; end(x.score === y.score ? null : x.score > y.score ? x : y); }
        return;
      }
      a.classList.remove('open'); b.classList.remove('open');
      turn = 1 - turn; busy = false; mark(); audio.say(FAMILY[sides[turn].who].say);
    });
    grid.appendChild(c);
  });
}

// ---------- kartu: du skaičiai turi sudaryti reikiamą sumą ----------
const BRICKS = [
  '<rect x="10" y="70" width="80" height="24" fill="#D9A566"/>', '<rect x="4" y="44" width="22" height="50" fill="#C98A49"/>', '<rect x="74" y="44" width="22" height="50" fill="#C98A49"/>',
  '<rect x="34" y="40" width="32" height="32" fill="#E3B679"/>', '<path d="M0 46 L15 22 L30 46Z M70 46 L85 22 L100 46Z" fill="#E0684B"/>',
  '<path d="M28 42 L50 12 L72 42Z" fill="#3D8BFF"/><path d="M50 12 V0 L64 5 L50 9" fill="#FFC531" stroke="#8B5A2B" stroke-width="1.5"/><path d="M40 94 V78 Q50 66 60 78 V94Z" fill="#6B3A1E"/>',
];
async function playTogether(game, sides, mid, end) {
  const max = [5, 8, 10, 15, 20][Math.min(sides[0].l, sides[1].l) - 1];
  const castle = el('div', 'duel-castle', `<svg viewBox="0 -2 100 98">${BRICKS.map(b => `<g>${b}</g>`).join('')}</svg>`), target = el('div', 'duel-target');
  mid.append(target, castle);
  audio.say('duel:coop');
  for (let round = 0; round < BRICKS.length; round++) {
    const sum = Math.max(3, Math.ceil(max * 0.4) + rnd(Math.floor(max * 0.6) + 1)), a = 1 + rnd(sum - 1);
    const hand = (ok, avoid) => shuffle([ok, ...sample(range(1, Math.max(5, Math.min(max, sum + 1))).filter(x => x !== ok && x !== avoid), 3)]);
    target.innerHTML = `<small>Kartu</small><b>${sum}</b>`; animate(target, 'pop', 450);
    target.dataset.sum = sum;
    const chosen = [null, null];
    await new Promise(resolve => {
      sides.forEach((s, k) => {
        s.body.innerHTML = '';
        const box = el('div', 'dq-opts n4 coop');
        hand(k ? sum - a : a).forEach(x => {
          const b = el('button', 'dq-opt'); b.dataset.n = x; b.append(big(x), el('span', 'dq-dots', max <= 10 ? '●'.repeat(x) : ''));
          tap(b, async () => {
            if (!game.alive || chosen.busy) return;
            box.querySelectorAll('.sel').forEach(z => z.classList.remove('sel'));
            b.classList.add('sel'); chosen[k] = b; audio.sfx.tap();
            if (!chosen[0] || !chosen[1]) return;
            chosen.busy = true;
            await wait(450);
            if (!game.alive) return;
            if (+chosen[0].dataset.n + +chosen[1].dataset.n === sum) {
              chosen.forEach(z => { z.classList.add('right'); burst(z, 6); });
              castle.querySelectorAll('g')[round].classList.add('on'); audio.sfx.good();
              await wait(900); resolve(); return;
            }
            const got = +chosen[0].dataset.n + +chosen[1].dataset.n;
            audio.sfx.bad(); chosen.forEach(z => animate(z, 'shake', 450)); audio.say(got < sum ? 'duel:less' : 'duel:more');
            await wait(700);
            chosen.forEach(z => z.classList.remove('sel')); chosen[0] = chosen[1] = null; chosen.busy = false;
          });
          box.appendChild(b);
        });
        s.body.appendChild(box);
      });
    });
    if (!game.alive) return;
  }
  end(null, true);
}
