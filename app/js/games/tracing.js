// Rašymo pasaulis: vedžiojimas pirštu – mano vardas, šeimos vardai, raidės, skaičiai.
import { TRACE, sampleStroke } from './trace-data.js';
import { sample, pick } from '../data.js';
import { el, wait, burst, animate } from '../ui.js';
import * as audio from '../audio.js';

const INK = ['#FF5C8A', '#3D8BFF', '#22B573', '#FF8A3D', '#9B6BFF', '#14B8C4'];
const VB = { x: -8, y: -34, w: 116, h: 162 };   // matomas laukas raidžių koordinatėmis
const LOOK = 12;                                  // kiek taškų į priekį galima "peršokti"
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

// Viena raidė/skaitmuo: grąžina Promise su {lost} kai visi brūkšniai nuvedžioti
function traceOne(api, host, ch, R) {
  return new Promise(resolve => {
    const strokes = TRACE[ch].map(s => ({ ...sampleStroke(s), done: false }));
    const canvas = el('canvas', 'trace-canvas');
    host.appendChild(canvas);
    const g = canvas.getContext('2d');
    let sc = 1, ox = 0, oy = 0, dpr = 1, W = 0, H = 0;
    let cur = 0, p = 0, tracing = false, last = null, finger = null, lost = 0, finished = false, lastHint = 0, hintUntil = 0;

    function layout() {
      const r = canvas.getBoundingClientRect();
      dpr = window.devicePixelRatio || 1; W = r.width; H = r.height;
      canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
      sc = Math.min(W / VB.w, H / VB.h);
      ox = (W - VB.w * sc) / 2 - VB.x * sc;
      oy = (H - VB.h * sc) / 2 - VB.y * sc;
    }
    const ro = new ResizeObserver(layout); ro.observe(canvas); layout();
    const X = x => ox + x * sc, Y = y => oy + y * sc;
    const fromClient = (cx, cy) => { const r = canvas.getBoundingClientRect(); return [(cx - r.left - ox) / sc, (cy - r.top - oy) / sc]; };

    function path(pts, a = 0, b = pts.length - 1) {
      g.beginPath();
      g.moveTo(X(pts[a][0]), Y(pts[a][1]));
      for (let i = a + 1; i <= b; i++) g.lineTo(X(pts[i][0]), Y(pts[i][1]));
    }
    function arrowHead(pts, i, size, color) {
      const a = pts[Math.max(0, i - 2)], b = pts[Math.min(pts.length - 1, i + 2)];
      const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      const [x, y] = pts[i];
      g.save(); g.translate(X(x), Y(y)); g.rotate(ang);
      g.beginPath(); g.moveTo(size * sc, 0); g.lineTo(-size * 0.6 * sc, size * 0.75 * sc); g.lineTo(-size * 0.6 * sc, -size * 0.75 * sc); g.closePath();
      g.fillStyle = color; g.fill(); g.restore();
    }

    function draw(t) {
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, W, H);
      g.lineCap = 'round'; g.lineJoin = 'round';
      // sąsiuvinio linijos
      g.strokeStyle = '#B9D6F5'; g.lineWidth = 2;
      for (const y of [0, 100]) { g.beginPath(); g.moveTo(0, Y(y)); g.lineTo(W, Y(y)); g.stroke(); }
      g.setLineDash([10, 10]); g.beginPath(); g.moveTo(0, Y(50)); g.lineTo(W, Y(50)); g.stroke(); g.setLineDash([]);
      // šešėlinė raidė
      for (const s of strokes) {
        if (s.dot) { g.fillStyle = '#E4E8F2'; g.beginPath(); g.arc(X(s.pts[0][0]), Y(s.pts[0][1]), 9 * sc, 0, 7); g.fill(); continue; }
        g.strokeStyle = '#E4E8F2'; g.lineWidth = 18 * sc; path(s.pts); g.stroke();
      }
      // nuvedžioti brūkšniai
      strokes.forEach((s, i) => {
        const col = INK[i % INK.length];
        if (s.dot) { if (s.done) { g.fillStyle = col; g.beginPath(); g.arc(X(s.pts[0][0]), Y(s.pts[0][1]), 7 * sc, 0, 7); g.fill(); } return; }
        if (s.done) { g.strokeStyle = col; g.lineWidth = 12 * sc; path(s.pts); g.stroke(); }
      });
      if (!finished) {
        const s = strokes[cur], col = INK[cur % INK.length];
        const pulse = 1 + 0.18 * Math.sin(t / 180) + (t < hintUntil ? 0.5 : 0);
        if (s.dot) {
          g.fillStyle = '#2DBE60'; g.beginPath(); g.arc(X(s.pts[0][0]), Y(s.pts[0][1]), 8 * sc * pulse, 0, 7); g.fill();
        } else {
          // taškinė vedimo linija + kryptį rodančios rodyklės
          // 1 lygis – taškeliai ir rodyklės, 2 – tik taškeliai, 3 – savarankiškai (pagalba tik suklydus)
          const help = t < hintUntil;
          g.fillStyle = '#AEB6CC';
          if (api.level < 3 || help) for (let i = p; i < s.pts.length; i += 3) { g.beginPath(); g.arc(X(s.pts[i][0]), Y(s.pts[i][1]), 1.6 * sc, 0, 7); g.fill(); }
          if (api.level === 1 || help) for (let i = p + 14; i < s.pts.length - 4; i += 16) arrowHead(s.pts, i, 4.5, '#AEB6CC');
          if (p > 0) { g.strokeStyle = col; g.lineWidth = 12 * sc; path(s.pts, 0, p); g.stroke(); }
          // pradžios / tęsinio taškas
          const [sx, sy] = s.pts[p];
          if (!tracing) {
            g.fillStyle = '#2DBE60'; g.beginPath(); g.arc(X(sx), Y(sy), 9 * sc * pulse, 0, 7); g.fill();
            if (p === 0) {
              g.fillStyle = '#fff'; g.font = `900 ${11 * sc}px system-ui, Roboto, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
              g.fillText(String(cur + 1), X(sx), Y(sy) + 0.5);
            }
            const ai = Math.min(s.pts.length - 1, p + 8);
            if (ai > p) arrowHead(s.pts, ai, 6, '#2DBE60');
          }
        }
        if (finger && tracing) {
          g.fillStyle = '#FFC531'; g.font = `${16 * sc}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.fillText('★', X(finger[0]), Y(finger[1]));
        }
        requestAnimationFrame(draw);
      }
    }
    requestAnimationFrame(draw);

    function hint() {
      hintUntil = performance.now() + (api.level === 3 ? 2500 : 900);
      const now = Date.now();
      if (now - lastHint > 5000) { lastHint = now; api.say('tr:start'); }
    }

    function completeStroke() {
      strokes[cur].done = true;
      audio.sfx.snap();
      cur++; p = 0;
      if (cur >= strokes.length) {
        finished = true; tracing = false;
        ro.disconnect();
        requestAnimationFrame(draw);
        resolve({ lost, canvas });
        return false;
      }
      return true;
    }

    function advance(from, to) {
      const steps = Math.max(1, Math.ceil(dist(from, to) / 1.5));
      for (let k = 1; k <= steps; k++) {
        if (!tracing || finished) return;
        const q = [from[0] + (to[0] - from[0]) * k / steps, from[1] + (to[1] - from[1]) * k / steps];
        const s = strokes[cur];
        // artimiausias taškas priekyje (ne tolimiausias – kitaip ties „9“ ar „B“ posūkiu peršoktų į kitą brūkšnio dalį)
        const endI = s.pts.length - 1;
        let best = p, bd = dist(q, s.pts[p]);
        for (let j = p + 1; j <= Math.min(p + LOOK, endI); j++) { const d = dist(q, s.pts[j]); if (d < bd) { bd = d; best = j; } }
        if (bd < R) p = best;
        else if (dist(q, s.pts[p]) > R * 2) { tracing = false; lost++; return; }
        if (p >= endI - 2 || (p >= endI - LOOK && dist(q, s.pts[endI]) < R)) {
          if (!completeStroke()) return;
          const n = strokes[cur];
          tracing = !n.dot && dist(q, n.pts[0]) < R * 1.3;
          if (n.dot && dist(q, n.pts[0]) < R * 1.3) { /* taškas – reikia paliesti atskirai */ }
        }
      }
    }

    canvas.addEventListener('pointerdown', e => {
      if (finished || !api.alive) return;
      try { canvas.setPointerCapture(e.pointerId); } catch {}
      const q = fromClient(e.clientX, e.clientY);
      finger = q; last = q;
      const s = strokes[cur];
      if (s.dot) { if (dist(q, s.pts[0]) < R * 1.5) completeStroke(); else hint(); return; }
      if (dist(q, s.pts[p]) < R * 1.4) tracing = true; else hint();
    });
    canvas.addEventListener('pointermove', e => {
      if (!finger || finished) return;
      const q = fromClient(e.clientX, e.clientY);
      if (tracing) advance(last, q);
      finger = q; last = q;
    });
    const up = () => { finger = null; tracing = false; };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
  });
}

const tolerance = level => [17, 14, 11][level - 1];
const nameId = c => (/\d/.test(c) ? 'n:' + c : 'l:' + c);

// Žodžių vedžiojimas (vardai) – kiekviena raidė = viena užduotis
async function traceWords(api, words, intro) {
  const R = tolerance(api.level);
  let first = true;
  for (const word of words) {
    api.clear();
    const head = el('div', 'trace-head');
    const chips = [...word].map(c => el('span', 'chip', c));
    chips.forEach(c => head.appendChild(c));
    const area = el('div', 'trace-area');
    api.stage.append(head, area);
    api.setPrompt('tr:q');
    if (first) { await api.say(intro, 'tr:q'); first = false; }
    const letters = [...word];
    for (let i = 0; i < letters.length; i++) {
      if (!api.alive) return;
      chips.forEach((c, k) => c.classList.toggle('cur', k === i));
      area.innerHTML = '';
      api.say(nameId(letters[i]));
      const res = await traceOne(api, area, letters[i], R);
      if (res.lost > 4) api.mistake();
      chips[i].classList.add('done'); chips[i].classList.remove('cur');
      animate(chips[i], 'pop', 400);
      audio.sfx.sparkle(); burst(res.canvas, 6);
      api.step();
      await wait(500);
    }
    await api.correct(head, ['w:' + word]);
  }
}

// Atskiri simboliai (raidės / skaitmenys)
export async function traceItems(api, items, intro) {
  const R = tolerance(api.level);
  api.clear();
  const head = el('div', 'trace-head');
  const chips = items.map(c => el('span', 'chip', c));
  chips.forEach(c => head.appendChild(c));
  const area = el('div', 'trace-area');
  api.stage.append(head, area);
  api.setPrompt('tr:q');
  await api.say(intro, 'tr:q');
  for (let i = 0; i < items.length; i++) {
    if (!api.alive) return;
    chips.forEach((c, k) => c.classList.toggle('cur', k === i));
    area.innerHTML = '';
    api.say(nameId(items[i]));
    const res = await traceOne(api, area, items[i], R);
    if (res.lost > 4) api.mistake();
    chips[i].classList.add('done'); chips[i].classList.remove('cur');
    burst(res.canvas, 8);
    await api.correct(chips[i], [nameId(items[i])]);
    api.step();
  }
}

const FAMILY_WORDS = [
  [['MAMA', 'TĖTIS'], ['MIKAS', 'BENAS'], ['DANAS', 'MAMA']],
  [['ĄŽUOLAS', 'BENAS'], ['SANDRA', 'DANAS'], ['SIMONA', 'MIKAS']],
  [['SIMONA', 'IRMANTAS'], ['SENELIS', 'SANDRA'], ['MOČIUTĖ', 'SENELIS'], ['ĄŽUOLAS', 'IRMANTAS']],
];
let familyPlan = FAMILY_WORDS[0][0];   // parenkama raundo pradžioje (tasksFor)

export const trname = {
  id: 'trname', world: 'writing', tasksFor: () => 8,
  play: api => traceWords(api, ['DOMANTAS'], 'tr:name'),
};

export const trfamily = {
  id: 'trfamily', world: 'writing',
  tasksFor(level) { familyPlan = pick(FAMILY_WORDS[level - 1]); return familyPlan.join('').length; },
  play: api => traceWords(api, familyPlan, 'tr:family'),
};

export const trletters = {
  id: 'trletters', world: 'writing', tasks: 5,
  play(api) {
    const pools = ['ILTEFH', 'ILTEFHAVNMKZOCUPDJ', Object.keys(TRACE).filter(k => !/\d/.test(k)).join('')];
    return traceItems(api, sample([...pools[api.level - 1]], 5), 'tr:letters');
  },
};

export const trdigits = {
  id: 'trdigits', world: 'writing', tasks: 5,
  play(api) {
    const items = api.level === 1 ? ['1', '2', '3', '4', '5'] : sample(['0', '1', '2', '3', '4', '5', '6', '7', '8', '9'], 5);
    return traceItems(api, items, 'tr:digits');
  },
};
