// Automatinis žaidėjas: sužaidžia pilnus visų žaidimų raundus visuose lygiuose.
// Naudojimas: atidaryti http://localhost:8765/, naršyklės konsolėje įvykdyti šio failo turinį,
// tada  await __autotest()  arba  await __autotest(['shape'], [1]).  Rezultatai – window.__results.
// Greičiau: await __parallel(4) – tas pats keturiuose rėmeliuose vienu metu (rezultatai – window.__par).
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

  // Naujųjų žaidimų valdymas; grąžina true, jei ekrane toks žaidimas
  async function playSpecial() {
    const bask = $('.basket');
    if (bask) {
      const inner = $('.basket-in', bask), n = +bask.dataset.n, ok = $('.basket-ok');
      if (!tried.has(bask)) { tried.add(bask); press(ok); $$('.pile .pile-item').forEach(press); press(ok); }   // per mažai ir per daug
      while (inner.children.length > n) { press(inner.lastChild); await sl(25); }
      while (inner.children.length < n) { press($('.pile .pile-item')); await sl(25); }
      press(ok); return true;
    }
    const grid = $('.abc-grid[data-target]');
    if (grid) { if (!$('.sel', grid)) press($(`.abc-tile[data-ch="${grid.dataset.target}"]`, grid)); return true; }
    if ($('.lbub')) { const bad = $('.lbub[data-ok="0"]'); if (bad && !tried.has(bad)) { tried.add(bad); press(bad); } $$('.lbub[data-ok="1"]:not(.gone)').forEach(press); return true; }
    if ($('.order-row')) {
      const l = $$('.ord:not(.done)').sort((a, b) => a.dataset.rank - b.dataset.rank);
      if ($('.order-row').dataset.back === '1') l.reverse();
      if (l.length > 1 && !tried.has(l[1])) { tried.add(l[1]); press(l[1]); await sl(30); }
      for (const x of l) { press(x); await sl(5); } return true;
    }
    const sim = $('.simon');
    if (sim) {
      if (sim.dataset.state === 'input') {
        const pads = $$('.spad', sim), seq = sim.dataset.seq.split(',').map(Number);
        if (!tried.has(sim)) { tried.add(sim); press(pads[(seq[0] + 1) % pads.length]); return true; }              // suklysta tyčia
        for (const i of seq) { press(pads[i]); await sl(35); }
      }
      return true;
    }
    const it = $('.sort-item');
    if (it) {
      if ($('.pic', it)) { const right = $(`.sbox[data-cat="${it.dataset.cat}"]`), wrong = $$('.sbox').find(b => b !== right); if (!tried.has(it)) { tried.add(it); press(wrong); } press(right); }
      return true;
    }
    const cf = $('.clock-face');
    if (cf) {
      const ok = $('.ok-btn'), a = +cf.dataset.target * Math.PI / 6, q = cf.getBoundingClientRect(), R = q.width * 0.16;
      if (!tried.has(cf)) { tried.add(cf); press(ok); await sl(40); press(ok); if (!$('.ck-ghost.show')) throw new Error('nėra laikrodžio užuominos'); }
      const [x, y] = [q.left + q.width / 2, q.top + q.height / 2];
      ev(cf, 'pointerdown', x, y - R); ev(cf, 'pointermove', x + R * Math.sin(a), y - R * Math.cos(a)); ev(cf, 'pointerup');
      await sl(30); press(ok); return true;
    }
    const pk = $('.park-board');
    if (pk) {
      if (!tried.has(pk)) { tried.add(pk); press($('.park-btn')); if (!$('.park-car.tip .park-arrow')) throw new Error('nėra mašinų užuominos'); }
      if (!pk.classList.contains('open')) {
        const m = pk._auto(), q = m.node.getBoundingClientRect(), x = q.left + q.width / 2, y = q.top + q.height / 2;
        ev(m.node, 'pointerdown', x, y); ev(m.node, 'pointermove', x + (m.h ? m.px : 0), y + (m.h ? 0 : m.px)); ev(m.node, 'pointerup');
      }
      return true;
    }
    if ($('.day-row')) {
      const l = $$('.day-card:not(.done)').sort((a, b) => a.dataset.rank - b.dataset.rank);
      if (l.length > 1 && !tried.has(l[1])) { tried.add(l[1]); press(l[1]); await sl(30); if (l[1].classList.contains('done')) throw new Error('priimta bloga eilė'); }
      if (l[0]) press(l[0]); return true;
    }
    const rack = $('.shelf');
    if (rack) {
      if (rack.classList.contains('closed')) return true;
      if (!tried.has(rack)) { tried.add(rack); press($('.good[data-ok="0"]')); if ($('.good[data-ok="0"].bought')) throw new Error('nupirkta ne iš sąrašo'); if ($('.shop-list.covered')) press($('.shop-list')); }
      for (const g of $$('.good[data-ok="1"]:not(.bought)')) { press(g); await sl(10); } return true;
    }
    const till = $('.till');
    if (till) {
      const total = +till.dataset.total, sum = () => $$('.tray .coin-btn').reduce((a, c) => a + +c.dataset.v, 0), src = v => $(`.coin-src[data-v="${v}"]`), ok = $('.ok-btn');
      if (!tried.has(till)) { tried.add(till); press(ok); await sl(30); while (sum() <= total) press(src(1)); press(ok); await sl(30); }
      while (sum() > total) press($('.tray .coin-btn'));
      while (sum() < total) press(total - sum() >= 5 && src(5) ? src(5) : total - sum() > 1 && src(2) ? src(2) : src(1));
      if (parseInt($('.tray-sum').textContent) !== total) throw new Error('bloga suma');
      press(ok); return true;
    }
    const rb = $('.rb-board');
    if (rb) {
      if (rb.dataset.state === 'edit' && !$('.rb-token.hero.there')) {
        const go = $('.rb-go'), sol = rb._solution, key = d => $(`.rb-key[data-d="${d}"]`);
        while ($('.rb-step.on')) { press($('.rb-del')); await sl(25); }
        if (!tried.has(rb)) { tried.add(rb); press(go); await sl(30); press(key(sol[0].d)); press(go); return true; }       // tuščia ir per trumpa programa
        for (const s of sol) { press(key(s.d)); for (let i = 1; i < s.n; i++) press($('.rb-rep')); }
        press(go);
      }
      return true;
    }
    const df = $('.df-pair');
    if (df) {
      const boxes = $$('.df-pic', df), at = (b, x, y) => { const q = b.getBoundingClientRect(); ev(b, 'pointerdown', q.left + x / 300 * q.width, q.top + y / 220 * q.height); };
      if (!tried.has(df)) { tried.add(df); press($('.df-help')); if (!$('.df-hint')) throw new Error('nėra užuominos'); const n = df._left.size; at(boxes[0], 299, 219); if (df._left.size !== n) throw new Error('prašovus pažymėta'); }
      let k = 0; for (const d of [...df._left]) { at(boxes[k++ % 2], d.x + 3, d.y - 3); if (df._left.has(d)) throw new Error('nepažymėta ' + d.k); }
      return true;
    }
    const mz = $('.maze');
    if (mz) {
      if (!tried.has(mz)) {
        tried.add(mz);
        const q = mz.getBoundingClientRect(), cs = getComputedStyle(mz), cols = +cs.getPropertyValue('--cols'), rows = +cs.getPropertyValue('--rows');
        const at = ([r, c]) => [q.left + (c + 0.5) / cols * q.width, q.top + (r + 0.5) / rows * q.height];
        ev(mz, 'pointerdown', ...at([0, 0])); for (const p of mz._solution) ev(mz, 'pointermove', ...at(p)); ev(mz, 'pointerup', 0, 0);
      }
      return true;
    }
    return false;
  }

  // Juokeliai: pereina visus, patikrina tekstus, atomazgą, balsus ir grįžimą. Grąžina klaidų sąrašą.
  // set – rinkinio numeris (0 – pirmieji, 1 – nauji)
  window.__jokestest = async (set = 0) => {
    const bad = [], seen = new Set(), pre = ['jk', 'jk2'][set]; await __dm.extra;
    const total = (await (await fetch(['data/jokes.json', 'data/jokes2.json'][set])).json()).length;
    await __dm.jokes(set); await sl(200);
    for (let i = 0; i < total; i++) {
      const t = $('.joke-a').textContent; seen.add(t);
      if (!t || !$('.joke-pics').children.length) bad.push('tuščias ' + i);
      if ($('.joke-b').classList.contains('show')) bad.push('atomazga matoma per anksti ' + i);
      press($('.joke-main')); await sl(300);
      if (!$('.joke-b').classList.contains('show')) bad.push('atomazga nepasirodė ' + i);
      press($('.joke-main')); await sl(300);
    }
    if (seen.size !== total) bad.push(`parodyta ${seen.size} iš ${total}`);
    for (let i = 0; i < total; i++) for (const k of 'ab') if (!__dm.audio.hasVoice(`${pre}:${i}:${k}`)) bad.push(`nėra balso ${pre}:${i}:${k}`);
    press($('.btn.home')); await sl(200);
    if ($$('.joke-set').length !== 2) bad.push('negrįžo į rinkinių langą');
    return { total, seen: seen.size, bad };
  };

  window.__parallel = async (n = 4, ids = Object.keys(__dm.GAMES), levels = [1, 2, 3, 4, 5]) => {
    const src = [...document.scripts].find(s => /autotest/.test(s.src)).src;
    document.querySelectorAll('.at-frame').forEach(f => f.remove());
    const frames = await Promise.all(Array.from({ length: n }, async (_, k) => {
      const f = document.createElement('iframe');
      f.className = 'at-frame';
      f.style.cssText = `position:fixed;z-index:999;width:1280px;height:800px;border:0;transform-origin:0 0;transform:scale(.38);left:${(k % 2) * 500}px;top:${Math.floor(k / 2) * 320}px`;
      f.src = location.pathname; document.body.appendChild(f);
      await new Promise(r => (f.onload = r)); while (!f.contentWindow.__dm) await sl(50);
      const w = f.contentWindow, s = w.document.createElement('script'); s.src = src;
      await new Promise(r => { s.onload = r; w.document.head.appendChild(s); });
      const st = w.AudioBufferSourceNode.prototype.start;
      w.AudioBufferSourceNode.prototype.start = function (...a) { this.playbackRate.value = SPEED; return st.apply(this, a); };
      w.__autotest(ids.filter((_, i) => i % n === k), levels);
      return w;
    }));
    window.__par = () => { const all = frames.flatMap(w => w.__results || []); return { finished: frames.every(w => w.__finished), n: all.length, bad: all.filter(r => !r.ok || r.notes.length) }; };
  };

  window.__autotest = async (ids = Object.keys(__dm.GAMES), levels = [1, 2, 3, 4, 5]) => {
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
            } else if (await playSpecial()) { /* atlikta */
            } else if ($('.balloon:not(.gone)')) {
              const bs = $$('.balloon:not(.gone)').sort((a, b) => +a.textContent.trim() - +b.textContent.trim());
              press(bs[0]); if (!bs[0].classList.contains('gone')) press(bs[bs.length - 1]);
            } else if ($('.abc-card') && $('.abc-tile:not(.seen)') && $$('.abc-tile.seen').length < 8) press($$('.abc-tile:not(.seen)')[Math.floor(Math.random() * 20)]);
            else if (canvas && !tried.has(canvas) && $('.chip.cur')) { tried.add(canvas); await traceLetter(canvas, $('.chip.cur').dataset.ch || $('.chip.cur').textContent, mod); }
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
        if (next) { press(next); await sl(120); if (!$('.level-row')) r.notes.push('negrįžo į lygių langą'); }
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
  for (const level of [1, 2, 3, 4, 5]) for (const ch of Object.keys(M.TRACE)) {
    let done = false;
    const R = T.tolerance(level);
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
