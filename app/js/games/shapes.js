// Figūrų ir spalvų pasaulis: Rask figūrą, Spalvos, Figūrų dėlionė.
import { SHAPE_IDS, SHAPES_HARD, SOLIDS, COLORS, COLOR_LEVELS, SHADES, MIXES, shuffle, sample, pick, rnd } from '../data.js';
import { el, animate, wait } from '../ui.js';
import { shapeSVG, solidSVG, balloonSVG, pic } from '../art.js';
import * as audio from '../audio.js';

const NICE = ['#FF5C8A', '#3D8BFF', '#FF8A3D', '#22B573', '#9B6BFF', '#14B8C4', '#F5B700', '#F2343B'];
const SIMILAR_SHAPES = { square: ['rect', 'diamond'], rect: ['square', 'oval'], circle: ['oval'], oval: ['circle', 'rect'], diamond: ['square', 'triangle'], triangle: ['diamond'], star: ['heart'], heart: ['star', 'circle'],
  penta: ['hexa', 'diamond'], hexa: ['penta', 'square'], trap: ['rect', 'half'], half: ['trap', 'circle'], cross: ['star', 'square'] };

export const shape = {
  id: 'shape', world: 'shapes', tasks: 6,
  async play(api) {
    const solid = api.level === 5;                          // 5 lygis – erdviniai kūnai
    const pool = [['circle', 'square', 'triangle', 'star', 'heart'], SHAPE_IDS, SHAPE_IDS, [...SHAPES_HARD, 'diamond', 'oval', 'rect'], SOLIDS][api.level - 1];
    const targets = api.level === 4 ? shuffle([...SHAPES_HARD, 'diamond']) : sample(pool, api.tasks);
    // 1 lygyje figūrų mažiau nei užduočių – papildom (ne ta pačia figūra iš eilės)
    while (targets.length < api.tasks) targets.push(pick(pool.filter(s => s !== targets[targets.length - 1])));
    for (let t = 0; t < api.tasks; t++) {
      api.clear();
      const target = targets[t];
      const k = [3, 4, 4, 5, 4][api.level - 1];
      const set = new Set([target]);
      if (api.level === 3 || api.level === 4) for (const s of SIMILAR_SHAPES[target] || []) if (set.size < 3) set.add(s);
      for (const s of shuffle(pool)) { if (set.size >= k) break; set.add(s); }
      const colors = shuffle(NICE);
      api.prompt('findshape:' + target);
      await api.choose(shuffle([...set]).map((s, i) => {
        const n = el('div', 'shape-box');
        n.innerHTML = solid ? solidSVG(s, colors[i]) : shapeSVG(s, api.level === 1 ? NICE[1] : colors[i], api.level >= 3 && s !== 'circle' ? rnd(60) - 30 : 0);
        return { node: n, correct: s === target, say: ['shape:' + target] };
      }), 'shapes');
      api.step();
    }
  },
};

const ALL_COLORS = { ...COLORS, ...SHADES };
const TWINS = { sky: ['blue', 'navy'], navy: ['blue', 'black'], lime: ['green', 'yellow'], sand: ['yellow', 'brown'], gray: ['black', 'white'], wine: ['red', 'brown'] };   // lengva supainioti

// 5 lygis: kokia spalva išeis sumaišius dvi
async function mixColors(api) {
  for (const [a, b, res] of shuffle(MIXES)) {
    if (!api.alive) return;
    api.clear();
    const eq = el('div', 'equation mix'), hole = el('div', 'eq-num q', '?');
    const blob = c => pic('color:' + ALL_COLORS[c].hex);
    eq.append(blob(a), el('div', 'op', '+'), blob(b), el('div', 'op', '='), hole);
    api.stage.appendChild(eq);
    api.prompt('mix:' + res);
    const others = sample(['orange', 'green', 'purple', 'pink', 'gray', 'sky', 'brown', 'black'].filter(c => c !== res && c !== a && c !== b), 3);
    await api.choose(shuffle([res, ...others]).map(c => ({ node: blob(c), correct: c === res, say: ['color:' + res], onPick: c === res ? () => hole.replaceWith(blob(res)) : null })), 'pics large');
    api.step();
  }
}

export const color = {
  id: 'color', world: 'shapes', tasks: 6,
  async play(api) {
    if (api.level === 5) return mixColors(api);
    const pool = api.level === 4 ? Object.keys(SHADES) : COLOR_LEVELS[api.level - 1];
    const targets = [];
    while (targets.length < api.tasks) targets.push(...shuffle(pool));
    for (let t = 0; t < api.tasks; t++) {
      api.clear();
      const target = targets[t];
      const k = [3, 4, 4, 5][api.level - 1];
      const twins = api.level === 4 ? TWINS[target] : [];
      const opts = shuffle([target, ...twins, ...sample(pool.filter(c => c !== target), k - 1 - twins.length)]);
      const asShapes = api.level === 3 && t % 2 === 1;
      api.prompt('findcolor:' + target);
      await api.choose(opts.map(c => {
        const n = el('div', asShapes ? 'shape-box' : 'balloon-box');
        n.innerHTML = asShapes ? shapeSVG(pick(SHAPE_IDS), COLORS[c].hex) : balloonSVG(ALL_COLORS[c].hex);
        return { node: n, correct: c === target, say: ['color:' + target] };
      }), 'colors');
      api.step();
    }
  },
};

// ---- Figūrų dėlionė ----
const SCENES = {
  house: { word: 'w:NAMAS', bg: '#DFF3FF', pieces: [
    ['rect', 120, 140, 160, 130, '#FFB547'], ['tri', 100, 55, 200, 85, '#F2343B'], ['rect', 180, 195, 40, 75, '#8B5A2B'],
    ['circle', 136, 160, 34, 34, '#7FD3FF'], ['rect', 232, 160, 34, 34, '#7FD3FF']] },
  tree: { word: 'w:MEDIS', bg: '#E8FBE8', pieces: [
    ['rect', 180, 170, 40, 100, '#8B5A2B'], ['circle', 115, 30, 170, 170, '#22B24C'], ['circle', 150, 80, 30, 30, '#F2343B'],
    ['circle', 225, 125, 30, 30, '#F2343B'], ['circle', 320, 12, 60, 60, '#FFD21F']] },
  car: { word: 'w:MAŠINA', bg: '#FFF4DF', pieces: [
    ['rect', 150, 110, 110, 60, '#3D8BFF'], ['rect', 70, 160, 260, 70, '#3D8BFF'], ['rect', 170, 122, 30, 38, '#BFE8FF'],
    ['rect', 210, 122, 30, 38, '#BFE8FF'], ['circle', 100, 200, 60, 60, '#333344'], ['circle', 240, 200, 60, 60, '#333344']] },
  rocket: { word: 'w:RAKETA', bg: '#E6E3FF', pieces: [
    ['rect', 170, 80, 60, 150, '#E8ECF5'], ['tri', 170, 20, 60, 60, '#F2343B'], ['tri', 130, 170, 40, 60, '#F2343B'],
    ['tri', 230, 170, 40, 60, '#F2343B'], ['circle', 182, 110, 36, 36, '#3D8BFF'], ['triDown', 180, 230, 40, 50, '#FF8A1F']] },
  robot: { word: 'w:ROBOTAS', bg: '#E3F7F7', pieces: [
    ['rect', 150, 100, 100, 110, '#9BA7BD'], ['rect', 160, 30, 80, 65, '#B8C3D6'], ['circle', 172, 45, 22, 22, '#22B24C'],
    ['circle', 206, 45, 22, 22, '#22B24C'], ['rect', 110, 110, 40, 16, '#FF8A1F'], ['rect', 250, 110, 40, 16, '#FF8A1F'],
    ['rect', 165, 210, 25, 60, '#6B7891'], ['rect', 210, 210, 25, 60, '#6B7891'], ['triDown', 185, 130, 30, 26, '#F2343B']] },
  castle: { word: 'puz:castle', bg: '#EFE9FF', pieces: [
    ['rect', 140, 140, 120, 125, '#C9B7E8'], ['rect', 88, 105, 52, 160, '#A98FD6'], ['rect', 260, 105, 52, 160, '#A98FD6'],
    ['tri', 78, 48, 72, 57, '#F2447B'], ['tri', 250, 48, 72, 57, '#F2447B'], ['tri', 158, 78, 84, 62, '#FF8A1F'],
    ['rect', 178, 203, 44, 62, '#8B5A2B'], ['circle', 183, 153, 34, 34, '#FFE27A'], ['rect', 102, 138, 24, 32, '#7FD3FF'], ['rect', 274, 138, 24, 32, '#7FD3FF']] },
  train: { word: 'w:TRAUKINYS', bg: '#E8FBE8', pieces: [
    ['rect', 50, 122, 130, 80, '#F2343B'], ['rect', 172, 72, 92, 130, '#3D8BFF'], ['rect', 189, 90, 58, 44, '#BFE8FF'], ['rect', 74, 74, 30, 48, '#333344'],
    ['triDown', 60, 42, 58, 32, '#FFD21F'], ['rect', 278, 122, 94, 80, '#22B24C'], ['circle', 58, 188, 50, 50, '#333344'], ['circle', 116, 188, 50, 50, '#333344'],
    ['circle', 186, 178, 62, 62, '#5B6478'], ['circle', 284, 192, 42, 42, '#333344'], ['circle', 328, 192, 42, 42, '#333344']] },
  ship: { word: 'w:LAIVAS', bg: '#D6F0FF', pieces: [
    ['rect', 194, 38, 12, 140, '#6B4423'], ['tri', 206, 52, 92, 112, '#FFFFFF'], ['tri', 110, 80, 84, 84, '#FFD21F'], ['rect', 206, 22, 38, 20, '#F2343B'],
    ['triDown', 60, 178, 80, 50, '#8B5A2B'], ['triDown', 260, 178, 80, 50, '#8B5A2B'], ['rect', 100, 178, 200, 50, '#A56A35'],
    ['circle', 126, 190, 26, 26, '#BFE8FF'], ['circle', 187, 190, 26, 26, '#BFE8FF'], ['circle', 248, 190, 26, 26, '#BFE8FF'], ['rect', 20, 228, 360, 46, '#3D8BFF'], ['circle', 326, 14, 56, 56, '#FFB400']] },
};
const SCENE_LEVELS = [['house', 'tree', 'car'], ['house', 'tree', 'car', 'rocket'], ['rocket', 'robot', 'car', 'house'], ['castle', 'train', 'ship'], ['castle', 'train', 'ship', 'robot', 'rocket']];

function shapeEl(t, w, h, fill, extra = '') {
  const NS = 'http://www.w3.org/2000/svg';
  let e;
  if (t === 'rect') { e = document.createElementNS(NS, 'rect'); e.setAttribute('width', w); e.setAttribute('height', h); e.setAttribute('rx', 4); }
  else if (t === 'circle') { e = document.createElementNS(NS, 'ellipse'); e.setAttribute('cx', w / 2); e.setAttribute('cy', h / 2); e.setAttribute('rx', w / 2); e.setAttribute('ry', h / 2); }
  else { e = document.createElementNS(NS, 'path'); e.setAttribute('d', t === 'tri' ? `M${w / 2} 0 L${w} ${h} L0 ${h}Z` : `M0 0 L${w} 0 L${w / 2} ${h}Z`); }
  e.setAttribute('fill', fill);
  if (extra) e.setAttribute('class', extra);
  return e;
}
const shapeName = (t, w, h) => t === 'rect' ? (w === h ? 'shape:square' : 'shape:rect') : t === 'circle' ? (w === h ? 'shape:circle' : 'shape:oval') : 'shape:triangle';

function playScene(api, sceneId) {
  const NS = 'http://www.w3.org/2000/svg';
  const sc = SCENES[sceneId];
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 640 300');
  svg.classList.add('puzzle');
  // 5 lygis: matyti tik bendras siluetas; suklydus detalių kontūrai trumpam pasirodo
  const outline = api.level === 5;
  if (outline) svg.classList.add('silhouette');
  let peek;
  const showOutline = () => { if (!outline) return; svg.classList.add('peek'); clearTimeout(peek); peek = setTimeout(() => svg.classList.remove('peek'), 2500); };
  const board = document.createElementNS(NS, 'rect');
  Object.entries({ x: 0, y: 0, width: 400, height: 300, rx: 18, fill: sc.bg }).forEach(([k, v]) => board.setAttribute(k, v));
  const tray = document.createElementNS(NS, 'rect');
  Object.entries({ x: 410, y: 0, width: 230, height: 300, rx: 18, fill: '#ffffff', opacity: 0.7 }).forEach(([k, v]) => tray.setAttribute(k, v));
  const slotsG = document.createElementNS(NS, 'g'), placedG = document.createElementNS(NS, 'g'), freeG = document.createElementNS(NS, 'g');
  svg.append(board, tray, slotsG, placedG, freeG);

  const slots = sc.pieces.map(([t, x, y, w, h, c], z) => {
    const s = shapeEl(t, w, h, api.level === 1 ? c : 'none', 'pz-slot');
    if (api.level === 1) s.setAttribute('fill-opacity', '0.22');
    // siluete langai ir durys matomi kaip šviesesnės dėmės
    if (outline && sc.pieces.slice(0, z).some(([, X, Y, W, H]) => x >= X - 2 && y >= Y - 2 && x + w <= X + W + 2 && y + h <= Y + H + 2)) s.classList.add('inner');
    s.setAttribute('transform', `translate(${x} ${y})`);
    slotsG.appendChild(s);
    return { t, x, y, w, h, c, z, key: `${t}${w}x${h}`, filled: false };
  });

  const order = shuffle(slots.map((_, i) => i));
  const pieces = order.map((si, i) => {
    const s = slots[si];
    const g = document.createElementNS(NS, 'g');
    g.classList.add('piece');
    g.appendChild(shapeEl(s.t, s.w, s.h, s.c));
    const col = i % 2, row = Math.floor(i / 2);
    const cellW = 110, cellH = Math.min(100, 288 / Math.ceil(slots.length / 2));
    const k = Math.min(1, (cellW - 14) / s.w, (cellH - 10) / s.h);
    const home = { x: 418 + col * cellW + (cellW - s.w * k) / 2, y: 6 + row * cellH + (cellH - s.h * k) / 2, k };
    const piece = { g, s, home, placed: false };
    setPos(piece, home.x, home.y, home.k);
    freeG.appendChild(g);
    g.addEventListener('pointerdown', e => startDrag(e, piece));
    return piece;
  });

  function setPos(p, x, y, k) { p.x = x; p.y = y; p.k = k; p.g.style.transform = `translate(${x}px, ${y}px) scale(${k})`; }
  function svgPoint(e) {
    const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY;
    return pt.matrixTransform(svg.getScreenCTM().inverse());
  }

  let drag = null, resolveScene;
  function startDrag(e, p) {
    if (p.placed || !api.alive) return;
    e.preventDefault();
    try { svg.setPointerCapture(e.pointerId); } catch {}
    const q = svgPoint(e);
    drag = { p, id: e.pointerId };
    p.g.classList.add('dragging');
    freeG.appendChild(p.g);
    setPos(p, q.x - p.s.w / 2, q.y - p.s.h / 2, 1);
    audio.sfx.tap();
  }
  svg.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const q = svgPoint(e);
    setPos(drag.p, q.x - drag.p.s.w / 2, q.y - drag.p.s.h / 2, 1);
  });
  const end = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const p = drag.p; drag = null;
    p.g.classList.remove('dragging');
    const cx = p.x + p.s.w / 2, cy = p.y + p.s.h / 2;
    let best = null, bd = 1e9;
    for (const s of slots) {
      if (s.filled || s.key !== p.s.key) continue;
      const d = Math.hypot(cx - (s.x + s.w / 2), cy - (s.y + s.h / 2));
      if (d < bd) { bd = d; best = s; }
    }
    if (best && bd < (api.level >= 4 ? 42 : Math.max(60, Math.min(best.w, best.h) * 0.7))) {
      best.filled = true; p.placed = true;
      p.g.classList.add('placed');
      setPos(p, best.x, best.y, 1);
      p.z = best.z;
      // sudėti pagal sluoksnius (durys ant namo ir t.t.)
      const placed = pieces.filter(x => x.placed).sort((a, b) => a.z - b.z);
      placed.forEach(x => placedG.appendChild(x.g));
      audio.sfx.snap();
      api.say(shapeName(p.s.t, p.s.w, p.s.h));
      if (slots.every(s => s.filled)) resolveScene();
    } else {
      if (bd < 1e9 && cx < 400) { api.mistake(); audio.sfx.bad(); showOutline(); }
      setPos(p, p.home.x, p.home.y, p.home.k);
    }
  };
  svg.addEventListener('pointerup', end);
  svg.addEventListener('pointercancel', end);

  api.stage.appendChild(svg);
  return { done: new Promise(r => (resolveScene = r)), svg, word: sc.word };
}

export const puzzle = {
  id: 'puzzle', world: 'shapes', tasks: 3,
  async play(api) {
    const scenes = sample(SCENE_LEVELS[api.level - 1], api.tasks);
    for (let t = 0; t < api.tasks; t++) {
      api.clear();
      const s = playScene(api, scenes[t]);
      api.prompt('puz:q', api.level === 5 && t === 0 ? 'puz:shadow' : null);
      await s.done;
      await wait(300);
      animate(s.svg, 'pop', 500);
      await api.correct(s.svg, [s.word]);
      api.step();
    }
  },
};
