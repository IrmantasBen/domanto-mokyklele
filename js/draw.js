// Piešimo studija: laisvas piešimas, spalvinimas ir galerija. Darbeliai saugomi tik planšetėje (IndexedDB).
import * as audio from './audio.js';
import { mediaGet, mediaPut, mediaDel, mediaKeys } from './store.js';
import { GAME_INFO, FAMILY_IDS } from './data.js';
import { el, button, tap, animate, overlay } from './ui.js';
import { avatar, avatarSVG, photoOf, pic } from './art.js';
import { MASCOTS, mascotSVG } from './mascots.js';

const W = 1600, H = 1000, MAX_SAVED = 60, INK = '#3A4256';
const COLORS = ['#222222', '#F2343B', '#FF8A1F', '#FFD21F', '#8BD94C', '#1F9E48', '#7FD3FF', '#2F6BFF', '#8E44D9', '#FF7EB9', '#8B5A2B', '#F6CDA8'];
const STAMPS = ['⭐', '❤️', '☀️', '🌈', '☁️', '🌸', '🌳', '🏠', '🚗', '🚂', '🚀', '✈️', '⛵', '🦖', '🐶', '🐱', '🦋', '🐟', '⚽', '👑'];

// ---------- studijos langas ----------
export function showDraw(app) {
  if (!app.enter('world theme-draw', 'world', app.hub)) return;
  const top = el('div', 'world-top');
  top.append(button('round home', '<span>⬅</span>', app.back), el('h2', 'world-title', '🎨 Piešimo studija'));
  const grid = el('div', 'game-grid n4 draw-menu');
  [['Laisvas piešimas', '🖌️', () => showCanvas(app)], ['Spalvinimas', '🖍️', () => showPages(app)],
    [GAME_INFO.dots[0], GAME_INFO.dots[1], () => app.levels('dots')], ['Mano darbeliai', '🖼️', () => showGallery(app)]].forEach(([title, icon, go], i) => {
    const t = button('game-tile', '', () => { audio.sfx.tap(); go(); });
    t.style.setProperty('--c', ['#EC4F9A', '#F2711C', '#3D8BFF', '#22B573'][i]);
    t.style.animationDelay = i * 0.06 + 's';
    t.append(app.icon(icon, 'gt-icon'), el('span', 'gt-title', title));
    grid.appendChild(t);
  });
  app.screen.append(top, grid);
  audio.say('wd:draw');
}

// ---------- bendra: spalvų juosta ir išsaugojimas ----------
function palette(onPick, extra = []) {
  const box = el('div', 'palette'), items = [...COLORS, ...extra];
  items.forEach((c, i) => {
    const b = el('button', 'swatch' + (c === 'rainbow' ? ' rainbow' : '') + (i === 1 ? ' on' : ''));
    if (c !== 'rainbow') b.style.background = c;
    b.dataset.c = c;
    tap(b, () => { box.querySelectorAll('.on').forEach(x => x.classList.remove('on')); b.classList.add('on'); audio.sfx.tap(); onPick(c); });
    box.appendChild(b);
  });
  return box;
}
async function saveDrawing(blob, node) {
  if (!blob) return;
  const keys = (await mediaKeys()).filter(k => String(k).startsWith('draw:'));
  if (keys.length >= MAX_SAVED) { audio.sfx.bad(); audio.say('draw:full'); return; }
  await mediaPut('draw:' + Date.now(), { blob });
  audio.sfx.tada(); animate(node, 'pop', 500);
  audio.say('draw:saved');
}

// ---------- laisvas piešimas ----------
function stampImage(s) {
  const img = new Image();
  const id = s.slice(1);
  img.src = photoOf(id) || 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(avatarSVG(id).replace('<svg ', '<svg width="200" height="200" '));
  return img;
}
let draftSaved = Promise.resolve();
const canvasBlob = c => new Promise(r => c.toBlob(r, 'image/png'));

export async function showCanvas(app) {
  if (!app.enter('draw theme-draw', 'draw', () => showDraw(app))) return;
  const { screen } = app;
  let color = COLORS[1], size = 26, tool = 'pen', stamp = '⭐', changed = false, timer = null;
  const ops = [], live = new Map(), images = {};
  FAMILY_IDS.forEach(id => { images['@' + id] = stampImage('@' + id); });

  const cv = el('canvas', 'draw-canvas'), ctx = cv.getContext('2d');
  const base = document.createElement('canvas'), bctx = base.getContext('2d');
  cv.width = base.width = W; cv.height = base.height = H;
  bctx.fillStyle = '#fff'; bctx.fillRect(0, 0, W, H);
  const redraw = () => { ctx.drawImage(base, 0, 0); ops.forEach(o => paint(ctx, o)); };

  function segment(c, o, i) {                       // atkarpa tarp taškų i-1 ir i (glodi kreivė per vidurio taškus)
    const p = o.p, at = k => p[Math.max(0, Math.min(p.length - 1, k))], [ax, ay] = at(i - 2), [bx, by] = at(i - 1), [x, y] = at(i);
    c.strokeStyle = o.c === 'rainbow' ? `hsl(${(o.h + i * 5) % 360} 95% 55%)` : o.c;
    c.lineWidth = o.w; c.lineCap = c.lineJoin = 'round';
    c.beginPath(); c.moveTo((ax + bx) / 2, (ay + by) / 2); c.quadraticCurveTo(bx, by, (bx + x) / 2, (by + y) / 2); c.stroke();
  }
  function paint(c, o) {
    if (o.k === 'clear') { c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); return; }
    if (o.k === 'stamp') {
      if (o.s.startsWith('@')) {
        const img = images[o.s], r = o.z / 2;
        if (!img.complete || !img.naturalWidth) return;
        c.save(); c.beginPath(); c.arc(o.x, o.y, r, 0, 7); c.clip(); c.drawImage(img, o.x - r, o.y - r, o.z, o.z); c.restore();
        c.strokeStyle = '#fff'; c.lineWidth = o.z * 0.05; c.beginPath(); c.arc(o.x, o.y, r, 0, 7); c.stroke();
      } else {
        c.fillStyle = '#222'; c.font = `${o.z}px system-ui, "Noto Color Emoji", "Segoe UI Emoji"`; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(o.s, o.x, o.y + o.z * 0.05);
      }
      return;
    }
    if (o.p.length === 1) { c.fillStyle = o.c === 'rainbow' ? `hsl(${o.h} 95% 55%)` : o.c; c.beginPath(); c.arc(o.p[0][0], o.p[0][1], o.w / 2, 0, 7); c.fill(); return; }
    for (let i = 1; i < o.p.length; i++) segment(c, o, i);
    const n = o.p.length;                                                     // paskutinė pusė atkarpos iki piršto
    c.beginPath(); c.moveTo((o.p[n - 2][0] + o.p[n - 1][0]) / 2, (o.p[n - 2][1] + o.p[n - 1][1]) / 2); c.lineTo(...o.p[n - 1]); c.stroke();
  }
  function add(o) {
    ops.push(o); changed = true;
    while (ops.length > 40) paint(bctx, ops.shift());                         // atšaukti galima iki 40 veiksmų
  }
  const pos = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; };
  cv.addEventListener('pointerdown', e => {
    e.preventDefault(); stamps.classList.remove('open');
    try { cv.setPointerCapture(e.pointerId); } catch {}
    const [x, y] = pos(e);
    if (tool === 'stamp') { const o = { k: 'stamp', s: stamp, x, y, z: { 10: 110, 26: 190, 60: 320 }[size] }; add(o); paint(ctx, o); audio.sfx.pop(); return; }
    const o = { k: 'line', c: tool === 'rubber' ? '#fff' : color, w: tool === 'rubber' ? size * 1.6 : size, h: Math.random() * 360, p: [[x, y]] };
    add(o); live.set(e.pointerId, o); paint(ctx, o);
  });
  cv.addEventListener('pointermove', e => {
    const o = live.get(e.pointerId); if (!o) return;
    const all = e.getCoalescedEvents?.() || [];
    for (const m of all.length ? all : [e]) {
      const [x, y] = pos(m), l = o.p[o.p.length - 1];
      if (Math.hypot(x - l[0], y - l[1]) < 4) continue;
      o.p.push([x, y]); segment(ctx, o, o.p.length - 1);
    }
  });
  const end = e => { const o = live.get(e.pointerId); live.delete(e.pointerId); if (o && o.p.length > 1) paint(ctx, { ...o, p: o.p.slice(-2) }); clearTimeout(timer); timer = setTimeout(keep, 1200); };
  ['pointerup', 'pointercancel'].forEach(t => cv.addEventListener(t, end));

  // įrankiai
  const toolBtn = (cls, label, fn) => button('tool ' + cls, `<span>${label}</span>`, fn);
  const setTool = t => { tool = t; [pen, rubber, stampBtn].forEach(b => b.classList.toggle('on', b === { pen, rubber, stamp: stampBtn }[t])); if (t !== 'stamp') stamps.classList.remove('open'); };
  const pal = palette(c => { color = c; setTool('pen'); }, ['rainbow']);
  const pen = toolBtn('pen', '🖌️', () => setTool('pen')), rubber = toolBtn('rubber', '🧽', () => setTool('rubber'));
  const stampBtn = toolBtn('stamp-btn', '⭐', () => { setTool('stamp'); stamps.classList.toggle('open'); });
  const sizes = el('div', 'sizes');
  [10, 26, 60].forEach((s, i) => {
    const b = button('tool size' + (s === size ? ' on' : ''), `<i style="width:${[1.4, 3, 5.4][i]}vmin;height:${[1.4, 3, 5.4][i]}vmin"></i>`, () => { size = s; sizes.querySelectorAll('.on').forEach(x => x.classList.remove('on')); b.classList.add('on'); });
    sizes.appendChild(b);
  });
  const undo = toolBtn('undo', '↩️', () => { if (ops.length) { ops.pop(); redraw(); changed = true; audio.sfx.flip(); } });
  const clean = toolBtn('clean', '📄', () => { add({ k: 'clear' }); redraw(); audio.sfx.flip(); });
  const save = toolBtn('save', '💾', async () => saveDrawing(await canvasBlob(cv), cv));
  const stamps = el('div', 'stamps');
  [...FAMILY_IDS.map(id => '@' + id), ...STAMPS].forEach(s => {
    const b = el('button', 'stamp'); b.appendChild(pic(s));
    tap(b, () => { stamp = s; stampBtn.innerHTML = ''; stampBtn.appendChild(pic(s)); stamps.classList.remove('open'); audio.sfx.tap(); });
    stamps.appendChild(b);
  });
  const left = el('div', 'draw-side'), right = el('div', 'draw-side');
  left.append(button('round home', '<span>⬅</span>', app.back), pen, stampBtn, rubber, sizes);
  right.append(undo, clean, save);
  const mid = el('div', 'draw-mid');
  mid.append(cv, stamps);
  screen.append(left, mid, right, pal);
  setTool('pen');
  audio.setCaptionElement(null);

  // nebaigtas piešinys išlieka: įsimenamas po kiekvieno brūkšnio ir išeinant, grįžus – parodomas
  function keep() { if (changed) { changed = false; draftSaved = canvasBlob(cv).then(b => b && mediaPut('draft:free', { blob: b })).catch(() => {}); } }
  const onHide = () => { if (document.visibilityState === 'hidden') keep(); };
  document.addEventListener('visibilitychange', onHide);
  screen._cleanup = () => { clearTimeout(timer); keep(); document.removeEventListener('visibilitychange', onHide); };
  redraw();
  audio.say('draw:free');
  try {
    await draftSaved;
    const d = await mediaGet('draft:free');
    if (d?.blob && !ops.length) { const img = await createImageBitmap(d.blob); bctx.drawImage(img, 0, 0, W, H); redraw(); }
  } catch {}
}

// ---------- spalvinimas ----------
const r = (d, extra = '') => `<path class="r" d="${d}" ${extra}/>`;
const c = (x, y, rad) => `<circle class="r" cx="${x}" cy="${y}" r="${rad}"/>`;
const page = (vb, body) => `<svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg"><g fill="#fff" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;
const DRAWN = {
  masina: page('0 0 200 125', r('M0 0H200V96H0Z') + r('M0 96H200V125H0Z') + r('M150 12 a14 14 0 1 0 .1 0Z') + r('M20 92 V66 Q20 56 32 54 L52 52 L70 26 Q74 22 82 22 H124 Q132 22 138 28 L156 52 L176 58 Q184 62 184 72 V92Z') + r('M64 52 L78 31 H98 V52Z') + r('M104 31 H124 L142 52 H104Z') + r('M20 74 H34 V84 H20Z') + r('M170 66 H184 V77 H172Z') + r('M100 60 H112 V65 H100Z') + c(56, 92, 17) + c(56, 92, 8) + c(148, 92, 17) + c(148, 92, 8)),
  gaisrine: page('0 0 200 125', r('M0 0H200V100H0Z') + r('M0 100H200V125H0Z') + r('M12 96 V46 H128 V96Z') + r('M128 96 V34 H166 L186 62 V96Z') + r('M138 42 H162 L176 62 H138Z') + r('M18 40 L118 18 L121 27 L22 50Z') + '<path d="M36 36 l3 9 M56 32 l3 9 M76 27 l3 9 M96 23 l3 9" fill="none"/>' + r('M142 34 V25 H156 V34Z') + r('M24 56 H50 V78 H24Z') + r('M58 56 H84 V78 H58Z') + r('M92 56 H118 V78 H92Z') + r('M12 84 H186 V91 H12Z') + c(46, 98, 16) + c(46, 98, 7) + c(152, 98, 16) + c(152, 98, 7)),
  raketa: page('0 0 200 125', r('M0 0H200V125H0Z') + c(166, 28, 16) + c(160, 24, 4) + c(171, 34, 3) + r('M100 6 Q124 28 124 62 V92 H76 V62 Q76 28 100 6Z') + r('M100 6 Q114 18 119 34 H81 Q86 18 100 6Z') + c(100, 54, 12) + c(100, 54, 7) + r('M76 66 Q56 76 54 104 L76 92Z') + r('M124 66 Q144 76 146 104 L124 92Z') + r('M84 92 H116 L110 101 H90Z') + r('M90 101 Q86 114 100 123 Q114 114 110 101Z') + [[24, 24], [44, 60], [22, 96], [174, 78], [150, 60]].map(([x, y]) => r(`M${x} ${y - 9} l2.6 6 6.4.6-4.8 4.2 1.4 6.4-5.6-3.4-5.6 3.4 1.4-6.4-4.8-4.2 6.4-.6Z`)).join('')),
  namas: page('0 0 200 125', r('M0 0H200V90H0Z') + r('M0 88 Q100 74 200 88 V125 H0Z') + c(172, 24, 14) + r('M60 104 V58 H132 V104Z') + r('M50 60 L96 22 L142 60Z') + r('M114 37 V22 H124 V45Z') + r('M88 104 V78 H106 V104Z') + r('M66 66 H82 V80 H66Z') + r('M112 66 H128 V80 H112Z') + c(96, 47, 6) + r('M24 104 V82 H32 V104Z') + c(28, 66, 18) + r('M150 104 V90 M150 90', 'fill="none"') + c(158, 92, 5) + r('M156 97 H160 V110 H156Z') + c(178, 96, 5) + r('M176 101 H180 V114 H176Z')),
  zuvis: page('0 0 200 125', r('M0 0H200V125H0Z') + r('M0 108 Q50 98 100 108 T200 106 V125 H0Z') + r('M34 62 Q58 22 104 26 Q134 30 150 56 L184 34 Q176 62 184 92 L150 70 Q134 96 104 98 Q58 102 34 62Z') + r('M84 27 Q98 8 124 14 L122 32 Q104 25 84 27Z') + r('M34 62 Q50 34 74 29 Q88 62 74 95 Q50 90 34 62Z') + r('M96 26 Q110 62 96 98 L112 97 Q126 62 112 27Z') + r('M100 62 Q116 52 124 66 Q114 78 100 72Z') + c(56, 56, 7) + `<circle cx="55" cy="57" r="3" fill="${INK}"/>` + c(22, 34, 5) + c(14, 20, 3.6) + r('M168 108 Q160 92 168 80 Q178 92 174 108Z') + r('M18 108 Q8 94 16 84 Q26 94 24 108Z')),
  drugelis: page('0 0 200 125', r('M0 0H200V125H0Z') + r('M96 56 Q70 4 34 16 Q10 34 34 62 Q60 76 96 64Z') + r('M104 56 Q130 4 166 16 Q190 34 166 62 Q140 76 104 64Z') + r('M96 66 Q58 70 46 92 Q48 116 74 112 Q94 102 97 78Z') + r('M104 66 Q142 70 154 92 Q152 116 126 112 Q106 102 103 78Z') + c(48, 36, 11) + c(152, 36, 11) + c(72, 48, 7) + c(128, 48, 7) + c(68, 94, 9) + c(132, 94, 9) + r('M100 40 Q108 44 107 64 Q106 96 100 108 Q94 96 93 64 Q92 44 100 40Z') + c(100, 34, 9) + '<path d="M96 27 Q88 12 80 12 M104 27 Q112 12 120 12" fill="none"/>'),
  pilis: page('0 0 200 125', r('M0 0H200V100H0Z') + r('M0 98 Q100 86 200 98 V125 H0Z') + r('M46 106 V52 H154 V106Z') + r('M30 106 V38 H60 V106Z') + r('M140 106 V38 H170 V106Z') + r('M26 40 L45 12 L64 40Z') + r('M136 40 L155 12 L174 40Z') + r('M84 52 V30 H116 V52Z') + r('M80 32 L100 6 L120 32Z') + r('M88 106 V84 Q100 68 112 84 V106Z') + r('M39 54 H51 V68 H39Z') + r('M149 54 H161 V68 H149Z') + c(100, 42, 6) + r('M66 62 H80 V76 H66Z') + r('M120 62 H134 V76 H120Z') + r('M100 6 V-4 L114 0 L100 4', 'transform="translate(0 6)"')),
  traukinys: page('0 0 200 125', r('M0 0H200V100H0Z') + r('M0 100H200V125H0Z') + r('M14 92 V34 H62 V92Z') + r('M8 36 V26 H68 V36Z') + r('M24 44 H52 V64 H24Z') + r('M62 92 V52 H126 V92Z') + r('M104 52 V32 H100 V24 H122 V32 H118 V52Z') + r('M126 92 V60 L146 92Z') + c(94, 72, 9) + c(30, 96, 14) + c(30, 96, 6) + c(70, 98, 11) + c(100, 98, 11) + c(128, 98, 11) + c(136, 14, 9) + c(156, 10, 11) + c(180, 14, 10)),
};
// Vedlių ir šeimos piešiniai paverčiami kontūrais: spalvos nuimamos, lieka sritys spalvinimui
function outline(svg) {
  const root = new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement;
  const own = (n, a) => n.getAttribute(a) ?? n.parentNode.getAttribute?.(a);
  const dark = f => /^#(2B2B33|24395C|2F7A40|333344)$/i.test(f || '');
  root.querySelectorAll('.mouth-open').forEach(n => n.remove());
  for (const n of [...root.querySelectorAll('path,circle,ellipse,rect')]) {
    if (n.closest('clipPath') || !n.isConnected && !root.contains(n)) continue;
    const op = own(n, 'opacity'), fill = own(n, 'fill'), sw = parseFloat(own(n, 'stroke-width') || 0);
    if (op && op < 0.85) { n.remove(); continue; }
    if (!fill || fill === 'none') {
      if (sw >= 7) {                                                          // stora linija (ranka, uodega) – irgi spalvinama
        const under = n.cloneNode(); under.setAttribute('stroke', INK); under.setAttribute('stroke-width', sw + 4); n.before(under);
        n.setAttribute('stroke', '#fff'); n.setAttribute('class', 'r rs');
      } else n.setAttribute('stroke', INK);
      continue;
    }
    if (dark(fill)) continue;
    if (parseFloat(n.getAttribute('r')) < 3) { if (!/^#fff/i.test(fill)) n.setAttribute('fill', INK); continue; }   // akių blizgesys ir taškeliai – ne sritys
    n.setAttribute('fill', '#fff'); n.setAttribute('stroke', INK); n.setAttribute('stroke-width', 2.2); n.setAttribute('stroke-linejoin', 'round');
    n.setAttribute('class', 'r');
  }
  if (root.querySelector('clipPath')) root.insertAdjacentHTML('beforeend', `<circle cx="100" cy="100" r="98.8" fill="none" stroke="${INK}" stroke-width="2.4" pointer-events="none"/>`);
  return new XMLSerializer().serializeToString(root);
}
const PAGES = [
  ...Object.keys(DRAWN).map(id => ({ id, svg: () => DRAWN[id] })),
  ...MASCOTS.map(m => ({ id: 'm-' + m.id, svg: () => outline(mascotSVG(m.id)) })),
  ...FAMILY_IDS.map(f => ({ id: 'f-' + f, svg: () => outline(avatarSVG(f)) })),
];
export const PAGE_IDS = PAGES.map(p => p.id);
const applyFill = (n, col) => n.setAttribute(n.classList.contains('rs') ? 'stroke' : 'fill', col);
function pageNode(p, fills) {
  const d = el('div', 'color-page', p.svg());
  if (fills) d.querySelectorAll('.r').forEach((n, i) => { if (fills[i]) applyFill(n, fills[i]); });
  return d;
}

export async function showPages(app) {
  if (!app.enter('world theme-draw', 'pages', () => showDraw(app))) return;
  const top = el('div', 'world-top');
  top.append(button('round home', '<span>⬅</span>', app.back), el('h2', 'world-title', '🖍️ Spalvinimas'));
  const grid = el('div', 'page-grid');
  app.screen.append(top, grid);
  audio.say('draw:pick');
  for (const p of PAGES) {
    const saved = await mediaGet('color:' + p.id).catch(() => null);
    if (!app.screen.contains(grid)) return;
    const b = button('page-tile', pageNode(p, saved));
    // sąrašas slenkamas, todėl atidaroma tik pilnai paspaudus
    b.addEventListener('click', () => { audio.sfx.tap(); showColoring(app, p, saved); });
    grid.appendChild(b);
  }
}

function showColoring(app, p, saved) {
  if (!app.enter('draw color theme-draw', 'color', () => showPages(app))) return;
  let color = COLORS[1], changed = false;
  const undoList = [], node = pageNode(p, saved), regions = [...node.querySelectorAll('.r')], fills = saved ? [...saved] : [];
  regions.forEach((n, i) => {
    n.dataset.i = i;
    n.addEventListener('pointerdown', e => {
      e.stopPropagation();
      const old = fills[i] || '#fff';
      if (old === color) return;
      undoList.push([i, old]); fills[i] = color; applyFill(n, color); changed = true;
      audio.sfx.pop();
    });
  });
  const toolBtn = (cls, label, fn) => button('tool ' + cls, `<span>${label}</span>`, fn);
  const left = el('div', 'draw-side'), right = el('div', 'draw-side'), mid = el('div', 'draw-mid');
  left.append(button('round home', '<span>⬅</span>', app.back));
  right.append(
    toolBtn('undo', '↩️', () => { const u = undoList.pop(); if (!u) return; fills[u[0]] = u[1]; applyFill(regions[u[0]], u[1]); changed = true; audio.sfx.flip(); }),
    toolBtn('clean', '📄', () => { regions.forEach((n, i) => { if (fills[i] && fills[i] !== '#fff') { undoList.push([i, fills[i]]); fills[i] = '#fff'; applyFill(n, '#fff'); } }); changed = true; audio.sfx.flip(); }),
    toolBtn('save', '💾', async () => saveDrawing(await svgBlob(node.querySelector('svg')), node)));
  mid.appendChild(node);
  app.screen.append(left, mid, right, palette(x => { color = x; }, ['#FFFFFF']));
  audio.setCaptionElement(null);
  const keep = () => { if (changed) { changed = false; mediaPut('color:' + p.id, Array.from({ length: regions.length }, (_, i) => fills[i] || '')).catch(() => {}); } };
  const onHide = () => { if (document.visibilityState === 'hidden') keep(); };
  document.addEventListener('visibilitychange', onHide);
  app.screen._cleanup = () => { keep(); document.removeEventListener('visibilitychange', onHide); };
  audio.say('draw:color');
}

async function svgBlob(svg) {
  const [, , w, h] = svg.getAttribute('viewBox').split(' ').map(Number), k = 1000 / h, copy = svg.cloneNode(true);
  copy.setAttribute('width', w * k); copy.setAttribute('height', h * k);
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(copy));
  await img.decode();
  const cv = document.createElement('canvas'); cv.width = w * k; cv.height = h * k;
  const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(img, 0, 0, cv.width, cv.height);
  return canvasBlob(cv);
}

// ---------- galerija ----------
export async function showGallery(app) {
  if (!app.enter('world theme-draw', 'gallery', () => showDraw(app))) return;
  const top = el('div', 'world-top'), grid = el('div', 'page-grid gallery'), urls = [];
  top.append(button('round home', '<span>⬅</span>', app.back), el('h2', 'world-title', '🖼️ Mano darbeliai'));
  app.screen.append(top, grid);
  app.screen._cleanup = () => urls.forEach(u => URL.revokeObjectURL(u));
  const keys = (await mediaKeys().catch(() => [])).filter(k => String(k).startsWith('draw:')).sort().reverse();
  if (!app.screen.contains(grid)) return;
  if (!keys.length) { grid.replaceWith(el('div', 'gallery-empty', '🖌️')); audio.say('draw:empty'); return; }
  audio.say('draw:gallery');
  for (const k of keys) {
    const d = await mediaGet(k);
    if (!app.screen.contains(grid)) return;
    if (!d?.blob) continue;
    const url = URL.createObjectURL(d.blob), img = el('img'); urls.push(url);
    img.src = url; img.alt = ''; img.draggable = false;
    const b = button('page-tile', img);
    b.addEventListener('click', () => view(app, k, url));
    grid.appendChild(b);
  }
}
function view(app, key, url) {
  audio.sfx.tap();
  const { card, close } = overlay('viewer'), img = el('img'), row = el('div', 'reward-buttons');
  img.src = url; img.alt = '';
  const ok = button('big next', '✔', close);
  // trinama tik paspaudus du kartus, kad darbelis nedingtų netyčia
  const del = button('big del', '🗑', () => {
    if (!del.classList.contains('sure')) { del.classList.add('sure'); del.innerHTML = '🗑<b>?</b>'; audio.sfx.bad(); audio.say('draw:delete'); return; }
    mediaDel(key).then(() => { close(); showGallery(app); });
  });
  row.append(del, ok); card.append(img, row);
}
