// Piešimo studija: laisvas piešimas, spalvinimas ir galerija. Darbeliai saugomi tik planšetėje (IndexedDB).
import * as audio from './audio.js';
import { mediaGet, mediaPut, mediaDel, mediaKeys, emit } from './store.js';
import { GAME_INFO, FAMILY_IDS } from './data.js';
import { el, button, tap, animate, overlay } from './ui.js';
import { avatar, avatarSVG, photoOf, pic } from './art.js';
import { MASCOTS, mascotSVG } from './mascots.js';
import { INK, DRAWN, ANIMALS, VEHICLES, TALES, PATTERNS } from './pages-art.js';
import { colored, PLACES, DINOS, SPACE, OCEAN, FOOD, PARTY, FARM } from './pages-more.js';
import { COLORS, palette, isFx, fillOf, addFx, loadFx, inkOf } from './paints.js';

const W = 1600, H = 1000, MAX_SAVED = 500, THUMB = 360;

const STAMPS = ['⭐', '❤️', '☀️', '🌈', '☁️', '🌸', '🌳', '🏠', '🚗', '🚂', '🚀', '✈️', '⛵', '🦖', '🐶', '🐱', '🦋', '🐟', '⚽', '👑'];

// ---------- studijos langas ----------
export function showDraw(app) {
  if (!app.enter('world theme-draw', 'world', app.hub)) return;
  const top = el('div', 'world-top');
  top.append(button('round home', '<span>⬅</span>', app.back), el('h2', 'world-title', '🎨 Piešimo studija'));
  const grid = el('div', 'game-grid n4 draw-menu');
  [['Laisvas piešimas', '🖌️', () => showCanvas(app)], ['Spalvinimas', '🖍️', () => showThemes(app)],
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

// ---------- išsaugojimas ----------
// Darbelis saugomas WebP (kelis kartus mažesnis už PNG) kartu su maža nuotrauka galerijai
const webp = (cv, q) => new Promise(r => cv.toBlob(r, 'image/webp', q));
function thumbOf(src, w, h) {
  const cv = document.createElement('canvas'), k = Math.min(1, THUMB / w); cv.width = Math.round(w * k); cv.height = Math.round(h * k);
  const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.imageSmoothingQuality = 'high'; x.drawImage(src, 0, 0, cv.width, cv.height);
  return webp(cv, 0.8);
}
export const drawKeys = async () => (await mediaKeys()).filter(k => String(k).startsWith('draw:'));
async function saveDrawing(cv, node) {
  const full = () => { audio.sfx.bad(); audio.say('draw:full'); };
  if ((await drawKeys()).length >= MAX_SAVED) return full();
  const blob = await webp(cv, 0.9), thumb = await thumbOf(cv, cv.width, cv.height);
  if (!blob) return;
  try { await mediaPut('draw:' + Date.now(), { blob, thumb }); } catch { return full(); }      // planšetėje nebėra vietos
  audio.sfx.tada(); animate(node, 'pop', 500);
  audio.say('draw:saved');
  emit('draw');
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
    c.strokeStyle = o.c === 'rainbow' ? `hsl(${(o.h + i * 5) % 360} 95% 55%)` : inkOf(c, o.c);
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
    if (o.p.length === 1) { c.fillStyle = o.c === 'rainbow' ? `hsl(${o.h} 95% 55%)` : inkOf(c, o.c); c.beginPath(); c.arc(o.p[0][0], o.p[0][1], o.w / 2, 0, 7); c.fill(); return; }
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
  const pal = palette(c => { color = c; setTool('pen'); });
  loadFx();
  const pen = toolBtn('pen', '🖌️', () => setTool('pen')), rubber = toolBtn('rubber', '🧽', () => setTool('rubber'));
  const stampBtn = toolBtn('stamp-btn', '⭐', () => { setTool('stamp'); stamps.classList.toggle('open'); });
  const sizes = el('div', 'sizes');
  [10, 26, 60].forEach((s, i) => {
    const b = button('tool size' + (s === size ? ' on' : ''), `<i style="width:${[1.4, 3, 5.4][i]}vmin;height:${[1.4, 3, 5.4][i]}vmin"></i>`, () => { size = s; sizes.querySelectorAll('.on').forEach(x => x.classList.remove('on')); b.classList.add('on'); });
    sizes.appendChild(b);
  });
  const undo = toolBtn('undo', '↩️', () => { if (ops.length) { ops.pop(); redraw(); changed = true; audio.sfx.flip(); } });
  const clean = toolBtn('clean', '📄', () => { add({ k: 'clear' }); redraw(); audio.sfx.flip(); });
  const save = toolBtn('save', '💾', () => saveDrawing(cv, cv));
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
const drawn = (set, ids = Object.keys(set)) => ids.map(id => ({ id, svg: () => set[id] }));
const DRESSED = { giliukas: 'crown', robotas: 'party', dinozauras: 'wizard', masinyte: 'cowboy', suniukas: 'helmet', kaciukas: 'bow',
  zuikis: 'tophat', lape: 'bow', meskiukas: 'cap', panda: 'party', pingvinas: 'winter', peleda: 'wizard', varle: 'crown', vienaragis: 'crown', drakonas: 'helmet', ateivis: 'cowboy', traktorius: 'cap', herojus: 'crown' };
// viršelis senesniems piešiniams, kurie savo spalvų neturi: sritys nuspalvinamos iš eilės
const cover = (svg, cols) => { let i = 0; return svg.replace(/class="r"/g, () => `fill="${cols[i++ % cols.length]}"`); };
const more = (prefix, set) => Object.keys(set).map(k => ({ id: prefix + k, svg: () => set[k] }));
// Spalvinimo temos: [id, pavadinimas, viršelis, puslapiai]
const SECTIONS = [
  ['animals', 'Gyvūnai', () => mascotSVG('kaciukas'), [...drawn(ANIMALS), ...drawn(DRAWN, ['zuvis', 'drugelis'])]],
  ['farm', 'Ūkis', () => colored(FARM.kiaulyte), more('fm-', FARM)],
  ['ocean', 'Jūros gelmės', () => colored(OCEAN.delfinas), more('oc-', OCEAN)],
  ['dinos', 'Dinozaurai', () => colored(DINOS.tireksas), more('dn-', DINOS)],
  ['cars', 'Transportas', () => cover(DRAWN.traukinys, ['#F2343B', '#FFD21F', '#2F9BFF', '#8BD94C', '#FF8A1F', '#7FD3FF']), [...drawn(DRAWN, ['masina', 'gaisrine', 'raketa', 'traukinys']), ...drawn(VEHICLES)]],
  ['space', 'Kosmosas', () => colored(SPACE.planetos), more('sp-', SPACE)],
  ['lietuva', 'Lietuva', () => colored(PLACES.trakai), more('lt-', PLACES)],
  ['tales', 'Pasakos', () => cover(DRAWN.pilis, ['#C9A7F5', '#FF7EB9', '#FFD21F', '#7FD3FF', '#C9A7F5', '#FFB74D']), [...drawn(TALES), ...drawn(DRAWN, ['pilis', 'namas'])]],
  ['food', 'Skanėstai', () => colored(FOOD.arbuzas), more('fd-', FOOD)],
  ['party', 'Šventės', () => colored(PARTY.balionai), more('pt-', PARTY)],
  ['patterns', 'Raštai', () => cover(Object.values(PATTERNS)[0], ['#F2343B', '#FFD21F', '#2F9BFF', '#8BD94C', '#FF7EB9', '#8E44D9', '#FF8A1F']), drawn(PATTERNS)],
  ['friends', 'Draugai', () => avatarSVG('domantas'), [
    ...MASCOTS.map(m => ({ id: 'm-' + m.id, svg: () => outline(mascotSVG(m.id)) })),
    ...FAMILY_IDS.map(f => ({ id: 'f-' + f, svg: () => outline(avatarSVG(f)) })),
    ...MASCOTS.map(m => ({ id: 'mk-' + m.id, svg: () => outline(mascotSVG(m.id, DRESSED[m.id])) }))]],
];
export const PAGE_IDS = SECTIONS.flatMap(s => s[3].map(p => p.id));
export const PAGE_THEMES = SECTIONS.map(([id, name, , pages]) => ({ id, name, n: pages.length }));
const applyFill = (n, col) => n.setAttribute(n.classList.contains('rs') ? 'stroke' : 'fill', fillOf(col));
function pageNode(p, fills) {
  const d = el('div', 'color-page', p.svg());
  if (fills) {
    if (fills.some(isFx)) addFx(d.querySelector('svg'));
    d.querySelectorAll('.r').forEach((n, i) => { if (fills[i]) applyFill(n, fills[i]); });
  }
  return d;
}

// Temų langas: viršeliai ir kiek paveikslėlių jau nuspalvinta
export async function showThemes(app) {
  if (!app.enter('world theme-draw', 'themes', () => showDraw(app))) return;
  const top = el('div', 'world-top'), grid = el('div', 'theme-grid');
  top.append(button('round home', '<span>⬅</span>', app.back), el('h2', 'world-title', '🖍️ Spalvinimas'));
  const notes = SECTIONS.map(([id, name, art, pages], i) => {
    const b = button('theme-tile', '', () => { audio.sfx.flip(); showPages(app, id); }), n = el('small', '', String(pages.length));
    b.dataset.s = id; b.style.animationDelay = i * 0.04 + 's';
    const label = el('b', '', name); label.append(n);
    b.append(el('span', 'theme-pic', art()), label);
    grid.appendChild(b);
    return { n, pages };
  });
  app.screen.append(top, grid);
  audio.say('draw:pick');
  const done = new Set((await mediaKeys().catch(() => [])).filter(k => String(k).startsWith('color:')).map(k => k.slice(6)));
  for (const { n, pages } of notes) { const k = pages.filter(p => done.has(p.id)).length; if (k) { n.textContent = `🖍️ ${k} / ${pages.length}`; n.classList.toggle('all', k === pages.length); } }
}

export async function showPages(app, id) {
  if (!app.enter('world theme-draw', 'pages', () => showThemes(app))) return;
  const top = el('div', 'world-top'), [, name, , pages] = SECTIONS.find(s => s[0] === id);
  top.append(button('round home', '<span>⬅</span>', app.back), el('h2', 'world-title', name));
  const grid = el('div', 'page-grid');
  grid.dataset.s = id;
  app.screen.append(top, grid);
  audio.say('draw:c:' + id);
  for (const p of pages) {
    const saved = await mediaGet('color:' + p.id).catch(() => null);
    if (!app.screen.contains(grid)) return;
    const b = button('page-tile', pageNode(p, saved));
    // sąrašas slenkamas, todėl atidaroma tik pilnai paspaudus
    b.addEventListener('click', () => { audio.sfx.tap(); showColoring(app, p, saved, id); });
    grid.appendChild(b);
  }
}

function showColoring(app, p, saved, theme) {
  if (!app.enter('draw color theme-draw', 'color', () => showPages(app, theme))) return;
  let color = COLORS[1], changed = false;
  const undoList = [], node = pageNode(p, saved), regions = [...node.querySelectorAll('.r')], fills = saved ? [...saved] : [];
  addFx(node.querySelector('svg'));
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
    toolBtn('save', '💾', async () => saveDrawing(await svgCanvas(node.querySelector('svg')), node)));
  mid.appendChild(node);
  app.screen.append(left, mid, right, palette(x => { color = x; }));
  audio.setCaptionElement(null);
  const keep = () => { if (changed) { changed = false; mediaPut('color:' + p.id, Array.from({ length: regions.length }, (_, i) => fills[i] || '')).catch(() => {}); } };
  const onHide = () => { if (document.visibilityState === 'hidden') keep(); };
  document.addEventListener('visibilitychange', onHide);
  app.screen._cleanup = () => { keep(); document.removeEventListener('visibilitychange', onHide); };
  audio.say('draw:color');
}

async function svgCanvas(svg) {
  const [, , w, h] = svg.getAttribute('viewBox').split(' ').map(Number), k = 1000 / h, copy = svg.cloneNode(true);
  copy.setAttribute('width', w * k); copy.setAttribute('height', h * k);
  const img = new Image();
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(copy));
  await img.decode();
  const cv = document.createElement('canvas'); cv.width = w * k; cv.height = h * k;
  const x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.drawImage(img, 0, 0, cv.width, cv.height);
  return cv;
}

// ---------- galerija ----------
export async function showGallery(app) {
  if (!app.enter('world theme-draw', 'gallery', () => showDraw(app))) return;
  const top = el('div', 'world-top'), grid = el('div', 'page-grid gallery'), urls = [];
  top.append(button('round home', '<span>⬅</span>', app.back), el('h2', 'world-title', '🖼️ Mano darbeliai'));
  app.screen.append(top, grid);
  app.screen._cleanup = () => urls.forEach(u => URL.revokeObjectURL(u));
  const keys = (await drawKeys().catch(() => [])).sort().reverse();
  if (!app.screen.contains(grid)) return;
  if (!keys.length) { grid.replaceWith(el('div', 'gallery-empty', '🖌️')); audio.say('draw:empty'); return; }
  top.append(el('div', 'pill draw-count', `🖼️ <b>${keys.length}</b>`));
  audio.say('draw:gallery');
  // darbelių gali būti šimtai, todėl paveikslėlis įkeliamas tik tada, kai langelis pasirodo ekrane
  const seen = new IntersectionObserver(list => list.forEach(e => { if (e.isIntersecting) { seen.unobserve(e.target); load(e.target); } }), { root: grid, rootMargin: '60%' });
  async function load(b) {
    const d = await mediaGet(b._key).catch(() => null);
    if (!d?.blob) { b.remove(); return; }
    if (!d.thumb) {                                            // iki 1.8.0 išsaugoti darbeliai mažos nuotraukos neturėjo
      try { const bmp = await createImageBitmap(d.blob); d.thumb = await thumbOf(bmp, bmp.width, bmp.height); bmp.close(); await mediaPut(b._key, d); } catch {}
    }
    if (!b.isConnected) return;
    const url = URL.createObjectURL(d.thumb || d.blob), img = el('img'); urls.push(url);
    img.src = url; img.alt = ''; img.draggable = false;
    b.appendChild(img);
  }
  app.screen._cleanup = () => { seen.disconnect(); urls.forEach(u => URL.revokeObjectURL(u)); };
  for (const k of keys) {
    const b = button('page-tile');
    b._key = k;
    b.addEventListener('click', () => view(app, k));
    grid.appendChild(b); seen.observe(b);
  }
}
async function view(app, key) {
  audio.sfx.tap();
  const d = await mediaGet(key).catch(() => null);
  if (!d?.blob) return;
  const { card, close } = overlay('viewer'), img = el('img'), row = el('div', 'reward-buttons'), url = URL.createObjectURL(d.blob);
  img.onload = () => URL.revokeObjectURL(url);
  img.src = url; img.alt = '';
  const ok = button('big next', '✔', close);
  // trinama tik paspaudus du kartus, kad darbelis nedingtų netyčia
  const del = button('big del', '🗑', () => {
    if (!del.classList.contains('sure')) { del.classList.add('sure'); del.innerHTML = '🗑<b>?</b>'; audio.sfx.bad(); audio.say('draw:delete'); return; }
    mediaDel(key).then(() => { close(); showGallery(app); });
  });
  row.append(del, ok); card.append(img, row);
}
