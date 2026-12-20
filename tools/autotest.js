// Automatinis žaidėjas: sužaidžia pilnus visų žaidimų raundus visuose lygiuose.
// Naudojimas: atidaryti http://localhost:8765/, naršyklės konsolėje įvykdyti šio failo turinį,
// tada  await __autotest()  arba  await __autotest(['shape'], [1]).  Rezultatai – window.__results.
// Keičia pažangą (žvaigždutes, lygius) toje naršyklėje, todėl planšetėje nenaudoti.
(() => {
  const SPEED = 12;                       // pagreitina žaidimo laikmačius
  const realTimeout = window.setTimeout.bind(window);
  const sl = ms => new Promise(r => realTimeout(r, ms));
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const ev = (n, type, x = 0, y = 0) => n.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, button: 0, pointerId: 1, clientX: x, clientY: y }));
  const press = n => ev(n, 'pointerdown');
  const tried = new WeakSet();

  async function traceLetter(canvas, ch, mod) {
    const VB = { x: -8, y: -34, w: 116, h: 162 };
    for (const st of mod.TRACE[ch]) {
      const pts = mod.sampleStroke(st).pts, r = canvas.getBoundingClientRect();
      const sc = Math.min(r.width / VB.w, r.height / VB.h);
      const X = x => r.left + (r.width - VB.w * sc) / 2 + (x - VB.x) * sc, Y = y => r.top + (r.height - VB.h * sc) / 2 + (y - VB.y) * sc;
      ev(canvas, 'pointerdown', X(pts[0][0]), Y(pts[0][1]));
      for (const p of pts) ev(canvas, 'pointermove', X(p[0]), Y(p[1]));
      const l = pts[pts.length - 1]; ev(canvas, 'pointerup', X(l[0]), Y(l[1]));
      await sl(5);
    }
  }
  const sig = e => [e.tagName, ...['width', 'height', 'd', e.tagName === 'ellipse' ? 'rx' : '', 'ry'].map(a => (a && e.getAttribute(a)) || '')].join('|');
  async function puzzleStep(svg) {
    svg.__used = svg.__used || new Set();
    const g = $$('.piece:not(.placed)', svg)[0]; if (!g) return;
    const s = sig(g.firstChild), slot = $$('.pz-slot', svg).find(x => !svg.__used.has(x) && sig(x) === s);
    const a = g.getBoundingClientRect(), b = slot.getBoundingClientRect();
    ev(g, 'pointerdown', a.left + a.width / 2, a.top + a.height / 2);
    ev(svg, 'pointermove', b.left + b.width / 2, b.top + b.height / 2);
    ev(svg, 'pointerup', b.left + b.width / 2, b.top + b.height / 2);
    if (g.classList.contains('placed')) svg.__used.add(slot); else throw new Error('detalė nepasidėjo');
  }

  window.__autotest = async (ids = Object.keys(__dm.GAMES), levels = [1, 2, 3]) => {
    const mod = await import('/js/games/trace-data.js');
    const results = (window.__results = []); window.__finished = false;
    const errs = [];
    const onErr = e => errs.push('JS: ' + (e.message || e.reason?.message || e.reason));
    addEventListener('error', onErr); addEventListener('unhandledrejection', onErr);
    const warn = console.warn; console.warn = (...a) => { errs.push('warn: ' + a.join(' ')); };
    window.setTimeout = (f, ms, ...a) => realTimeout(f, (ms || 0) / SPEED, ...a);
    try {
      for (const id of ids) for (const lvl of levels) {
        errs.length = 0;
        __dm.store.setLevel(id, lvl);
        const before = __dm.store.getState().rounds[id] || 0;
        __dm.open(id); await sl(30);
        const r = { id, lvl, total: $$('.dots i').length, ok: false, notes: [] };
        const t0 = performance.now();
        while (performance.now() - t0 < 45000) {
          if ($('.overlay.reward')) { r.ok = true; break; }
          if (/undefined|NaN|null/.test($('.stage')?.textContent || '')) r.notes.push('undefined ekrane');
          const box = $('.choices:not(.solved)'), canvas = $('.trace-canvas'), puz = $('.puzzle');
          try {
            if (box) {
              const all = $$('.choice', box), good = all.filter(c => c.dataset.ok === '1');
              if (good.length !== 1) r.notes.push('teisingų: ' + good.length);
              if (all.some(c => !c.textContent.trim() && !c.querySelector('svg,img'))) r.notes.push('tuščias pasirinkimas');
              $$('.count-item').forEach(press);
              if (!tried.has(box) && $$('.dots i.on').length === 0) { const bad = all.find(c => c.dataset.ok === '0'); press(bad); if (!bad.classList.contains('off')) r.notes.push('bloga neišjungta'); }
              tried.add(box);
              if (good[0]) press(good[0]);
            } else if ($('.balloon:not(.gone)')) {
              const bs = $$('.balloon:not(.gone)').sort((a, b) => +a.textContent.trim() - +b.textContent.trim());
              press(bs[0]); if (!bs[0].classList.contains('gone')) press(bs[bs.length - 1]);
            } else if ($('.abc-tile:not(.seen)') && $$('.abc-tile.seen').length < 8) press($$('.abc-tile:not(.seen)')[Math.floor(Math.random() * 20)]);
            else if (canvas && !tried.has(canvas) && $('.chip.cur')) { tried.add(canvas); await traceLetter(canvas, $('.chip.cur').textContent, mod); }
            else if (puz) await puzzleStep(puz);
            else if ($('.tile:not(.used)')) { for (const t of $$('.tile:not(.used)')) { const n = $$('.slot.filled').length; press(t); if ($$('.slot.filled').length > n) break; } }
            else if ($('.mcard:not(.open)')) { const c = $('.mcard:not(.open)'), m = $$('.mcard:not(.open)').find(x => x !== c && x.dataset.face === c.dataset.face); press(c); await sl(10); if (m) press(m); }
          } catch (e) { r.notes.push('testas: ' + e.message); }
          await sl(40);
        }
        r.dots = $$('.dots i.on').length; r.ms = Math.round(performance.now() - t0);
        if (r.dots !== r.total) r.notes.push(`taškeliai ${r.dots}/${r.total}`);
        if ((__dm.store.getState().rounds[id] || 0) !== before + (r.ok ? 1 : 0)) r.notes.push('raundas neįskaitytas');
        r.notes = [...new Set([...r.notes, ...errs])];
        results.push(r);
        const next = $('.overlay.reward .next');
        if (next) { press(next); await sl(120); if ($('.game-screen')) r.notes.push('negrįžo į meniu'); }
        else { __dm.hub(); await sl(60); }
      }
    } finally {
      window.setTimeout = realTimeout; console.warn = warn;
      removeEventListener('error', onErr); removeEventListener('unhandledrejection', onErr);
      window.__finished = true;
    }
    return results;
  };
})();

// Vedžiojimo patikra: visi simboliai visuose lygiuose, vienu prisilietimu kiekvienam brūkšniui.
// wobble – „drebančios rankos“ nuokrypis (dalis nuo leistino), cut – kampų nukirtimas (kiek taškų vidurkinama).
// Grąžina simbolius, kurių nepavyko užbaigti nė karto nepakeliant ir iš naujo nepadedant piršto.
window.__tracetest = async ({ wobble = 0, cut = 0 } = {}) => {
  const T = await import('/js/games/tracing.js'), M = await import('/js/games/trace-data.js');
  const sl = ms => new Promise(r => setTimeout(r, ms));
  const screen = document.getElementById('screen');
  screen.className = 'screen game-screen theme-writing';
  screen.innerHTML = '<div class="stage" style="height:80vh"></div>';
  const st = screen.firstChild, VB = { x: -8, y: -34, w: 116, h: 162 }, failed = [];
  const fire = (n, t, x, y) => n.dispatchEvent(new PointerEvent(t, { bubbles: true, button: 0, pointerId: 1, clientX: x, clientY: y }));
  for (const level of [1, 2, 3]) for (const ch of Object.keys(M.TRACE)) {
    let done = false;
    const R = [17, 14, 11][level - 1];
    const api = { alive: true, level, stage: st, clear() { st.innerHTML = ''; }, setPrompt() {}, say: async () => {}, mistake() {}, step() {}, correct: async () => { done = true; } };
    T.traceItems(api, [ch], 'x'); await sl(8);
    const c = st.querySelector('canvas'), r = c.getBoundingClientRect(), sc = Math.min(r.width / VB.w, r.height / VB.h);
    const X = x => r.left + (r.width - VB.w * sc) / 2 + (x - VB.x) * sc, Y = y => r.top + (r.height - VB.h * sc) / 2 + (y - VB.y) * sc;
    for (const s of M.TRACE[ch]) {
      const src = M.sampleStroke(s).pts, ph = Math.random() * 6;
      const p = src.map((_, i) => {
        const a = src.slice(Math.max(0, i - cut), i + cut + 1), n = a.length;
        const m = [a.reduce((v, q) => v + q[0], 0) / n, a.reduce((v, q) => v + q[1], 0) / n];
        return [m[0] + Math.sin(i / 5 + ph) * R * wobble, m[1] + Math.cos(i / 6 + ph) * R * wobble];
      });
      fire(c, 'pointerdown', X(p[0][0]), Y(p[0][1]));
      for (const q of p) fire(c, 'pointermove', X(q[0]), Y(q[1]));
      fire(c, 'pointerup', 0, 0);
    }
    await sl(8);
    if (!done) failed.push(level + ':' + ch);
    api.alive = false;
  }
  return failed;
};
