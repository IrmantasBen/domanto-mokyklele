// „Sujunk taškelius“: sujungus skaičius ar raides iš eilės atsiranda paveikslėlis.
import { LETTERS, sample, shuffle, pick, range } from '../data.js';
import { el, wait, animate } from '../ui.js';
import * as audio from '../audio.js';

const INK = '#3A4256';
const wheel = (x, y) => `<circle cx="${x}" cy="${y}" r="9" fill="${INK}"/><circle cx="${x}" cy="${y}" r="4" fill="#C9CEDA"/>`;
// w – žodis (frazė w:…), c – spalva, p – taškai (0–100), d – kas nupiešiama, kai figūra baigta
export const FIGURES = [
  { w: 'NAMAS', c: '#FFD98A', p: [[20, 90], [20, 45], [50, 14], [80, 45], [80, 90]], d: '<path d="M20 45 L50 14 L80 45Z" fill="#E0684B"/><rect x="43" y="64" width="16" height="26" fill="#8B5A2B"/><rect x="26" y="54" width="12" height="12" fill="#BFE6FF"/><rect x="64" y="54" width="12" height="12" fill="#BFE6FF"/>' },
  { w: 'SŪRIS', c: '#FFD43B', p: [[10, 62], [78, 22], [92, 46], [92, 82], [10, 82]], d: '<path d="M10 62 L92 46" stroke="#E0A800" stroke-width="2"/><g fill="#E0A800"><circle cx="30" cy="72" r="5"/><circle cx="54" cy="66" r="6"/><circle cx="76" cy="72" r="5"/><circle cx="72" cy="38" r="4"/></g>' },
  { w: 'RAKETA', c: '#E9EEF8', p: [[50, 6], [66, 30], [66, 66], [84, 88], [16, 88], [34, 66], [34, 30]], d: '<path d="M50 6 L66 30 H34Z M66 66 L84 88 H66Z M34 66 L16 88 H34Z" fill="#F2343B"/><circle cx="50" cy="44" r="9" fill="#7FD3FF" stroke="#3D8BFF" stroke-width="3"/><path d="M40 89 L50 99 L60 89Z" fill="#FF8A1F"/>' },
  { w: 'EGLĖ', c: '#3C9B63', p: [[50, 8], [72, 42], [62, 42], [88, 80], [12, 80], [38, 42], [28, 42]], d: '<rect x="43" y="80" width="14" height="14" fill="#8B5A2B"/><g fill="#FFD21F"><circle cx="50" cy="32" r="3"/><circle cx="60" cy="62" r="3"/></g><g fill="#F2343B"><circle cx="40" cy="54" r="3"/><circle cx="32" cy="72" r="3"/><circle cx="70" cy="72" r="3"/></g>' },
  { w: 'MAŠINA', c: '#F2343B', p: [[8, 74], [8, 54], [26, 50], [38, 28], [70, 28], [80, 50], [94, 56], [94, 74]], d: `<path d="M34 49 L42 33 H52 V49Z M56 33 H67 L74 49 H56Z" fill="#BFE8FF"/>${wheel(28, 76)}${wheel(76, 76)}` },
  { w: 'LAIVAS', c: '#FFFFFF', p: [[10, 64], [44, 62], [44, 10], [84, 52], [54, 56], [92, 64], [76, 88], [26, 88]], d: '<path d="M10 64 L92 64 L76 88 H26Z" fill="#C4683F"/><path d="M44 10 L84 52 L44 58Z" fill="#7FD3FF"/>' },
  { w: 'ŽUVIS', c: '#FF9F2E', p: [[8, 50], [30, 28], [60, 32], [76, 46], [94, 26], [94, 74], [76, 56], [60, 68], [30, 72]], d: `<circle cx="28" cy="45" r="4" fill="${INK}"/><path d="M44 36 Q52 50 44 64 M58 38 Q64 50 58 62" stroke="#fff" stroke-width="3" fill="none"/>` },
  { w: 'ŽVAIGŽDĖ', c: '#FFD21F', p: [[50, 6], [62, 37], [95, 39], [69, 60], [78, 92], [50, 74], [22, 92], [31, 60], [5, 39], [38, 37]], d: `<circle cx="43" cy="50" r="3" fill="${INK}"/><circle cx="57" cy="50" r="3" fill="${INK}"/><path d="M43 59 Q50 66 57 59" stroke="${INK}" stroke-width="2.4" fill="none" stroke-linecap="round"/>` },
  { w: 'KATĖ', c: '#F6A04D', p: [[16, 10], [36, 28], [64, 28], [84, 10], [91, 50], [78, 78], [50, 92], [22, 78], [9, 50]], d: `<circle cx="35" cy="50" r="5" fill="${INK}"/><circle cx="65" cy="50" r="5" fill="${INK}"/><path d="M45 62 H55 L50 68Z" fill="#FF7E93"/><path d="M40 72 Q45 77 50 70 Q55 77 60 72 M28 62 H8 M28 68 L10 73 M72 62 H92 M72 68 L90 73" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>` },
  { w: 'BATAS', c: '#3D8BFF', p: [[22, 14], [50, 14], [52, 34], [62, 48], [82, 58], [95, 72], [92, 88], [14, 88], [14, 50]], d: '<path d="M14 80 H94 L92 88 H14Z" fill="#fff"/><path d="M52 34 L38 42 M58 44 L46 52 M68 52 L58 62" stroke="#fff" stroke-width="3.4" stroke-linecap="round"/>' },
  { w: 'DINOZAURAS', c: '#57C46A', p: [[8, 24], [20, 9], [34, 14], [37, 34], [44, 52], [60, 45], [76, 52], [87, 66], [97, 84], [79, 79], [77, 93], [64, 93], [61, 79], [47, 79], [45, 93], [31, 93], [28, 66], [23, 40]], d: `<circle cx="22" cy="20" r="2.6" fill="${INK}"/><g fill="#2F8E45"><circle cx="54" cy="58" r="3"/><circle cx="66" cy="60" r="3.4"/><circle cx="44" cy="66" r="2.6"/></g>` },
  { w: 'GRYBAS', c: '#F2343B', p: [[6, 50], [12, 28], [29, 12], [50, 7], [71, 12], [88, 28], [94, 50], [64, 54], [65, 72], [74, 90], [26, 90], [35, 72], [36, 54]], d: '<path d="M36 54 H64 L65 72 L74 90 H26 L35 72Z" fill="#FFF1D8"/><g fill="#fff"><circle cx="30" cy="32" r="6"/><circle cx="56" cy="22" r="6"/><circle cx="74" cy="38" r="5"/><circle cx="48" cy="42" r="4.4"/></g>' },
  { w: 'ANTIS', c: '#FFD93B', p: [[6, 40], [21, 32], [27, 17], [42, 10], [55, 19], [57, 34], [50, 47], [70, 50], [84, 44], [96, 34], [93, 60], [79, 78], [52, 85], [28, 78], [17, 62], [27, 48]], d: `<path d="M6 40 L21 32 L27 48Z" fill="#FF8A1F"/><circle cx="38" cy="26" r="3.4" fill="${INK}"/><path d="M48 62 Q62 74 80 58" stroke="#E0A800" stroke-width="3.4" fill="none" stroke-linecap="round"/>` },
  { w: 'LĖKTUVAS', c: '#9CC4FF', p: [[50, 4], [59, 18], [59, 36], [95, 57], [95, 69], [59, 59], [57, 77], [73, 85], [73, 96], [50, 90], [27, 96], [27, 85], [43, 77], [41, 59], [5, 69], [5, 57], [41, 36], [41, 18]], d: '<path d="M44 18 Q50 10 56 18 V24 H44Z" fill="#24395C"/><g fill="#fff"><circle cx="50" cy="34" r="2.6"/><circle cx="50" cy="44" r="2.6"/><circle cx="50" cy="54" r="2.6"/><circle cx="50" cy="64" r="2.6"/></g>' },
];
const small = FIGURES.slice(0, 5), mid = FIGURES.slice(5, 10), big = FIGURES.slice(10);

// Kokie užrašai prie taškelių: [prašymo frazė, užrašai, jų frazės]
const MODES = {
  count: n => ['dots:q', range(1, n), x => 'n:' + x],
  abc: n => ['dots:abc', LETTERS.slice(0, n).map(l => l.ch), x => 'l:' + x],
  tens: n => ['dots:tens', range(1, n).map(x => x * 10), x => 'n:' + x],
  twos: n => ['dots:twos', range(1, n).map(x => x * 2), x => 'n:' + x],
  back: n => ['dots:back', range(1, n).reverse(), x => 'n:' + x],
};
const plan = (level, tasks) => {
  if (level === 4) return sample([...mid, ...big], tasks).map(f => [f, 'abc']);
  if (level === 5) return shuffle([[pick(mid), 'tens'], [pick(mid), 'twos'], [pick(big), 'back']]).slice(0, tasks);
  return sample([small, mid, big][level - 1], tasks).map(f => [f, 'count']);
};

export const dots = {
  id: 'dots', world: 'draw', tasks: 3,
  async play(api) {
    api.screen.classList.add('cap-top');
    for (const [fig, mode] of plan(api.level, api.tasks)) {
      if (!api.alive) return;
      api.clear();
      const [ask, labels, phrase] = MODES[mode](fig.p.length);
      api.prompt(ask);
      await connect(api, fig, labels, phrase, api.level === 1);
      if (!api.alive) return;
      api.step();
      await wait(500);
    }
  },
};

function connect(api, fig, labels, phrase, guide) {
  return new Promise(resolve => {
    const board = el('div', 'dots-board', `<svg viewBox="0 0 100 100"><g class="fig"><path d="M${fig.p.map(p => p.join(' ')).join('L')}Z" fill="${fig.c}"/>${fig.d}</g><path class="dline" d=""/></svg>`);
    const line = board.querySelector('.dline'), nodes = fig.p.map(([x, y], i) => {
      const b = el('button', 'cdot', `<span>${labels[i]}</span>`);
      b.style.left = x + '%'; b.style.top = y + '%'; b.dataset.i = i;
      board.appendChild(b);
      return b;
    });
    let next = 0, down = false, over = false, lastBad = null;
    board.dataset.next = 0;
    const mark = () => nodes.forEach((n, i) => n.classList.toggle('hint', guide && i === next));
    mark();
    async function hit(i) {
      nodes[i].classList.add('on'); nodes[i].classList.remove('hint');
      next = i + 1; lastBad = null;
      board.dataset.next = next;
      line.setAttribute('d', 'M' + fig.p.slice(0, next).map(p => p.join(' ')).join('L') + (next === nodes.length ? 'Z' : ''));
      if (next < nodes.length) { audio.sfx.count(i); api.say(phrase(labels[i])); mark(); return; }
      over = true;
      audio.sfx.sparkle();
      board.classList.add('ready');
      await wait(450);
      await api.correct(board, ['w:' + fig.w]);
      resolve();
    }
    // galima ir spausti po vieną, ir vesti pirštu neatitraukiant
    const near = e => {
      const r = board.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 100, y = (e.clientY - r.top) / r.height * 100;
      let best = -1, bd = 8.5;
      fig.p.forEach(([a, b], i) => { const d = Math.hypot(a - x, b - y); if (d < bd) { bd = d; best = i; } });
      return best;
    };
    board.addEventListener('pointerdown', e => {
      if (over || !api.alive) return;
      down = true;
      try { board.setPointerCapture(e.pointerId); } catch {}
      const i = near(e);
      if (i === next) hit(i);
      else if (i > next && i !== lastBad) {
        lastBad = i; api.mistake(); audio.sfx.bad(); animate(nodes[i], 'shake', 450);
        nodes[next].classList.add('hint');
      }
    });
    board.addEventListener('pointermove', e => { if (down && !over && api.alive && near(e) === next) hit(next); });
    ['pointerup', 'pointercancel'].forEach(t => board.addEventListener(t, () => (down = false)));
    api.stage.appendChild(board);
  });
}
