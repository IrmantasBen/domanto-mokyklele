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
  let guesses = 0;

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
    const db = $('.dots-board:not(.ready)');
    if (db) {
      const q = db.getBoundingClientRect(), c = $$('.cdot', db), hit = i => ev(db, 'pointerdown', q.left + parseFloat(c[i].style.left) / 100 * q.width, q.top + parseFloat(c[i].style.top) / 100 * q.height);
      if (!tried.has(db)) { tried.add(db); hit(3); if (+db.dataset.next) throw new Error('priimtas taškelis ne iš eilės'); }
      // pirmą pusę – spaudžiant, likusią – vedant pirštu
      const half = c.length >> 1;
      for (let i = +db.dataset.next; i < half; i++) hit(i);
      for (let i = half; i < c.length; i++) ev(db, 'pointermove', q.left + parseFloat(c[i].style.left) / 100 * q.width, q.top + parseFloat(c[i].style.top) / 100 * q.height);
      if (!db.classList.contains('ready')) throw new Error('taškeliai nesusijungė: ' + db.dataset.next);
      return true;
    }
    // miestai į tuščias vietas; kūno dalys ir organai paliečiant figūrą
    if ($('.ct-fill')) {
      const good = $('.ct-hole[data-ok="1"]:not(.open)'), bad = $('.ct-hole[data-ok="0"]:not(.open)');
      if (good && bad && !tried.has(bad)) { tried.add(bad); press(bad); await sl(30); if (bad.classList.contains('open')) throw new Error('miestas padėtas ne vietoje'); }
      if (good) press(good); return true;
    }
    const zone = $('.bz[data-ok="1"]:not(.full):not(.hit)');
    if ($('.stage .bd-fig') && !$('.stage .choices')) {
      const fig = $('.bd-fig'), bad = $('.bz[data-ok="0"]:not(.full)');
      if (zone && bad && !tried.has(fig)) { tried.add(fig); press(bad); await sl(30); if (bad.classList.contains('hit') || bad.classList.contains('full')) throw new Error('priimta ne ta vieta'); }
      if (zone) press(zone); return true;
    }
    // kelionė: vieta žemėlapyje ir atviruko dėlionė
    const pins = $$('.tv-pin.ask');
    if (pins.length) {
      const bad = pins.find(p => p.dataset.ok === '0'), good = pins.find(p => p.dataset.ok === '1');
      if (!tried.has(bad)) { tried.add(bad); press(bad); await sl(30); if (!bad.classList.contains('off')) throw new Error('klaidinga vieta priimta'); }
      if (!good.classList.contains('to')) press(good); return true;
    }
    const tp = $('.tv-puz');
    if (tp) {
      const cells = $$('.tv-piece', tp);
      if (!tried.has(tp)) { tried.add(tp); if (cells.every((c, i) => +c.dataset.k === i)) throw new Error('atvirukas jau sudėtas'); press(cells[0]); await sl(30); press(cells[0]); if ($('.sel', tp)) throw new Error('gabaliuko pažymėjimas neatšaukiamas'); await sl(30); }
      for (let i = 0; i < cells.length && !tp.classList.contains('done'); i++) if (+cells[i].dataset.k !== i) { press(cells[i]); await sl(30); press(cells.find(c => +c.dataset.k === i)); await sl(30); }
      if (!tp.classList.contains('done')) throw new Error('atvirukas nesusidėjo'); return true;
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
    const song = $('.song-wrap');
    if (song) {
      if (song.dataset.next) {
        if (!tried.has(song)) { tried.add(song); const k = $(`.pkey:not([data-n="${song.dataset.next}"])`, song), n = song.dataset.next; press(k); ev(k, 'pointerup'); if (song.dataset.next !== n || $('.song-line .ok')) throw new Error('priimtas netinkamas klavišas'); }
        const k = $(`.pkey[data-n="${song.dataset.next}"]`, song); if (!k) throw new Error('nėra klavišo ' + song.dataset.next); press(k); ev(k, 'pointerup');
      }
      return true;
    }
    const rhy = $('.rhy.turn');
    if (rhy) {
      const pat = JSON.parse(rhy.dataset.pat), dr = $$('.rdrum', rhy), over = async () => { for (let i = 0; i < 100 && rhy.classList.contains('turn'); i++) await sl(10); };
      if (!tried.has(rhy)) { tried.add(rhy); press(dr[pat[0][0]]); await over(); if ($('.rhy-dots .ok', rhy)) throw new Error('per trumpas ritmas priimtas'); return true; }
      for (const [k, g] of pat) { press(dr[k]); await sl(g === 1 ? 25 : 140); }
      await over(); return true;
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

  // ---- 1.5.0 langai (pasakos, nuotykis, dviese, judėjimas, piešimas, laikas). Kiekvienas grąžina { ..., bad: [klaidos] } ----
  const until = async (fn, ms = 20000) => { const t = performance.now(); while (performance.now() - t < ms) { const v = fn(); if (v) return v; await sl(15); } return null; };
  const world = id => { __dm.hub(); press($(`.world-tile[data-world="${id}"]`)); };
  const fast = async fn => {
    window.setTimeout = (f, ms, ...a) => realTimeout(f, (ms || 0) / SPEED, ...a);
    const st = AudioBufferSourceNode.prototype.start;
    AudioBufferSourceNode.prototype.start = function (...a) { this.playbackRate.value = SPEED; return st.apply(this, a); };
    try { return await fn(); } finally { window.setTimeout = realTimeout; AudioBufferSourceNode.prototype.start = st; }
  };
  const errorsOf = async (bad, fn) => {
    const onErr = e => bad.push('JS: ' + (e.message || e.reason?.message || e.reason)), warn = console.warn;
    addEventListener('error', onErr); addEventListener('unhandledrejection', onErr); console.warn = (...a) => bad.push('warn: ' + a.join(' '));
    try { await fast(fn); } catch (e) { bad.push('KLAIDA: ' + e.message + ' ' + (e.stack || '').split('\n').slice(2, 4).map(s => s.match(/:\d+:\d+/g)?.pop()).join(' < ')); }
    finally { console.warn = warn; removeEventListener('error', onErr); removeEventListener('unhandledrejection', onErr); }
  };

  // Pasakos: pereina visus kelius iki kiekvienos pabaigos ir atsako į klausimus
  window.__storytest = async ids => {
    const bad = [], list = await (await fetch('data/stories.json')).json(); await __dm.extra;
    let paths = 0; const ends = {};
    await errorsOf(bad, async () => {
      for (const [k, s] of list.entries()) {
        if (ids && !ids.includes(s.id)) continue;
        const all = [], walk = (n, p) => { const c = s.scenes[n]; if (c.end) return all.push([...p, n]); (c.ch ? c.ch.map(x => x[2]) : [c.next]).forEach(t => walk(t, [...p, n])); };
        walk('start', []);
        __dm.store.getState().stories[s.id] = [];
        for (const path of all) {
          paths++;
          world('stories'); const tile = await until(() => $$('.story-tile')[k]); press(tile); await sl(30);
          for (let i = 0; i < path.length; i++) {
            const c = s.scenes[path[i]];
            if ($('.story-text').textContent !== c.t) bad.push(`${s.id}:${path[i]} kitas tekstas`);
            if ($$('.sp').length !== c.p.length) bad.push(`${s.id}:${path[i]} paveikslėliai`);
            const say = [`st:${s.id}:${path[i]}`, ...(c.ch || []).map((_, j) => `sc:${s.id}:${path[i]}:${j}`)]; say.filter(x => !__dm.audio.hasVoice(x)).forEach(x => bad.push('nėra balso ' + x));
            const tx = $('.story-text'); if (tx.scrollHeight > tx.clientHeight + 2) bad.push(`${s.id}:${path[i]} netelpa tekstas`);
            if (path[i + 1]) { press($(`.story-acts [data-to="${path[i + 1]}"]`)); await sl(25); }
          }
          press($('.story-acts .next')); await until(() => $('.quiz-q'));
          const need = s.quiz.filter(q => !q.if || path.includes(q.if)).length;
          if ($$('.dots i').length !== need) bad.push(`${s.id}: klausimų ${$$('.dots i').length}, turi būti ${need}`);
          await until(() => { const b = $('.choices:not(.solved) .choice[data-ok="1"]'); if (b) press(b); return $('.overlay.reward .next'); });
          press($('.overlay.reward .next')); if (!await until(() => $('.story-grid'))) bad.push(s.id + ': negrįžo į pasakų sąrašą');
          await sl(40);
        }
        ends[s.id] = __dm.store.getState().stories[s.id].length;
        if (ends[s.id] !== Object.values(s.scenes).filter(x => x.end).length) bad.push(s.id + ': ne visos pabaigos');
      }
    });
    return { paths, ends, bad };
  };

  // Žaidimas dviese: visi žaidimai visuose lygiuose, laimi abu pakaitomis
  window.__dueltest = async (levels = [1, 2, 3, 4, 5], only = null) => {
    const bad = []; let games = 0; await __dm.extra;
    const { ASK } = await import('/js/duel.js');
    for (const t of Object.keys(ASK)) for (const l of [1, 2, 3, 4, 5]) for (let i = 0; i < 150; i++) {
      const q = ASK[t](l), key = q.opts.map(([n]) => n.textContent + n.className + n.innerHTML);
      if (q.opts.filter(o => o[1]).length !== 1 || new Set(key).size !== key.length || q.opts.length < 3) bad.push(`${t} ${l}: blogi atsakymai ${key.map(x => x.slice(0, 12))}`);
    }
    await errorsOf(bad, async () => {
      for (const l of levels) for (const id of only || ['numbers', 'letters', 'pics', 'pairs', 'coop']) {
        world('duel'); $$('.duel-player').forEach(p => press($$('.duel-lv', p)[l - 1])); await sl(25);
        press($(`.duel-game[data-id="${id}"]`)); games++;
        const win = (l + games) % 2; let froze = false;
        const ok = await until(() => {
          if ($('.overlay.duel-end')) return true;
          if (id === 'pairs') { const c = $('.mcard:not(.open)'); if (c && !$$('.mcard.open:not(.matched)').length) { press(c); const m = $$('.mcard:not(.open)').find(x => x.dataset.face === c.dataset.face); if (m) press(m); } }
          else if (id === 'coop') {
            const [a, b] = $$('.side .dq-opts'), sum = +$('.duel-target')?.dataset.sum; if (!b || $('.dq-opt.right')) return false;
            for (const x of $$('.dq-opt', a)) for (const y of $$('.dq-opt', b)) if (+x.dataset.n + +y.dataset.n === sum && !$('.dq-opt.right') && !$('.dq-opt.sel')) { press(x); press(y); }
          } else {
            if (!froze && $('.side .dq-opt')) { froze = true; const s = $$('.side')[1 - win]; press($('.dq-opt[data-ok="0"]', s)); if (!$('.side-body.frozen')) bad.push('neužšaldyta suklydus'); }
            const b = $$('.side')[win] && $('.dq-opt[data-ok="1"]:not(.right)', $$('.side')[win]); if (b) press(b);
          }
          return false;
        }, 25000);
        if (!ok) { bad.push(`${id} ${l}: nesibaigė`); continue; }
        if (['numbers', 'letters', 'pics'].includes(id) && [...$$('.duel-result > div')].findIndex(d => d.classList.contains('won')) !== win) bad.push(`${id} ${l}: ne tas laimėtojas`);
        press($('.overlay.duel-end .next')); await sl(60); if (!$('.duel-games')) bad.push('negrįžo į žaidėjų langą');
      }
    });
    return { games, bad };
  };

  // Nauji žaidimai dviese: kiekvienas sužaidžiamas iki galo, tikrinamas laimėtojas ir taisyklės
  window.__duel2test = async (ids = ['hockey', 'tug', 'frog', 'ttt', 'four', 'snakes'], levels = [1, 3, 5]) => {
    const bad = [], ok = (c, t) => { if (!c) bad.push(t); }, times = {}; await __dm.extra;
    const D = await import('/js/duel-more.js'), S = __dm.store, st = S.getState(), saved = JSON.stringify([st.duel ?? null, st.stars]);
    D.MORE_PHRASES.filter(x => !__dm.audio.hasVoice(x)).forEach(x => bad.push('nėra balso ' + x));
    ok(String(D.findLine([0, 0, 0, null, 1, 1, null, null, null], 3, 3, 3)) === '0,1,2' && String(D.findLine([1, 0, 0, null, 1, 0, null, null, 1], 3, 3, 3)) === '0,4,8' && String(D.findLine([0, 1, 1, null, 1, 0, 1, null, 0], 3, 3, 3)) === '2,4,6' && !D.findLine([0, 1, 0, 1, 0, 1, 1, 0, 1], 3, 3, 3), 'eilės paieška');
    for (const [w, h, ups, downs] of D.TRACKS) { const all = [...ups, ...downs].flat(), cells = new Set(Array.from({ length: w * h }, (_, i) => String(D.cellAt(i + 1, w, h)))); ok(new Set(all).size === all.length && all.every(x => x > 1 && x < w * h) && ups.every(([a, b]) => b > a) && downs.every(([a, b]) => b < a) && cells.size === w * h, 'takelis ' + w + 'x' + h); }
    const at = (n, type, x, y, id) => n.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, button: 0, pointerId: id, clientX: x, clientY: y }));
    try {
      await errorsOf(bad, async () => {
        for (const id of ids) for (const l of levels) {
          world('duel'); $$('.duel-player').forEach(p => press($$('.duel-lv', p)[l - 1])); await sl(25); press($(`.duel-game[data-id="${id}"]`)); await sl(60);
          const t0 = performance.now(), win = (l + ids.indexOf(id)) % 2, sides = () => $$('.side'), live = () => !$('.duel-count.over'), ended = () => $('.overlay.duel-end'); let note = '';
          if (id === 'hockey') {
            const ice = $('.ice'); ok(await until(() => live() && ice._puck.on, 9000), 'ritulys nepaleistas'); const r = ice.getBoundingClientRect(), u = Math.min(r.width, r.height) / 100;
            // abu ritmušai valdomi vienu metu dviem pirštais, kiekvienas tik savo pusėje
            at(ice, 'pointerdown', r.left + r.width * .2, r.top + r.height * .3, 11); at(ice, 'pointerdown', r.left + r.width * .8, r.top + r.height * .7, 12); at(ice, 'pointermove', r.left + r.width * .9, r.top + r.height * .2, 11); await sl(500);
            const q = $$('.mallet').map(m => m.getBoundingClientRect()); ok(q[0].right <= r.left + r.width / 2 + 2, 'ritmušas perėjo į svetimą pusę'); ok(Math.abs(q[1].top + q[1].height / 2 - r.top - r.height * .7) < 8, 'antras pirštas nevaldo'); at(ice, 'pointerup', 0, 0, 11); at(ice, 'pointerup', 0, 0, 12);
            // ritulys visada lieka lauke ir nesustoja
            let moved = 0, last = null; for (let i = 0; i < 25; i++) { await sl(60); const p = ice._puck; if (last) moved += Math.hypot(p.a - last[0], p.b - last[1]); last = [p.a, p.b]; if (p.b < 5 || p.b > 95 || p.a < -12 || p.a > ice._len + 12) note = 'ritulys išlėkė ' + last; } ok(moved > 20, 'ritulys stovi ' + moved); if (note) bad.push(note);
            ok(await until(() => { const p = ice._puck; if (!p.on) p._shot = false; else if (!p._shot) { p._shot = true; p.a = win ? 7 : ice._len - 7; p.b = 50; p.va = win ? -160 : 160; p.vb = 0; } return ended(); }, 25000), 'ritulys nesibaigė');
          } else if (id === 'tug') {
            const b = sides().map(s => $('.tug-btn', s)); press(b[0]); ok(!$('.tug-field')._pos, 'virvė traukiama per anksti');
            ok(await until(() => { if (live()) { press(b[win]); press(b[win]); press(b[1 - win]); } return ended(); }, 40000), 'virvė nesibaigė');
          } else if (id === 'frog') {
            const b = sides().map(s => $('.frog-btn', s)); ok(await until(() => !live(), 9000) && await until(live, 9000), 'varlytė neprasidėjo'); await sl(60); press(b[1 - win]); ok(b[1 - win].classList.contains('off') || $('.pond')._shown === '🐸', 'per ankstyvas paspaudimas nebaudžiamas');
            let fakes = 0; ok(await until(() => { const s = $('.pond')._shown; if (s && s !== '🐸') fakes++; if (s === '🐸' && !b[win].classList.contains('won')) press(b[win]); return ended(); }, 70000), 'varlytė nesibaigė'); if (l < 3) ok(!fakes, 'apgaulės lengvame lygyje');
          } else if (id === 'ttt') {
            const n = l >= 4 ? 5 : 3, need = l >= 4 ? 4 : 3; ok($$('.ttt-cell').length === n * n, 'lentos dydis'); let games = 0;
            ok(await until(() => { if (ended()) return true; const t = +$('.ttt-board').dataset.turn, cells = $$('.ttt-cell'); if (cells.some(c => c.classList.contains('win'))) return false; const k = cells.filter(c => c.classList.contains('m' + win)).length; const c = t === win ? cells[k] : cells.slice(n).find(x => !x.innerHTML && !(x.dataset.i % n === k)) || cells.slice(n).find(x => !x.innerHTML); if (k < need && c && !c.innerHTML) press(c); return false; }, 30000), 'kryžiukai nesibaigė');
          } else if (id === 'four') {
            const w = l <= 2 ? 6 : 7; ok($$('.four-col').length === w, 'lentos dydis'); const count = x => $$('.four-chip', $$('.four-col')[x]).length;
            ok(await until(() => { if (ended()) return true; const t = +$('.four-board').dataset.turn; if ($('.four-hole.win')) return false; if (t === win) { if (count(0) < 4) fire2($$('.four-col')[0]); } else { const x = [2, 4, 3, 5].find(x => count(x) < 2); if (x) fire2($$('.four-col')[x]); } return false; }, 30000), 'keturi nesibaigė');
          } else {
            const random = Math.random; let rolls = 0; ok(await until(() => { if (ended()) return true; const d = $('.sn-die.ready'); if (d && !d._p) { d._p = 1; setTimeout(() => { d._p = 0; }, 400); rolls++; press(d); } $$('.sn-man').forEach(m => { const r = m.getBoundingClientRect(), b = $('.sn-board').getBoundingClientRect(); if (r.left < b.left - b.width * .3 || r.top < b.top - 20 || r.bottom > b.bottom + 20) note = 'figūrėlė už lentos ' + m.dataset.at; }); return false; }, 105000), 'gyvatėlės nesibaigė ' + $$('.sn-man').map(m => m.dataset.at)); if (note) bad.push(note); Math.random = random; note = rolls;
            ok($$('.sn-man').some(m => +m.dataset.at === (l <= 2 ? 25 : l === 3 ? 36 : 48)), 'niekas neatėjo iki galo');
          }
          times[id + l] = Math.round((performance.now() - t0) / 1000) + (note ? '/' + note : '');
          if (!ended()) continue;
          if (id !== 'snakes') ok([...$$('.duel-result > div')].findIndex(d => d.classList.contains('won')) === win, `${id} ${l}: ne tas laimėtojas`);
          press($('.overlay.duel-end .next')); await sl(60); if (!$('.duel-games')) bad.push('negrįžo į žaidėjų langą');
        }
        // išėjus viduryje niekas nebevyksta
        for (const id of ids) { world('duel'); press($(`.duel-game[data-id="${id}"]`)); await sl(900); __dm.hub(); await sl(200); ok(!$('.overlay') && $('.world-grid'), 'išėjus iš ' + id); }
      });
    } finally { $$('.overlay').forEach(o => o.remove()); [st.duel, st.stars] = JSON.parse(saved); if (!st.duel) delete st.duel; S.save(); __dm.hub(); }
    return { times, bad: [...new Set(bad)] };
    function fire2(n) { ev(n, 'pointerdown'); }
  };

  // Vienas žaidimo raundas nuotykyje (tie patys sprendėjai kaip __autotest)
  async function solveRound(mod, end) {
    const t0 = performance.now();
    while (performance.now() - t0 < 45000) { if (end()) return true; await step(mod, []); await sl(40); }
    return false;
  }
  // Nuotykiai: count dienų iš eilės; kiekvieną dieną pereinamos visos stotelės ir atidaroma skrynia
  window.__adventuretest = async (count = 6) => {
    const bad = [], S0 = __dm.store, st = S0.getState(), mod = await import('/js/games/trace-data.js'), themes = [], games = []; await __dm.extra;
    st.treasures = [];
    // iki 1.8.0 pradėtas 5 stotelių nuotykis pailginamas, o tą dieną baigtas – lieka baigtas
    const A = await import('/js/adventure.js'), five = () => ({ day: S0.today(), theme: 'sea', stops: ['count', 'first', 'move', 'odd', 'maze'].map(g => ({ g, l: 1 })), done: 2, chest: false });
    st.adventure = five(); if (A.todays().stops.length !== 7 || new Set(st.adventure.stops.map(s => s.g)).size !== 7) bad.push('senas nuotykis nepailgintas');
    st.adventure = { ...five(), done: 5, chest: true }; if (A.todays().stops.length !== 5) bad.push('baigtas senas nuotykis pakeistas'); __dm.hub(); press($('.adv-btn')); await sl(40); if (!$('.adv-again')) bad.push('po seno nuotykio negalima pradėti naujo');
    st.adventure = null;
    await errorsOf(bad, async () => {
      for (let d = 0; d < count; d++) {
        // pirmas nuotykis – nauja diena, kiti – tą pačią dieną mygtuku „Naujas nuotykis“
        const old = (st.adventure?.stops || []).map(s => s.g); if (st.adventure && d % 3 === 0) { st.adventure.day = ''; st.adventure.chest = true; }
        __dm.hub(); press($('.adv-btn')); await sl(60);
        if (d % 3) { if (!$('.adv-again')) bad.push('nėra naujo nuotykio mygtuko'); else press($('.adv-again')); await sl(60); if (st.adventure.n !== d % 3) bad.push('nuotykių šiandien ' + st.adventure.n); }
        const a = st.adventure; themes.push(a.theme);
        if (a.stops.length !== 7 || a.stops[3].g !== 'move' || new Set(a.stops.map(s => s.g)).size !== 7) bad.push('blogos stotelės ' + JSON.stringify(a.stops));
        if (a.stops.some(s => s.g !== 'move' && old.includes(s.g))) bad.push('kartojasi vakarykštis žaidimas');
        press($$('.adv-stop')[1]); press($('.adv-chest')); await sl(20); if (!$('.adv-map') || $('.overlay.treasure')) bad.push('galima praleisti stotelę');
        for (let i = 0; i < 7; i++) {
          if (i === 3) { a.day = '2026-01-01'; __dm.hub(); press($('.adv-btn')); await sl(60); if (st.adventure !== a || a.done !== 3 || a.day !== S0.today()) bad.push('nebaigtas nuotykis nepratęstas kitą dieną'); a.n = d % 3; }
          games.push(a.stops[i].g + a.stops[i].l); const before = JSON.stringify([st.unlocked, st.stickers.length]);
          press($$('.adv-stop')[i]); await sl(40);
          if (a.stops[i].g === 'move') { if (!await until(() => { if ($('.move-ok')) press($('.move-ok')); return $('.adv-map'); }, 30000)) bad.push('nesibaigė judėjimas'); }
          else {
            if (!await solveRound(mod, () => $('.overlay.reward .next'))) { bad.push('nesibaigė ' + a.stops[i].g); break; }
            press($('.overlay.reward .next')); await until(() => $('.adv-map'));
          }
          if (a.done !== i + 1) bad.push('neįskaityta stotelė ' + i);
          if (before !== JSON.stringify([st.unlocked, st.stickers.length])) bad.push('nuotykis pakeitė lygius ar lipdukus');
          await sl(60);
        }
        press($('.adv-chest')); if (!await until(() => $('.overlay.treasure .next'))) bad.push('skrynia neatsidarė');
        press($('.overlay.treasure .next')); await sl(60);
        if (!a.chest || st.treasures.length !== d + 1) bad.push('lobis neįdėtas');
        if (!$('.adv-chest.open')) bad.push('skrynia nelieka atidaryta');
      }
    });
    return { themes, games, bad };
  };

  // Garso gedimai: žaidimas turi eiti toliau, kad ir kas nutiktų garsui (kind: hang, fail, throw, suspend, loading, ogg)
  window.__voicetest = async (kind = 'formats') => {
    const bad = [], ok = (c, t) => { if (!c) bad.push(t); }, A = __dm.audio, times = [];
    if (kind === 'loading') {                                             // balso paketas dar siunčiamas: langelyje paleidžiamas žaidimas, kuriame jis neatkeliauja
      const f = document.createElement('iframe'); f.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:999;border:0';
      const html = await (await fetch('index.html')).text();
      f.srcdoc = html.replace('<head>', `<head><base href="/"><script>const real = fetch; window.fetch = (u, o) => /extra\\.bin|more\\.bin/.test(u.url || u) ? new Promise(() => {}) : real(u, o);</` + 'script>');
      document.body.appendChild(f);
      for (let i = 0; i < 100 && !f.contentWindow.__dm; i++) await sl(100);
      times.push(...await roundIn(f.contentWindow, 'qz_lietuva', 3)); f.remove();
    } else {
      await __dm.extra;
      if (kind === 'formats') {
        const at = async list => { A.setVoiceFormats(list); const out = []; for (const id of ['n:5', 'pr:0', 'qz:lietuva:1:0']) { const s = A.onPhrase(() => {}); s(); out.push(A.hasVoice(id) ? await A.clip(id) : null); } return out; };
        const ogg = await at(['ogg']), web = await at(['webm']); ok(ogg.some(Boolean), 'nėra bandomų įrašų'); ok(A.voiceFormat() === 'webm', 'ne webm');
        ogg.forEach((b, i) => { if (!b) return; ok(web[i], 'webm neiššifruotas ' + i); if (web[i]) { ok(Math.abs(web[i].duration - b.duration) < 0.06, `trukmė ${b.duration} ${web[i].duration}`); const e = x => Math.sqrt(x.getChannelData(0).reduce((s, v) => s + v * v, 0) / x.length); ok(Math.abs(e(web[i]) / e(b) - 1) < 0.03, 'garsumas ' + e(web[i]) + ' ' + e(b)); times.push(+b.duration.toFixed(2)); } });
        A.setVoiceFormats(['ogg', 'webm', 'caf']); return { kind, times, bad };
      }
      const P = BaseAudioContext.prototype, real = [P.decodeAudioData, P.createOscillator, P.createBufferSource];
      if (kind === 'hang') P.decodeAudioData = () => new Promise(() => {});
      if (kind === 'fail') P.decodeAudioData = () => Promise.reject(new DOMException('x', 'EncodingError'));
      if (kind === 'ogg') P.decodeAudioData = function (ab, a, b) { const p = new Uint8Array(ab, 0, 4).join() === '79,103,103,83' ? Promise.reject(new DOMException('ogg', 'EncodingError')) : real[0].call(this, ab); p.then(a, b); return p; };
      if (kind === 'throw') { P.createOscillator = P.createBufferSource = () => { throw new DOMException('x', 'InvalidStateError'); }; }
      if (kind === 'suspend') { const c = A.audioCtx(); c.resume = () => new Promise(() => {}); await c.suspend(); }
      A.setVoiceFormats(['ogg', 'webm', 'caf']);
      times.push(...await roundIn(window, 'count', 2), ...await roundIn(window, 'qz_lietuva', 2));
      if (kind === 'ogg') ok(A.voiceFormat() === 'webm', 'dėžutė ' + A.voiceFormat());
      [P.decodeAudioData, P.createOscillator, P.createBufferSource] = real; A.setVoiceFormats(['ogg', 'webm', 'caf']);
      if (kind === 'suspend') delete A.audioCtx().resume;
    }
    ok(!times.includes('UŽSTRIGO'), 'užstrigo'); ok(times.every(t => t < 13000), 'per ilgai');                    // čia įskaičiuotas ir naršyklės lietuviškas balsas, kuris pakeičia neskambantį įrašą
    return { kind, times, bad };
  };
  // Atsako į n klausimų teisingai ir grąžina, kiek laiko užtruko kiekvienas perėjimas
  async function roundIn(w, id, n) {
    const d = w.document, out = [], on = () => d.querySelectorAll('.dots i.on').length;
    w.__dm.store.setLevel(id, 1); w.__dm.open(id);
    for (let i = 0; i < n; i++) {
      let b = null; for (let k = 0; k < 150 && !b; k++) { b = d.querySelector('.choices:not(.solved) .choice[data-ok="1"]'); if (!b) await sl(100); }
      if (!b) { out.push('UŽSTRIGO'); break; }
      const n0 = on(), t0 = performance.now(); b.dispatchEvent(new w.PointerEvent('pointerdown', { bubbles: true, cancelable: true, button: 0, pointerId: 1 }));
      while (on() === n0 && performance.now() - t0 < 14000) await sl(50);
      out.push(on() === n0 ? 'UŽSTRIGO' : Math.round(performance.now() - t0));
    }
    w.__dm.hub(); await sl(150);
    return out;
  }
  // Fono muzika: kiekviena melodija pasirenkama, sugeneruojama, įsimenama; „atgal“ veikia; žaidime tylu
  window.__musictest = async () => {
    const bad = [], ok = (c, t) => { if (!c) bad.push(t); }, S = __dm.store, M = __dm.music, set = S.getState().settings, saved = [set.tune, set.music];
    __dm.audio.unlockAudio(); set.music = true; M.setEnabled(true);
    ok(__dm.audio.hasVoice('mus:pick'), 'nėra balso mus:pick');
    for (const t of M.TUNES) { const bars = M.barsOf(t); ok(bars.length === t.chords.split(' ').length && bars.every(b => b.length === 8), t.id + ': taktai'); }
    ok(M.TRACKS.length === 8 && M.TRACKS.every(t => M.TUNES.some(x => x.id === t.spare)), 'įrašų sąrašas'); ok(M.TUNES.every(t => { M.setTune(t.id); return M.TRACKS.some(x => x.id === M.tuneId()); }), 'senas pasirinkimas neperkeltas');
    for (const t of M.TRACKS) {
      const u = await M.prepare(t.id), d = u.getChannelData(0), e = u.getChannelData(1); let s = 0, p = 0; for (let i = 0; i < d.length; i++) { const x = (d[i] + e[i]) / 2; s += x * x; p = Math.max(p, Math.abs(d[i]), Math.abs(e[i])); }
      const rms = Math.sqrt(s / d.length) * t.vol; ok(u.duration > 100 && u.duration < 140 && rms > .075 && rms < .12 && p * t.vol < 2, `${t.id}: ${u.duration} s, garsumas ${rms} ${p * t.vol}`); ok(!t.cut || Math.abs(d[d.length - 9]) < .01, t.id + ': pabaiga nutrūksta');
      __dm.hub(); press($('.tune-btn')); await sl(30); press($(`.mas-card[data-id="${t.id}"]`));
      ok(await until(() => M.playing() === t.id, 4000), t.id + ' negroja');
      ok($$('.mas-card.cur').length === 1 && JSON.parse(localStorage.getItem('domanto-mokyklele-v1')).settings.tune === t.id, t.id + ' neįsiminta');
      M.play(true); ok(await until(() => M.playing() === (t.calm ? 'carefree' : t.id), 4000), t.id + ' šokiui');
    }
    const real = window.fetch; M.setTune('glitter'); M.stop(); window.fetch = (u, o) => (/music\//.test(u) ? Promise.reject(new Error('nėra')) : real(u, o)); try { M.setTune('teddy'); M.play(); ok(await until(() => M.playing() === 'teddy', 5000), 'nėra atsarginės melodijos'); ok((await M.prepare('teddy')).numberOfChannels === 1, 'atsarginė ne iš planšetės'); } finally { window.fetch = real; M.stop(); M.setTune('carefree'); await M.prepare(); }
    __dm.hub(); ok(await until(() => M.playing() === 'carefree', 4000), 'po klaidos negroja'); press($('.tune-btn')); await sl(40); ok(/MacLeod.*CC BY/.test($('.tune-credit').textContent), 'nenurodytas autorius');
    history.back(); ok(await until(() => __dm.route() === 'hub', 3000), '„atgal“ negrąžino į pradžią');
    __dm.open('count'); await sl(60); ok(!M.playing(), 'groja žaidime');
    set.music = false; M.setEnabled(false); __dm.hub(); await sl(60); ok(!M.playing() && $('.tune-btn').offsetWidth === 0, 'išjungta muzika groja arba rodomas mygtukas');
    [set.tune, set.music] = saved; M.setEnabled(set.music); M.setTune(set.tune); S.save(); __dm.hub();
    return { tunes: M.TRACKS.length, bad };
  };

  // Judėjimas: visi pratimai
  window.__movetest = async () => {
    const bad = [], { playMoves, MOVE_IDS } = await import('/js/move.js'); await __dm.extra;
    MOVE_IDS.concat('end').filter(x => !__dm.audio.hasVoice('mv:' + x)).forEach(x => bad.push('nėra balso mv:' + x));
    await errorsOf(bad, async () => {
      for (const id of MOVE_IDS) {
        let done = null; playMoves(__dm.app, { only: [id] }).then(r => (done = r));
        if (await until(() => { const b = $('.move-ok.ready'); if (b) press(b); return done !== null; }, 30000) === null || !done) bad.push(id + ' nesibaigė');
      }
      world('move'); for (let i = 0; i < 5; i++) { await sl(60); press($('.move-ok')); await sl(300); }
      if (!await until(() => { if ($('.move-ok')) press($('.move-ok')); return $('.overlay.reward .next'); })) bad.push('pertraukėlė nesibaigė');
      press($('.overlay.reward .next')); await sl(50); if (!$('.world-grid')) bad.push('negrįžo į pradžią');
    });
    return { moves: MOVE_IDS.length, bad };
  };

  // Laikas: skaičiavimas, įspėjimai, užraktas, atrakinimas, kita diena
  window.__timetest = async () => {
    const bad = [], S = __dm.store, st = S.getState(), ok = (c, t) => { if (!c) bad.push(t); }, real = Date;
    let shift = 0; window.Date = class extends real { constructor(...a) { if (a.length) super(...a); else super(real.now() + shift); } static now() { return real.now() + shift; } };
    const run = async sec => { for (let i = 0; i < sec; i++) { shift += 1000; if (i % 60 === 0) dispatchEvent(new PointerEvent('pointerdown')); __dm.tick(); } await sl(20); };
    const gate = async good => {
      const [a, b] = $('.gate-q').textContent.match(/\d+/g).map(Number), key = t => $$('.gate .key').find(k => k.textContent === t);
      for (const c of String(good ? a * b : a * b + 1)) press(key(c)); press(key('✔')); await sl(320);
    };
    const hold = async () => { press($('.rest-lock .lock')); await sl(2150); };
    const saved = JSON.stringify([st.play, st.days, st.settings]);
    try {
      st.play = { day: S.today(), sec: 0, used: 0, grant: null, free: false, locked: false, sinceBreak: 0 };
      S.setLimit({ limitOn: false }); __dm.hub(); await sl(20); ok($('.time-pill').hidden, 'laikas rodomas be ribos');
      await run(600); ok(Math.abs(S.playedToday() - 600) < 3, 'be ribos neskaičiuoja: ' + S.playedToday()); ok($('.world-grid'), 'užsirakino be ribos');
      S.setLimit({ limitOn: true, limitN: 20, limitUnit: 'min', relock: 'parent' }); __dm.hub(); await sl(20);
      ok(/20/.test($('.time-pill').textContent), 'neteisingas likęs laikas ' + $('.time-pill').textContent);
      await run(890); ok(!$('.toast'), 'per anksti įspėjo'); await run(20); ok(/5 min/.test($('.toast')?.textContent), 'neįspėjo likus 5 min.'); $$('.toast').forEach(t => t.remove());
      await run(240); ok(/1 min/.test($('.toast')?.textContent), 'neįspėjo likus 1 min.'); await run(55); ok(S.isLocked() && $('.rest'), 'meniu neužsirakino');
      __dm.hub(); ok($('.rest'), 'aplenkta per meniu'); __dm.open('count'); await sl(30); ok($('.rest') && !$('.stage'), 'aplenkta per žaidimą'); __dm.levels('count'); __dm.world('numbers'); await __dm.jokes(0); await sl(30); ok($('.rest'), 'aplenkta kitaip');
      history.back(); await sl(150); ok($('.rest'), 'aplenkta mygtuku „atgal“');
      await hold(); await gate(false); ok($('.rest') && !$('.unlock'), 'atrakino blogas atsakymas');
      await hold(); await gate(true); ok($('.unlock'), 'nėra klausimo, kiek leisti'); press($$('.unlock .key')[0]); await sl(300);
      ok(!S.isLocked() && $('.world-grid') && Math.abs(S.remaining() - 600) < 3, 'neatrakino 10 min. ' + [S.isLocked(), !!$('.world-grid'), S.remaining()]);
      __dm.open('count'); await sl(60); await run(601); ok($('.stage') && !S.isLocked(), 'neleido pabaigti užduoties'); await run(62); await sl(60); ok($('.rest') && S.isLocked(), 'žaidimas neužsirakino po minutės');
      shift += 86400000; S.playedToday(); ok(S.isLocked() && S.playedToday() === 0, 'kitą dieną atsirakino pats'); await hold(); await gate(true); press($$('.unlock .key').find(k => /iš naujo/.test(k.textContent))); await sl(300);
      ok(Math.round(S.remaining()) === 1200, 'visas laikas: ' + S.remaining());
      st.settings.relock = 'day'; S.lock(); shift += 86400000; ok(!S.isLocked() && S.remaining() === 1200, 'naują dieną neatsirakino, nors leista');
      S.lock(); S.unlock('free'); ok(S.remaining() === Infinity, 'ne be ribos'); shift += 86400000; ok(S.remaining() === 1200, 'be ribos liko ir kitą dieną');
      S.setLimit({ limitUnit: 'h', limitN: 1.5 }); ok(S.remaining() === 5400, 'valandos'); const u = S.playedToday();
      __dm.audio.stop(); shift += 200000; for (let i = 0; i < 30; i++) { shift += 1000; __dm.tick(); } ok(S.playedToday() === u, 'skaičiuoja, kai niekas neliečia');
      S.setLimit({ limitOn: false }); st.settings.breakEvery = 10; st.play.sinceBreak = 0; __dm.hub(); await run(605); __dm.hub(); await sl(650); ok($('.overlay.break'), 'nepasiūlė pertraukėlės'); press($('.break .no')); await sl(300); ok(!S.breakDue(), 'siūlo iš karto vėl');
      const keep = JSON.parse(localStorage.getItem('domanto-mokyklele-v1')); ok(keep.play && keep.days[S.today()] >= 600, 'neišsaugota dienos statistika');
    } catch (e) { bad.push('KLAIDA: ' + e.message + ' ' + (e.stack || '').split('\n')[1]); }
    finally { window.Date = real; [st.play, st.days, st.settings] = JSON.parse(saved); S.save(); __dm.hub(); }
    return { bad };
  };

  // Piešimas: brūkšniai, antspaudas, atšaukimas, išsaugojimas, spalvinimas, galerija ir trynimas
  window.__drawtest = async () => {
    const bad = [], ok = (c, t) => { if (!c) bad.push(t); }, S = __dm.store, had = new Set(await S.mediaKeys()); await __dm.extra;
    await errorsOf(bad, async () => {
      const menu = i => { world('draw'); press($$('.draw-menu .game-tile')[i]); };
      await S.mediaDel('draft:free'); menu(0); await sl(150);
      const cv = $('.draw-canvas'), x = cv.getContext('2d'), q = cv.getBoundingClientRect(), at = (a, b) => [q.left + a * q.width, q.top + b * q.height], dark = () => { const d = x.getImageData(0, 0, cv.width, cv.height).data; let n = 0; for (let i = 0; i < d.length; i += 40) if (d[i] + d[i + 1] + d[i + 2] < 700) n++; return n; };
      ok(dark() === 0, 'lapas netuščias'); ev(cv, 'pointerdown', ...at(.2, .2)); for (let i = 0; i < 20; i++) ev(cv, 'pointermove', ...at(.2 + i / 40, .2 + i / 60)); ev(cv, 'pointerup');
      const one = dark(); ok(one > 200, 'nepiešia ' + one); press($$('.stamps .stamp')[0]); press($('.stamp-btn')); await sl(30); ev(cv, 'pointerdown', ...at(.7, .7)); ok(dark() > one, 'antspaudas nepasidėjo');
      press($('.tool.undo')); await sl(30); ok(Math.abs(dark() - one) < one * 0.03, 'atšaukimas ' + dark() + ' ' + one); press($('.tool.save')); await sl(400); press($('.btn.home')); await sl(300);
      menu(0); await sl(20); let back = false; for (let i = 0; i < 60 && !back; i++) { await sl(100); const c = $('.draw-canvas'); back = c.getContext('2d').getImageData(320, 200, 1, 1).data[1] < 200; } ok(back, 'grįžus nebėra nebaigto piešinio'); press($('.btn.home')); await sl(60);
      const { PAGE_IDS } = await import('/js/draw.js'), where = []; ok(new Set(PAGE_IDS).size === PAGE_IDS.length, 'kartojasi puslapiai');
      menu(1); await sl(100); const themes = $$('.theme-tile').map(b => b.dataset.s); ok(themes.length === 12, 'temų ' + themes.length); ok($$('.theme-tile').every(b => $('svg', b) && $('b', b).textContent), 'temos be viršelio');
      for (const s of themes) { if (!__dm.audio.hasVoice('draw:c:' + s)) bad.push('nėra balso draw:c:' + s); menu(1); await sl(30); press($(`.theme-tile[data-s="${s}"]`)); let cnt = -1; for (let i = 0; i < 40 && cnt !== $$('.page-tile').length; i++) { cnt = $$('.page-tile').length; await sl(180); } ok(cnt > 4, s + ' per mažai puslapių ' + cnt); $$('.page-tile').forEach((_, k) => where.push([s, k])); press($('.btn.home')); await sl(30); ok($('.theme-grid'), 'iš temos negrįžta į temas'); }
      ok(where.length === PAGE_IDS.length, `skyriuose ${where.length} puslapių iš ${PAGE_IDS.length}`);
      for (let i = 0; i < PAGE_IDS.length; i++) {
        menu(1); await sl(30); const [sec, k] = where[i]; press($(`.theme-tile[data-s="${sec}"]`)); await sl(30); const t = await until(() => $$('.page-tile')[k]); t.click(); await sl(30);
        const r = $$('.color-page .r'); ok(r.length >= 5, PAGE_IDS[i] + ' per mažai sričių ' + r.length); press($$('.swatch')[2]); r.forEach(press);
        ok(r.every(n => n.getAttribute(n.classList.contains('rs') ? 'stroke' : 'fill') === $$('.swatch')[2].dataset.c), PAGE_IDS[i] + ' nenuspalvinta');
        // raštuoti dažai: vaivorykštė, auksas, žvaigždutės…
        if (i % 6 === 0) for (const f of $$('.swatch.fx-sw')) { press(f); press(r[0]); const v = r[0].getAttribute(r[0].classList.contains('rs') ? 'stroke' : 'fill'); ok(/^url\(#fx-/.test(v) && $(v.slice(4, -1), $('.color-page')), 'raštas nenuspalvina ' + v); }
        if (i % 8 === 0) { press($('.tool.save')); await sl(500); }
        press($('.btn.home')); await sl(40); if (i === 0) ok(((await S.mediaGet('color:' + PAGE_IDS[0])) || []).filter(Boolean).length > 5, 'spalvinimas neišsaugotas');
      }
      // senas darbelis be mažos nuotraukos: ji sukuriama atvertus galeriją; daug darbelių – įkeliami tik matomi
      const k0 = document.createElement('canvas'); k0.width = 1600; k0.height = 1000; k0.getContext('2d').fillRect(100, 100, 900, 600); const png = await new Promise(r => k0.toBlob(r, 'image/png'));
      for (let i = 0; i < 80; i++) await S.mediaPut('draw:' + (1000 + i), { blob: png }); await S.mediaPut('draw:9999999999999', { blob: png });
      menu(3); const n = (await S.mediaKeys()).filter(k => /^draw:/.test(k)).length; ok(n > 85 && await until(() => $$('.gallery .page-tile').length === n, 5000), `galerijoje ${$$('.gallery .page-tile').length} iš ${n}`);
      ok(await until(() => $('.gallery .page-tile img'), 5000), 'galerija neįkelia paveikslėlių'); await sl(900); const old = await S.mediaGet('draw:9999999999999'); ok(old.thumb?.size > 100 && old.thumb.size < 40000, 'senam darbeliui nesukurta maža nuotrauka'); ok($$('.gallery img').length < n, 'įkelti visi darbeliai iškart');
      const fresh = await S.mediaGet((await S.mediaKeys()).filter(k => /^draw:1[5-9]\d{11}$/.test(k)).at(-1)); ok(fresh?.blob.type === 'image/webp' && fresh.thumb?.type === 'image/webp', 'naujas darbelis ne WebP');
      $('.gallery .page-tile').click(); await sl(60); press($('.viewer .del')); await sl(60); ok($('.viewer .del.sure'), 'trina neperklausęs'); press($('.viewer .del')); await until(() => $$('.gallery .page-tile').length === n - 1, 5000); ok($$('.gallery .page-tile').length === n - 1, 'neištrinta');
    });
    for (const k of await S.mediaKeys()) if (/^(draw|draft|color):/.test(k) && !had.has(k)) await S.mediaDel(k);
    return { bad };
  };

  // ---- 1.12.0: kelionė po Lietuvą, elgesio kodeksas, vanduo ----
  // Kiekvienoje vietoje 4 kelionės: bronzinis, sidabrinis, auksinis antspaudas ir mišrios užduotys. part iš parts – kad būtų galima leisti lygiagrečiai
  window.__traveltest = async (part = 0, parts = 1) => {
    const bad = [], ok = (c, t) => { if (!c) bad.push(t); }, S = __dm.store, st = S.getState(), mod = await import('/js/games/trace-data.js'), P = await (await fetch('data/travel.json')).json(); await __dm.extra;
    let rounds = 0; const saved = JSON.stringify([st.travel, st.stars]);
    const mine = P.filter((_, i) => i % parts === part);
    await errorsOf(bad, async () => {
      st.travel = null; world('travel'); ok(await until(() => $$('.tv-pin').length === 12), 'žemėlapyje ne 12 vietų'); await sl(80);
      const box = $('.tv-map').getBoundingClientRect(); for (const n of $$('.tv-pin b')) { const q = n.getBoundingClientRect(); ok(q.left >= 0 && q.right <= innerWidth && q.bottom <= innerHeight && q.top > box.top, 'pavadinimas už krašto ' + n.textContent); }
      press($$('.tv-car')[3]); await sl(30); ok(st.travel.by === '🎈' && $('.tv-vehicle').textContent === '🎈', 'transportas nepasikeitė');
      for (const p of mine) for (let v = 0; v < 4; v++) {
        const id = `${p.id}${v}`; __dm.own.travel(); await until(() => $$('.tv-pin').length === 12); await sl(30);
        ok($(`.tv-pin[data-id="${p.id}"]`).classList.contains(['new', 'bronze', 'silver', 'gold'][v]), id + ' ne tas antspaudas žemėlapyje');
        press($(`.tv-pin[data-id="${p.id}"]`)); if (!await until(() => $('.tv-story'))) { bad.push(id + ' nenuvažiavo'); continue; }
        ok(st.travel.at === p.id, id + ' neįsiminta, kur esame');
        for (let i = 0; i < 3; i++) { await sl(30); const t = $('.story-text'); ok(t.textContent === p.s[i][0], `${id}:${i} kitas tekstas`); ok(t.scrollHeight <= t.clientHeight + 2, `${id}:${i} netelpa tekstas`); ok($$('.tv-extra').length === (p.s[i][2] || []).length, `${id}:${i} lipdukai`); press($('.story-acts .next')); await sl(30); }
        const stars = st.stars.travel || 0, seen = new Set(); if (!await until(() => $('.game-screen'))) { bad.push(id + ' neprasidėjo užduotys'); continue; }
        if (!await solveRound(mod, () => { const c = $('.quiz-q span'); if (c) seen.add(c.textContent); const q = $('.quiz-q'); if (q && q.scrollWidth > q.clientWidth + 2) bad.push(id + ' netelpa klausimas'); return $('.overlay.reward .next'); })) { bad.push(id + ' nesibaigė'); continue; }
        rounds++; ok(p.q.filter(q => seen.has(q[1])).length === 2 && p.q.filter(q => seen.has(q[1])).every(q => v > 2 || q[0] === v + 1), id + ' ne to lygio klausimai'); ok(st.stars.travel > stars, id + ' be žvaigždučių');
        press($('.overlay.reward .next')); ok(await until(() => $(`.tv-stamp[data-id="${p.id}"].hit`)), id + ' antspaudas neuždėtas'); ok(st.travel.s[p.id] === v + 1, id + ' neįskaityta'); await sl(40);
      }
      // pasas ir diplomai
      const last = P[part], all = n => Object.fromEntries(P.map(p => [p.id, n]));
      for (const [n, gold] of [[1, false], [3, true]]) {
        st.travel = { at: last.id, by: '🚗', s: { ...all(n), [last.id]: n - 1 }, all: gold }; __dm.own.travel(); await until(() => $$('.tv-pin').length === 12); press($(`.tv-pin[data-id="${last.id}"]`)); await until(() => $('.tv-story')); for (let i = 0; i < 3; i++) { await sl(40); press($('.story-acts .next')); }
        await until(() => $('.game-screen')); await solveRound(mod, () => $('.overlay.reward .next')); press($('.overlay.reward .next'));
        ok(await until(() => $('.overlay.tv-diploma')), 'nėra diplomo ' + n); ok($('.tv-diploma')?.classList.contains('gold') === gold || !!$('.tv-diploma.gold') === gold, 'ne tas diplomas ' + n); press($('.tv-diploma .next')); await sl(60); __dm.app.passport(); await sl(60); ok($('.tv-dip-btn'), 'diplomo nebegalima pasižiūrėti');
      }
      st.travel = { at: 'kaunas', by: '🚗', s: { kaunas: 1 } }; __dm.app.passport(); await sl(60); const e = $('.tv-stamp.none'); press(e); await sl(40); ok(e.classList.contains('sel') && $('.tv-stamps'), 'pirmas paspaudimas turi tik pažymėti'); press(e); ok(await until(() => $('.tv-story')), 'iš paso nenukeliauja');
      press($('.btn.home')); ok(await until(() => $('.tv-map')), 'iš pasakojimo negrįžta į žemėlapį'); press($('.btn.home')); ok(await until(() => $('.world-grid')), 'iš žemėlapio negrįžta į pradžią');
    });
    [st.travel, st.stars] = JSON.parse(saved); S.save();
    return { places: mine.map(p => p.id), rounds, bad };
  };
  window.__lifetest = async () => {
    const bad = [], ok = (c, t) => { if (!c) bad.push(t); }, S = __dm.store, st = S.getState(), saved = JSON.stringify([st.best, st.water, st.missions, st.unlocked, st.levels]); await __dm.extra;
    const all = { ...await (await fetch('data/phrases-extra.json')).json(), ...await (await fetch('data/phrases-more.json')).json() }; const mute = Object.keys(all).filter(k => !__dm.audio.hasVoice(k)); if (mute.length) bad.push(`be balso ${mute.length}: ${mute.slice(0, 8)}`);
    await errorsOf(bad, async () => {
      // pradžios langas: visos skiltys telpa, pavadinimai nenukirsti
      __dm.hub(); await sl(1600); const g = $('.world-grid').getBoundingClientRect(), tiles = $$('.world-tile'); ok(tiles.length === 25, 'skilčių ' + tiles.length);
      for (const t of tiles) { const q = t.getBoundingClientRect(), n = $('.wt-title', t); ok(q.bottom <= innerHeight && q.right <= innerWidth && q.top >= g.top - 2, t.dataset.world + ' už krašto'); ok(n.scrollWidth <= t.clientWidth + 1, t.dataset.world + ' netelpa pavadinimas'); }
      // kodeksas
      const games = ['mandagumas', 'saugiai', 'kodeksas'], open = async w => { world(w); await sl(40); press($('.game-tile.extra')); await sl(60); };
      games.forEach(x => delete st.best['qz_' + x]); delete st.codeDone; await open('manners'); ok($$('.cod-rule').length === 15 && $$('.cod-rule.locked').length === 15, 'kodekse turi būti 15 užrakintų taisyklių');
      const r = $('.cod-rule[data-rule="saugiai:1"]'); press(r); await sl(40); ok(r.classList.contains('sel') && $('.cod-sheet'), 'užrakinta taisyklė atsidarė iškart'); press(r); await sl(60); ok($('.level-row') && $('.world-title').textContent === 'Saugiai elkis', 'taisyklė neveda į lygius');
      st.best.qz_saugiai = { 1: 1, 2: 3 }; await open('manners'); ok($$('.cod-rule:not(.locked)').length === 2, 'įveiktas lygis neatrakina taisyklės'); ok(!$('.cod-sign'), 'pasirašyta per anksti');
      games.forEach(x => (st.best['qz_' + x] = { 1: 3, 2: 3, 3: 3, 4: 3, 5: 3 })); await open('manners'); ok(!$$('.cod-rule.locked').length && $('.cod-sign'), 'visas kodeksas nepasirašytas'); for (const n of $$('.cod-rule')) { ok($('b', n).getBoundingClientRect().height <= n.clientHeight + 1, 'netelpa taisyklė ' + n.dataset.rule); ok(__dm.audio.hasVoice('cod:' + n.dataset.rule), 'nėra balso ' + n.dataset.rule); }
      press($('.btn.home')); await sl(40); ok($('.game-tile.extra'), 'iš kodekso negrįžta į skiltį');
      // vanduo: 6 stiklinės, kitą dieną – iš naujo
      st.water = null; await open('health'); ok($$('.wat-cup').length === 6 && !$('.wat-cup.empty'), 'pradžioje turi būti 6 pilnos stiklinės');
      for (let i = 1; i <= 6; i++) { press($$('.wat-cup:not(.empty)').at(-1)); await sl(40); ok(st.water.cups === i && $$('.wat-cup.empty').length === i, 'stiklinė neišgerta ' + i); } ok(st.water.grown === 1 && $('.wat-head'), 'gėlė nepražydo');
      press($$('.wat-cup')[0]); await sl(30); ok(st.water.cups === 6, 'galima gerti daugiau nei 6'); st.water.day = '2026-01-01'; await open('health'); ok(st.water.cups === 0 && st.water.grown === 1, 'kitą dieną neprasideda iš naujo');
      // misijos: naujos rūšys skaičiuojamos
      const M = await import('/js/missions.js'); st.missions = { week: M.monday(), list: [{ k: 'manners', n: 6, have: 0 }, { k: 'health', n: 10, have: 0 }, { k: 'travel', n: 1, have: 0 }], claimed: false, round: 0 };
      S.emit('round', { game: 'qz_saugiai', tasks: 6, stars: 3 }); S.emit('round', { game: 'sugar', tasks: 5, stars: 3 }); S.emit('travel'); ok(st.missions.list.map(x => x.have).join() === '6,5,1', 'misijos ' + st.missions.list.map(x => x.have)); for (const k of ['manners', 'health', 'travel']) { __dm.app.go(M.KINDS[k].go); await sl(80); ok($(`.theme-${k}`), 'misija neveda į ' + k); }
      // klausimų scenos: visi paveikslėliai egzistuoja; Gražu / Negražu – visada ta pačia tvarka
      const Q = await (await fetch('data/quiz.json')).json(), { pic } = await import('/js/art.js'); let n = 0;
      for (const t of [...games, 'sveikuolis', 'organizmas']) for (const l of Q[t]) for (const q of l) { ok(q.a.length === (t === 'kodeksas' ? 2 : 3), 'atsakymų ' + q.q); ok(q.s?.length, 'be scenos ' + q.q); for (const s of [...(q.s || []), ...q.a.map(a => a[0])]) { n++; const e = pic(s); ok(!/^[a-z]/i.test(e.textContent.trim()), 'nėra paveikslėlio ' + s); } }
      ok(n > 500, 'paveikslėlių ' + n); S.setLevel('qz_kodeksas', 1); for (let i = 0; i < 3; i++) { __dm.open('qz_kodeksas'); await until(() => $$('.quiz-a').length === 2); ok($$('.quiz-a')[0].textContent.includes('Gražu'), 'sukeista tvarka'); press($('.btn.home')); await sl(60); }
      const H = await import('/js/games/health.js'); for (const f of Object.keys(H.FOOD)) ok(__dm.audio.hasVoice('hf:' + f), 'nėra balso hf:' + f); for (const k in H.SUGAR) ok(H.FOOD[k] && __dm.audio.hasVoice('sg:' + H.SUGAR[k]), 'cukrus ' + k);
    });
    [st.best, st.water, st.missions, st.unlocked, st.levels] = JSON.parse(saved); S.save();
    return { bad };
  };

  // ---- 1.13.0: Lietuvos miestai, mano kūnas, enciklopedija ----
  const hits = (n, t, bad) => { const q = n.getBoundingClientRect(), at = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); if (at?.closest('button') !== n) bad.push(t + ' uždengta (' + (at?.closest('button')?.dataset.p || at?.closest('button')?.dataset.id || at?.className) + ')'); };
  const fits = (n, t, bad) => { if (n.scrollWidth > n.clientWidth + 2 || n.scrollHeight > n.clientHeight + 2) bad.push(t + ' netelpa'); };
  window.__worldtest = async (part = 0) => {
    const bad = [], ok = (c, t) => { if (!c) bad.push(t); }, S = __dm.store, st = S.getState(), mute = new Set(), voice = id => { if (!__dm.audio.hasVoice(id)) mute.add(id); }, saved = JSON.stringify([st.travel, st.body, st.facts, st.missions, st.stars, st.unlocked, st.levels]); await __dm.extra;
    await errorsOf(bad, async () => {
      if (part === 0) {                                                       // miestų žemėlapis ir kūno rentgenas
        const C = await import('/js/games/cities.js'); st.travel = { at: 'kaunas', by: '🚗', s: { kaunas: 2 } };
        __dm.own.travel(); await until(() => $('.towns')); hits($('.towns'), 'miestų mygtukas', bad); press($('.towns')); ok(await until(() => $$('.ct-town').length === C.CITY_IDS.length), 'žemėlapyje ne visi miestai'); await sl(80);
        const names = $$('.ct-town b').map(b => [b.textContent, b.getBoundingClientRect()]);
        names.forEach(([n, q], i) => { ok(q.left >= 0 && q.right <= innerWidth && q.bottom <= innerHeight, 'miesto pavadinimas už krašto ' + n); names.slice(i + 1).forEach(([m, p]) => ok(q.right <= p.left + 1 || p.right <= q.left + 1 || q.bottom <= p.top + 3 || p.bottom <= q.top + 3, `persidengia ${n} ir ${m}`)); });
        for (const id of C.CITY_IDS) { const b = $(`.ct-town[data-id="${id}"]`); hits(b, id, bad); press(b); await sl(20); ok($('.ct-card.on b').textContent === C.CITIES[id][0] && $('.ct-card .tv-dot').firstElementChild, 'kortelė ' + id); ['n', 'q', 'f'].forEach(k => voice(`ct:${k}:${id}`)); }
        ok(Object.keys(st.travel.c).length === C.CITY_IDS.length && st.travel.s.kaunas === 2, 'miestai neįsiminti'); { const q = $('.ct-play').getBoundingClientRect(); ok(q.bottom <= innerHeight, 'mygtukas „Žaisti“ už krašto'); }
        press($('.ct-play')); ok(await until(() => $('.level-row')), 'nėra lygių'); press($('.btn.home')); ok(await until(() => $('.tv-map')), 'iš lygių negrįžta į žemėlapį');
        for (const k of ['n', 's', 'e', 'w']) { voice('ct:dir:' + k); voice('ct:dir:ok' + k); }
        // kiekviena kūno dalis tikrai paliečiama ten, kur nupiešta
        const B = await import('/js/games/body.js'), A = await import('/js/body-art.js');
        for (const [g, lv] of [['parts', [1, 2, 3, 4, 5]], ['organs', [1, 2]]]) for (const l of lv) {
          S.setLevel(g, l); const seen = new Set();
          for (let r = 0; r < 14; r++) { __dm.hub(); __dm.open(g); if (!await until(() => $('.bz.want'))) { bad.push(g + l + ' nėra vietų'); break; } await sl(25); for (const z of $$('.bz.want')) { hits(z, `${g}${l} ${z.dataset.p}`, bad); const q = z.getBoundingClientRect(); ok(Math.min(q.width, q.height) >= 34, `${g}${l} ${z.dataset.p} per maža ${Math.round(q.width)}`); } seen.add($('.bz.want').dataset.p); }
          ok(seen.size >= 4, g + l + ' per mažai skirtingų ' + seen.size);
        }
        for (const id of Object.keys(B.PART_NAMES)) { voice('bp:n:' + id); voice('bp:q:' + id); } for (const id of Object.keys(A.ORGANS)) ['n', 'q', 'f', 'w'].forEach(k => voice(`bo:${k}:${id}`)); for (const id of Object.keys(A.EXTRA)) voice('bo:n:' + id);
        for (const id of A.SYSTEM_IDS) ['n', 'q', 'f', 'w', 'd', 'hint'].forEach(k => voice(`bs:${k}:${id}`)); for (const [id] of B.EXPERIMENTS) ['', ':a', ':b', ':f'].forEach(k => voice(`bx:${id}${k}`)); for (let i = 0; i < 7; i++) voice('bo:go:' + i);
        // rentgenas
        st.body = null; const X = await import('/js/body.js'); world('body'); await sl(60); ok($$('.game-tile').length === 5, 'kūno skiltyje ne 5 plytelės'); press($('.game-tile.extra')); await until(() => $('.bd-layer'));
        for (const l of X.LAYERS) { const b = $(`.bd-layer[data-l="${l}"]`); fits(b, 'sluoksnis ' + l, bad); press(b); await sl(30); ok($('.bd-mid .bd-fig svg') && b.classList.contains('cur') && b.classList.contains('seen'), 'sluoksnis ' + l); for (const z of $$('.bz.tip')) { press(z); await sl(15); ok($('.bd-card.organ.on b').textContent === A.ORGANS[z.dataset.p].name, l + ' organas ' + z.dataset.p); } }
        ok(X.bodySeen() === X.LAYERS.length, 'sluoksniai neįsiminti'); press($('.btn.home')); ok(await until(() => $('.game-tile.extra')), 'iš rentgeno negrįžta'); ok($('.game-tile.extra').textContent.includes('9 / 9'), 'neskaičiuojami sluoksniai');
      } else {                                                               // enciklopedija: 1–6 dalys, po 2 temas
        const E = await import('/js/encyc.js'), list = await E.loadFacts(), { pic } = await import('/js/art.js'), M = await import('/js/missions.js'), N = list.reduce((a, t) => a + t.facts.length, 0); ok(N === 120, 'faktų ' + N);
        st.facts = null; st.missions = { week: M.monday(), list: [{ k: 'facts', n: 5, have: 0 }, { k: 'body', n: 6, have: 0 }], claimed: false, round: 0 };
        const mod = await import('/js/games/trace-data.js'), days = new Set(); for (let i = 0; i < 120; i++) days.add(E.dayFact(list, new Date(2027, 0, 1 + i, 9)).join()); ok(days.size === 120, 'dienos faktai kartojasi ' + days.size);
        __dm.own.encyc(); ok(await until(() => $$('.ec-topic').length === 12), 'ne 12 temų'); await sl(500); for (const b of $$('.ec-topic, .ec-day')) { fits(b, 'tema ' + (b.dataset.t || 'diena'), bad); const q = b.getBoundingClientRect(); ok(q.bottom <= innerHeight, 'tema už krašto'); }
        press($('.ec-day')); ok(await until(() => $('.ec-main')), 'dienos faktas neatsivertė'); ok(E.factsRead() === 1, 'dienos faktas neįskaitytas'); press($('.btn.home')); await until(() => $('.ec-grid')); st.facts = null;
        const mine = list.filter((_, i) => i % 6 === part - 1);
        for (const t of mine) {
          voice('ec:t:' + t.id); __dm.own.encyc(); await until(() => $$('.ec-topic').length === 12); press($(`.ec-topic[data-t="${t.id}"]`)); if (!await until(() => $('.ec-main'))) { bad.push(t.id + ' neatsivertė'); continue; }
          for (let i = 0; i < 10; i++) {
            await sl(15); const f = t.facts[i], id = `${t.id}:${i}`; ok($('.ec-text h3').textContent === f.t && $('.ec-text p').textContent === f.f, id + ' kitas tekstas'); fits($('.ec-text'), id, bad); { const p = $('.ec-text p').getBoundingClientRect(), m = $('.ec-text .mascot').getBoundingClientRect(); ok(p.bottom <= m.top + m.height * .45, id + ' tekstas lenda ant vedlio'); }
            ok($('.ec-pic svg') || !/^[a-z]/i.test($('.ec-pic').textContent.trim()), id + ' nėra paveikslėlio ' + f.p); ok(!/^[a-z]/i.test(pic(f.p).textContent.trim()), id + ' nėra mažo paveikslėlio'); ['f', 'q'].forEach(k => voice(`ec:${k}:${id}`)); voice('qa:' + f.t);
            if (i === 3) { ok(!$('.ec-ask.ready'), 'klausimai per anksti'); press($('.ec-ask')); await sl(20); ok($('.ec-main'), 'užrakinti klausimai atsidarė'); } if (i === 4) ok($('.ec-ask.ready'), 'klausimai neatsirakino');
            if (i < 9) { press($('.ec-next')); await sl(265); }                       // mygtukas nepriima dvigubo palietimo (250 ms)
          }
          ok(st.facts.r[t.id].length === 10, t.id + ' neperskaityta');
          press($('.ec-ask')); if (!await until(() => $('.game-screen'))) { bad.push(t.id + ' neprasidėjo klausimai'); continue; }
          const q = new Set(); if (!await solveRound(mod, () => { const c = $('.quiz-q:not(.fact) span'); if (c) q.add(c.textContent); const k = $('.quiz-q'); if (k && k.scrollWidth > k.clientWidth + 2) bad.push(t.id + ' netelpa klausimas'); for (const a of $$('.quiz-a span')) if (a.getBoundingClientRect().width > a.closest('.choice').getBoundingClientRect().width) bad.push(t.id + ' netelpa atsakymas ' + a.textContent); return $('.overlay.reward .next'); })) { bad.push(t.id + ' klausimai nesibaigė'); continue; }
          ok(q.size === 5 && [...q].every(x => t.facts.some(f => f.q === x)), t.id + ' klausimai ' + q.size); press($('.overlay.reward .next')); ok(await until(() => $('.ec-grid .ec-topic')), t.id + ' negrįžo į temas'); ok(st.facts.m[t.id] >= 1 && $(`.ec-topic[data-t="${t.id}"] .ec-medal`), t.id + ' be medalio');
        }
        ok(E.factsRead() === mine.length * 10 && $('.world-top .pill').textContent.includes(mine.length * 10 + ' / 120'), 'ne viskas perskaityta ' + E.factsRead()); ok(st.missions.list[0].have === 5, 'misija neskaičiuoja puslapių'); S.emit('round', { game: 'parts', tasks: 6, stars: 3 }); ok(st.missions.list[1].have === 6, 'kūno misija neskaičiuojama');
        for (const k of ['facts', 'body']) { voice('mis:k:' + k); __dm.app.go(M.KINDS[k].go); await sl(80); ok($(k === 'facts' ? '.theme-encyc' : '.theme-body'), 'misija neveda į ' + k); }
        __dm.own.encyc(); await sl(60); press($('.btn.home')); ok(await until(() => $('.world-grid')), 'iš enciklopedijos negrįžta į pradžią');
      }
    });
    [st.travel, st.body, st.facts, st.missions, st.stars, st.unlocked, st.levels] = JSON.parse(saved); S.save();
    if (mute.size) bad.push(`be balso ${mute.size}: ${[...mute].slice(0, 6)}`);
    return { part, bad: [...new Set(bad)] };
  };

  // ---- 1.7.0: namelis, muzikos studija, šeimos klausimai, išmanus kartojimas ir ataskaita ----
  const near = async (fn, ms = 6000) => !!(await until(fn, ms));
  window.__hometest = async () => {
    const bad = [], ok = (c, t) => { if (!c) bad.push(t); }, S = __dm.store, st = S.getState(), saved = JSON.stringify([st.home, st.spent, st.stars]); await __dm.extra;
    const { CATALOG, HOME_PHRASES, NEED } = await import('/js/home.js'); HOME_PHRASES.filter(x => !__dm.audio.hasVoice(x)).forEach(x => bad.push('nėra balso ' + x));
    const { HOUSES } = await import('/js/home-art.js'), allItems = Object.values(CATALOG), first = HOUSES[0], items = allItems.filter(x => x.cat === 'special' ? first.special.includes(x.id) : !x.id.startsWith('w-')), card = id => $(`.shop-card[data-id="${id}"]`), tab = c => press($(`.shop-tab[data-cat="${c}"]`));
    const tapOn = n => { const q = n.getBoundingClientRect(); ev(n, 'pointerdown', q.left + 5, q.top + 5); ev(n, 'pointerup', q.left + 5, q.top + 5); };
    const buy = async it => {
      const p0 = S.purse(); tab(it.cat); press(card(it.id));
      const o = $('.overlay.pay:not(.x)'); if (!o) return ok(false, it.id + ': nėra mokėjimo');
      // mygtukai 250 ms saugosi dvigubo palietimo, todėl tarp paspaudimų būtina pauzė
      const hit = async n => { press(n); await sl(26); }, sum = () => Number($('.pay-sum', o).textContent), add = v => hit($(`.coin-add[data-v="${v}"]`, o));
      const yes = $('.next', o); await hit(yes); ok(S.purse() === p0, it.id + ': parduota nesumokėjus');
      for (let i = 0; i < 60 && sum() <= it.price; i++) { const r = it.price - sum(); await add([10, 5, 1].find(v => v <= Math.max(1, r) && $(`.coin-add[data-v="${v}"]`, o))); }
      await hit(yes); ok(S.purse() === p0, it.id + ': paimta per daug'); await hit($$('.coin-in', o).at(-1));
      ok(sum() === it.price, `${it.id}: suma ${sum()} iš ${it.price}`); $$('.coin-in', o).forEach(press); ok(sum() === 0, 'žvaigždutės negrąžinamos');
      for (let i = 0; i < 60 && sum() < it.price; i++) { const r = it.price - sum(); await add([10, 5, 1].find(v => v <= r && $(`.coin-add[data-v="${v}"]`, o))); }
      o.classList.add('x'); press(yes); ok(S.purse() === p0 - it.price, `${it.id}: nurašyta ${p0 - S.purse()}`); await sl(40);
    };
    try {
      await errorsOf(bad, async () => {
        st.home = null; st.spent = 0; st.stars = { test: 4 }; __dm.hub(); ok(allItems.every(x => x.price <= 50 && (x.price < 10 || x.price % 2 === 0)), 'kainos');
        ok($('.pill.stars b').textContent === '4', 'pradžioje ne tiek žvaigždučių'); press($('.pill.stars')); await sl(30); ok($('.town-map'), 'žvaigždutės neatidaro miestelio'); press($('.lot[data-id="home"]')); await sl(30); ok($('.room'), 'miestelis neatidaro namelio');
        ok($$('.ri').length === 1, 'pradžioje turi būti tik kilimėlis'); press(card('sofa')); ok(!$('.overlay.pay') && st.home.goal === 'sofa' && /4 \/ 30/.test($('.dream').textContent), 'svajonė neįsiminta');
        press($('.btn.home')); await sl(30); ok($('.house-btn .dream') && /4 \/ 30/.test($('.house-btn').textContent), 'svajonė nerodoma pradžioje');
        st.stars.test = 2400; __dm.hub(); ok($('.house-btn .dream.ready'), 'nerodo, kad svajonei užtenka'); press($('.house-btn')); await sl(30); ok($('.shop-tab.on').dataset.cat === 'furniture', 'neatidarė svajonės skyriaus');
        for (const it of items.filter(x => !st.home.own.includes(x.id) && x.cat !== 'food')) await buy(it);
        ok(!st.home.goal, 'svajonė neišsivalė'); ok(items.filter(x => x.cat !== 'food').every(x => st.home.own.includes(x.id)), 'ne visi daiktai nupirkti');
        ok($$('.ri').length === Object.keys(st.home.at).length && $$('.ri').length > 20, 'kambaryje daiktų ' + $$('.ri').length);
        for (const n of $$('.ri')) { tapOn(n); await sl(15); } if ($('.ri-me').classList.contains('sleepy')) tapOn($('.ri-me'));
        const sofa = $('.ri[data-id="sofa"]'), q = sofa.getBoundingClientRect(), old = sofa.style.left; ev(sofa, 'pointerdown', q.left + 9, q.top + 9); ev(sofa, 'pointermove', q.left + 109, q.top - 300); ev(sofa, 'pointerup');
        ok(sofa.style.left !== old && parseFloat(sofa.style.top) >= 66, `sofa ${old} ${sofa.style.left} ${sofa.style.top}`); ok(st.home.at.sofa[0] === Math.round(parseFloat(sofa.style.left) * 10) / 10, 'vieta neįsiminta');
        const c = $('.ri[data-id="clock"]'), q2 = c.getBoundingClientRect(); ev(c, 'pointerdown', q2.left + 5, q2.top + 5); ev(c, 'pointermove', q2.left + 9, q2.top + 900); ev(c, 'pointerup'); ok(parseFloat(c.style.top) <= 62, 'laikrodis nukrito ant grindų');
        tab('furniture'); press(card('sofa')); ok(!$('.ri[data-id="sofa"]'), 'sofa nepasidėjo į sandėlį'); press(card('sofa')); ok($('.ri[data-id="sofa"]'), 'sofa negrįžo');
        tab('hats'); press(card('crown')); if (!st.home.hat) press(card('crown')); ok(st.home.hat === 'crown' && $('.ri-me .hat, .ri-me [data-hat]') || $('.ri-me').innerHTML.length > 100, 'karūna'); const hat = $('.ri-me').innerHTML; press(card('crown')); ok(!st.home.hat && $('.ri-me').innerHTML !== hat, 'kepurė nenusiima');
        st.home.food = { t: Date.now(), v: 0 }; const f = items.filter(x => x.cat === 'food'); for (let i = 0; i < 6 && st.home.food.v < 5; i++) { await buy(f[i]); await sl(250); }
        ok(st.home.food.v === 5, 'nepasisotino ' + st.home.food.v); const p = S.purse(); tab('food'); press(card(f[0].id)); ok(!$('.overlay.pay:not(.x)') && S.purse() === p, 'maitina sotų');
        st.home.food.t = Date.now() - 86400000 * 9; __dm.hub(); __dm.home('food'); await sl(20); ok($$('.hearts .on').length < 5, 'neišalksta');
        // kraustymasis: per visus namelius ir atgal, kiekviename savos sienos ir ypatingi daiktai; tėvų nustatytas laikas
        const lots = allItems.filter(x => ['furniture', 'decor', 'toys'].includes(x.cat) && x.id !== 'rug').slice(0, NEED).map(x => x.id), been = [st.home.house];
        ok(HOUSES.every(x => x.special.every(id => CATALOG[id]?.cat === 'special') && CATALOG[x.wall]), 'namelių daiktai'); ok(allItems.filter(x => x.cat === 'special').every(x => HOUSES.filter(y => y.special.includes(x.id)).length === 1), 'daiktas ne viename namelyje');
        for (let i = 0; i < 9; i++) {
          __dm.hub(); ok($('.house-move'), 'pradžioje nėra sunkvežimio'); press($('.house-btn')); await sl(40); ok($('.shop-tab.on').dataset.cat === 'move' && $$('.past-card').length === i, `nuotraukų ${$$('.past-card').length} iš ${i}`);
          press($('.move-card')); await sl(40); const o = $('.overlay.move'), opts = $$('.move-house', o); ok(opts.length === 3 && !opts.some(b => b.dataset.id === st.home.house), 'pasirinkimai'); if (i < 5) ok(!opts.some(b => been.includes(b.dataset.id)), 'siūlo jau buvusį namelį');
          const to = opts[0].dataset.id, hats = st.home.own.filter(id => CATALOG[id].cat === 'hats').length, purse = S.purse(); press(opts[0]); o.remove(); ok(await until(() => st.home.house === to && $$('.ri').length === 1, 4000), 'neatsikraustė į ' + to); been.push(to); await sl(30);
          ok(st.home.own.filter(id => CATALOG[id].cat === 'hats').length === hats && S.purse() === purse, 'kepurės ar žvaigždutės dingo'); ok(!$('.house-move') && st.home.at.rug && Object.keys(st.home.at).length === 1, 'namelis netuščias');
          tab('special'); const sp = HOUSES.find(x => x.id === to).special; ok($$('.shop-card').map(c => c.dataset.id).join() === sp.join(), to + ' ypatingi daiktai'); tab('walls'); ok($$('.shop-card').filter(c => c.dataset.id.startsWith('w-')).length === (to === 'first' ? 0 : 1), to + ' sienos');
          tab('move'); press($('.move-card')); ok(!$('.overlay.move'), 'kraustosi neįrengęs'); if (i < 2) for (const id of sp) { await sl(30); await buy(CATALOG[id]); }
          st.home.own.push(...lots.slice(1)); if (i > 1) { __dm.hub(); ok(!$('.house-move'), 'kraustosi turėdamas ' + (lots.length - 1)); } st.home.own.push(lots[0]); lots.forEach(id => { st.home.at[id] = [50, 80]; });
        }
        ok(new Set(been).size === HOUSES.length, 'aplankyti ne visi nameliai ' + been); __dm.home('move'); await sl(40); $('.past-card').click(); await sl(40); ok($('.overlay.house-photo .room.mini .ri'), 'neatsidaro nuotrauka'); $('.overlay.house-photo').remove();
        st.settings.homeDays = 7; st.home.since = S.dayAgo(6); __dm.home(); await sl(700); ok(!$('.overlay.move'), 'kraustosi per anksti'); st.home.since = S.dayAgo(7); __dm.home(); ok(await until(() => $('.overlay.move'), 3000) && !$('.overlay.move .no'), 'nepasiūlė kraustytis praėjus savaitei'); $('.overlay.move')?.remove(); st.settings.homeDays = 0;
        const { MASCOTS } = await import('/js/mascots.js'); st.home.hat = 'wizard'; for (const m of MASCOTS) { st.settings.mascot = m.id; __dm.hub(); ok($('.hub-guide .mascot svg'), m.id + ' su kepure'); }
      });
    } finally { [st.home, st.spent, st.stars] = JSON.parse(saved); delete st.settings.mascot; S.save(); __dm.hub(); $$('.overlay').forEach(o => o.remove()); }
    return { items: items.length, bad };
  };

  // Lipdukų albumai: rinkimas, pasirinkimas, pakeliai, dovana, blizgantys, lobiai, senos pažangos perkėlimas
  window.__albumtest = async () => {
    const bad = [], ok = (c, t) => { if (!c) bad.push(t); }, S = __dm.store, st = S.getState(), saved = JSON.stringify([st.stickers, st.shiny, st.album, st.gifts, st.packs, st.stars, st.spent, st.treasures]); await __dm.extra;
    const D = await import('/js/data.js'), A = await import('/js/albums.js'), all = D.STICKERS.map((_, i) => i), hit = async n => { press(n); await sl(26); };
    A.ALBUM_PHRASES.filter(x => !__dm.audio.hasVoice(x)).forEach(x => bad.push('nėra balso ' + x)); ['animals', 'cars', 'tales', 'patterns', 'friends'].forEach(x => ok(__dm.audio.hasVoice('draw:c:' + x), 'nėra balso draw:c:' + x));
    try {
      await errorsOf(bad, async () => {
        ok(D.STICKERS.slice(0, 40).join('') === D.ALBUMS[0].items.join('') && D.albumRange(0)[39] === 39, 'pasikeitė senų lipdukų numeriai');
        Object.assign(st, { stickers: all.slice(0, 39), shiny: [], album: 0, gifts: [], packs: null, stars: { test: 100 }, spent: 0 });
        let g = S.giveSticker(); ok(g.sticker === 39 && g.isNew && g.albumDone && !g.shiny, 'paskutinis lipdukas ' + JSON.stringify(g)); ok(S.activeAlbum() === 1, 'neperėjo prie kito albumo');
        __dm.hub(); ok($('.album-btn.gift'), 'pradžioje nėra dovanos'); press($('.album-btn')); await sl(40); ok($$('.alb-cover').length === D.ALBUMS.length + 1, 'viršelių ' + $$('.alb-cover').length);
        const p0 = S.purse(); press($('.alb-cover.gift')); await sl(40); ok(S.purse() === p0 + A.GIFT && st.gifts.includes(0), 'dovana'); press($('.overlay.album-gift .next')); await sl(300); ok(!$('.alb-cover.gift'), 'dovana lieka');
        press($$('.alb-cover')[4]); await sl(40); ok($$('.sticker').length === 24 && !$('.alb-pack') && $('.alb-pick'), 'nepasirinkto albumo mygtukai'); await hit($('.alb-pick')); ok(S.activeAlbum() === 4 && $('.alb-pack'), 'albumas nepasirinktas');
        for (let i = 0; i < 3; i++) {
          const p = S.purse(), n = st.stickers.length; await hit($('.alb-pack')); const o = $('.overlay.pay'); ok(o, 'nėra mokėjimo už pakelį'); if (!o) break; await hit($('.coin-add[data-v="5"]', o)); await hit($('.next', o)); ok(S.purse() === p, 'parduota pigiau'); await hit($('.coin-add[data-v="5"]', o)); await hit($('.next', o)); await sl(30);
          ok(S.purse() === p - A.PACK.price && st.stickers.length === n + 3 && st.stickers.slice(-3).every(x => D.albumOf(x) === 4), 'pakelis ' + st.stickers.slice(-3)); o.remove(); const w = $('.overlay.pack'); ok($$('.sticker', w).length === 3, 'pakelyje'); await hit($('.next', w)); w.remove(); await sl(30); ok($$('.sticker.fresh').length === 3, 'nauji nepažymėti');
        }
        await hit($('.alb-pack')); ok($('.alb-pack.none') && !$('.overlay.pay'), 'daugiau kaip 3 pakeliai per dieną'); st.packs.day = '2026-01-01'; st.spent = S.totalStars(); __dm.album(); await sl(30); press($$('.alb-cover')[4]); await sl(30); await hit($('.alb-pack')); ok(!$('.overlay.pay'), 'pakelis be žvaigždučių');
        // kiekvienas albumas rodo savo lipdukus
        st.stickers = [...all]; st.gifts = D.ALBUMS.map((_, i) => i);
        for (let i = 0; i < D.ALBUMS.length; i++) { __dm.album(); await sl(30); press($$('.alb-cover')[i]); await sl(30); ok($$('.sticker.has').length === D.ALBUMS[i].items.length && $$('.sticker').every(n => n.firstChild), D.ALBUMS[i].id + ' lipdukai'); $$('.sticker').slice(0, 3).forEach(press); }
        g = S.giveSticker(); ok(g.shiny && g.isNew && st.shiny.length === 1, 'blizgantis'); for (let i = 1; i < all.length; i++) S.giveSticker(); ok(new Set(st.shiny).size === all.length, 'blizgančių ' + st.shiny.length); g = S.giveSticker(); ok(!g.isNew && D.STICKERS[g.sticker], 'kai surinkta viskas'); __dm.album(); await sl(30); ok($$('.alb-badge').length === D.ALBUMS.length, 'ženkleliai');
        st.treasures = D.TREASURES.map((_, i) => i); __dm.album(); await sl(30); press($('.alb-cover.gems')); await sl(30); for (const k of [1, 2]) { ok($$('.sticker.has').length === 16, 'lobiai'); await sl(270); press($$('.album-tab')[k]); await sl(30); } ok($$('.album-tab').length === 3 && $$('.sticker.has').length === 16, 'lobių puslapiai');
        // įprastas raundas duoda lipduką iš pasirinkto albumo
        Object.assign(st, { stickers: [], shiny: [], album: 2, gifts: [] }); const r = S.finishRound('count', 5, 0); ok(r.isNew && r.album === 2 && D.albumOf(r.sticker) === 2, 'raundo lipdukas ' + JSON.stringify(r));
      });
    } finally { [st.stickers, st.shiny, st.album, st.gifts, st.packs, st.stars, st.spent, st.treasures] = JSON.parse(saved); S.save(); __dm.hub(); $$('.overlay').forEach(o => o.remove()); }
    return { albums: D.ALBUMS.length, bad };
  };

  window.__studiotest = async () => {
    const bad = [], ok = (c, t) => { if (!c) bad.push(t); }, S = __dm.store, st = S.getState(), M = __dm.music, saved = JSON.stringify([st.song, st.settings.tune || null, st.settings.music]); await __dm.extra;
    const A = await import('/js/studio.js'), T = await import('/js/games/tunes.js'); [...A.STUDIO_PHRASES, ...T.TUNE_PHRASES].filter(x => !__dm.audio.hasVoice(x)).forEach(x => bad.push('nėra balso ' + x));
    __dm.audio.unlockAudio(); st.settings.music = true; M.setEnabled(true); M.setOwn(null); st.song = null; st.settings.tune = 'saule'; M.setTune('saule');
    const key = async (n, ms = 40) => { const k = $(`.pkey[data-n="${n}"]`); press(k); await sl(ms); ev(k, 'pointerup'); };
    const act = async a => { press($(`.st-btn[data-act="${a}"]`)); await sl(270); };
    const onErr = e => bad.push('JS: ' + (e.message || e.reason?.message || e.reason)); addEventListener('error', onErr); addEventListener('unhandledrejection', onErr);
    try {
      __dm.hub(); press($('.tune-btn')); await sl(40); ok($$('.mas-card').length === M.TRACKS.length + 1 && $('.own-new'), 'nėra kvietimo sukurti melodiją'); press($('.own-new')); await sl(40); ok($('.piano-keys'), 'kvietimas neatidarė pianino');
      __dm.own.studio(); await sl(30); press($$('.game-tile')[0]); await sl(40); ok(!M.playing(), 'studijoje groja fonas');
      for (const b of $$('.st-sounds .tool')) { press(b); await key('G4'); } press($$('.st-sounds .tool')[0]);
      await act('keep'); ok(!$('.overlay.band'), 'saugo tuščią'); await act('rec'); await key('C4'); await act('rec'); ok(!$('.st-btn.keep.ready'), 'priėmė per trumpą');
      await act('rec'); for (const n of ['C4', 'C4', 'G4', 'G4', 'A4', 'A4', 'G4', 'F4', 'F4', 'E4', 'E4', 'D4', 'D4', 'C4']) await key(n, 230); await act('rec'); ok($('.st-btn.keep.ready'), 'neįrašė');
      await act('play'); await sl(500); ok($('.st-roll').children.length > 0, 'neatkuria'); await act('keep'); const o = $('.overlay.band'); ok(o, 'nėra pritarimo lango'); if (!o) return { bad };
      for (const t of M.TUNES) { press($(`.band-card[data-id="${t.id}"]`, o)); ok(await near(() => M.playing() === M.OWN), 'pritarimas negroja ' + t.id); const d = (await M.prepare(M.OWN)).getChannelData(0); let p = 0, s = 0; for (const x of d) { p = Math.max(p, Math.abs(x)); s += x * x; } const r = Math.sqrt(s / d.length); ok(r > .06 && r < .13 && p < 1.61, `${t.id}: garsumas ${r} ${p}`); }
      press($('.next', o)); ok(st.song?.bars?.length >= 4 && st.settings.tune === M.OWN, 'melodija neišsaugota'); ok(st.song.bars.every(b => b.split(' ').length === 8), 'blogi taktai ' + JSON.stringify(st.song)); await sl(400);
      __dm.hub(); ok(await near(() => M.playing() === M.OWN), 'sava melodija negroja pradžioje'); press($('.tune-btn')); await sl(30); ok($$('.mas-card').length === M.TRACKS.length + 1 && $('.mas-card.cur').dataset.id === M.OWN && !$('.own-new'), 'savos melodijos nėra sąraše');
      const s = A.toSong(['C4', 'D4', 'E4', 'F4', 'G4'].map((n, i) => ({ n, t: i * 500, d: 400 }))); ok(s.bpm === 120 && s.bars.length === 4, 'toSong ' + JSON.stringify(s));
      __dm.own.studio(); await sl(30); press($$('.game-tile')[1]); await sl(30); ok($$('.pad').length === 8, 'būgnai'); $$('.pad').forEach(press); for (let i = 0; i < 3; i++) { press($('.st-btn.beat')); await sl(300); } ok($('.st-btn.beat').dataset.beat === '0', 'ritmas neišsijungia');
      ok(T.sameRhythm([[0, 1], [0, 2], [0, 1]], [0, 300, 900]) && !T.sameRhythm([[0, 1], [0, 2], [0, 1]], [0, 600, 900]), 'ritmo vertinimas');
      for (const id of T.SONG_IDS) ok(__dm.audio.phraseText('song:' + id), 'nėra dainos teksto ' + id);
    } catch (e) { bad.push('KLAIDA: ' + e.message + (e.stack || '').split('\n')[1]); }
    finally { removeEventListener('error', onErr); removeEventListener('unhandledrejection', onErr); [st.song, st.settings.tune, st.settings.music] = JSON.parse(saved); if (!st.settings.tune) delete st.settings.tune; M.setOwn(st.song); M.setTune(st.settings.tune); M.setEnabled(st.settings.music); S.save(); __dm.hub(); $$('.overlay').forEach(x => x.remove()); }
    return { bad };
  };

  // Augintinis: kiaušinis, išsiritimas, vardas, priežiūra, pirkiniai, augimas, sodas
  window.__pettest = async () => {
    const bad = [], ok = (c, t) => { if (!c) bad.push(t); }, S = __dm.store, st = S.getState(), saved = JSON.stringify([st.pet, st.pets, st.eggs, st.spent, st.stars, st.missions, st.pranks]); await __dm.extra;
    const P = await import('/js/pet.js'), A = await import('/js/pet-art.js');
    P.PET_PHRASES.filter(x => !__dm.audio.hasVoice(x)).forEach(x => bad.push('nėra balso ' + x));
    for (const k of A.PET_IDS) for (const c of [0, 1, 2]) for (const s of [1, 2, 3]) if (!/<svg/.test(A.petSVG(k, c, s, { hat: 'crown', neck: 'bell' })) || /undefined|NaN/.test(A.petSVG(k, c, s, { hat: 'crown', neck: 'bell' }) + A.eggSVG(k, c, s))) bad.push('blogas piešinys ' + k + c + s);
    const tab = c => press($(`.shop-tab[data-cat="${c}"]`)), card = id => $(`.shop-card[data-id="${id}"]`), busy = () => $('.pet-food, .pet-toy');
    const pay = async price => {
      const o = $('.overlay.pay:not(.x)'); if (!o) return ok(false, 'nėra mokėjimo ' + price);
      for (let i = 0, left = price; i < 60 && left > 0; i++) { const v = [10, 5, 1].find(v => v <= left && $(`.coin-add[data-v="${v}"]`, o)); press($(`.coin-add[data-v="${v}"]`, o)); left -= v; await sl(26); }
      o.classList.add('x'); press($('.next', o)); await sl(40);
    };
    const round = () => S.logRound('count', 5, 0, 3);
    try {
      await errorsOf(bad, async () => {
        st.pet = null; st.pets = []; st.eggs = null; st.spent = 0; st.stars = { test: 500 }; st.pranks = { seen: {}, bag: [] };
        const calm = () => { st.pet.mess = { d: S.today(), n: 9, r: 0, at: Date.now(), now: null }; };      // kad išdaigos netrukdytų kitiems tikrinimams
        round(); ok(!st.pet, 'augintinis atsirado pats'); S.takeNotes();
        __dm.hub(); ok(/Augintinis/.test($('.pet-btn').textContent), 'nėra mygtuko'); press($('.pet-btn')); await sl(30);
        const eggs = $$('.egg-card').map(b => b.dataset.kind); ok(eggs.length === 6 && new Set(eggs).size === 6, 'kiaušiniai ' + eggs);
        __dm.hub(); press($('.pet-btn')); await sl(30); ok(String($$('.egg-card').map(b => b.dataset.kind)) === String(eggs), 'kiaušiniai pasikeitė');
        press($('.egg-more')); await sl(40); const eggs2 = $$('.egg-card').map(b => b.dataset.kind); ok(eggs2.length === 6 && !eggs2.some(k => eggs.includes(k)), 'kiti kiaušiniai tie patys ' + eggs2); ok(!$('.nest-bar'), 'lizdai be augintinio');
        press($$('.egg-card')[1]); ok(st.pet.kind === eggs2[1] && !st.eggs, 'ne tas kiaušinis'); await until(() => $('.egg-warm'));
        press($('.pet-me')); await sl(60); ok(st.pet.stage === 0, 'išsirito per anksti'); press($('.egg-go')); await sl(20); ok($('.world-grid'), 'nenuvedė žaisti');
        for (let i = 0; i < 4; i++) { round(); const n = S.takeNotes().filter(x => /🥚/.test(x.html)); ok(n.length === 1 && !!n[0].say === (i === 3), 'kiaušinio žinutė ' + i); }
        __dm.hub(); ok($('.pet-btn.ready .pet-btn-mark'), 'nerodo, kad laikas ristis'); press($('.pet-btn')); await sl(40); press($('.pet-me'));
        ok(await until(() => $('.pet-name .name-card')), 'neišsirito'); ok(st.pet.stage === 1, 'stadija ' + st.pet.stage);
        press($('.pet-name .next')); ok($('.pet-name'), 'priėmė be vardo'); const n0 = $$('.name-card'); ok(n0.length === 6 && new Set(n0.map(x => x.dataset.i)).size === 6, 'vardai'); await sl(260);
        press(n0[3]); press($('.pet-name .next')); await until(() => !$('.pet-name')); ok(st.pet.name === Number(n0[3].dataset.i) && $('.world-title').textContent === P.NAMES[st.pet.name], 'vardas neišsaugotas');
        calm();
        // maistas
        tab('food'); await sl(20); let q = S.purse(), g = st.pet.g; press(card('apple')); await until(() => busy()); await until(() => !busy()); await sl(30);
        ok(S.purse() === q - 1 && st.pet.needs.food.v >= 3 && st.pet.g === g + 1, 'obuolys: ' + JSON.stringify([q - S.purse(), st.pet.needs.food.v, st.pet.g - g]));
        st.pet.needs.food.v = 1; q = S.purse(); await sl(260); press(card('cake')); await pay(4); await until(() => busy()); await until(() => !busy()); await sl(30); ok(S.purse() === q - 4 && st.pet.needs.food.v >= 2 && st.pet.g === g + 1, 'tortas ' + (q - S.purse()));
        st.pet.needs.food.v = 4; q = S.purse(); press(card('carrot')); await sl(30); ok(S.purse() === q && !busy(), 'sotus vis tiek valgo'); st.stars = { test: st.spent }; tab('toys'); press(card('balloon')); ok(!$('.overlay.pay:not(.x)'), 'parduoda be žvaigždučių'); st.stars = { test: 1600 };
        // žaislai, puošmenos, vietos
        press(card('ball')); await until(() => busy()); await until(() => !busy()); await sl(30); ok(st.pet.needs.joy.v === 3 && st.pet.g === g + 2, 'kamuolys ' + st.pet.needs.joy.v);
        for (const id of ['balloon', 'drum', 'train', 'guitar', 'rocket', 'bear']) { press(card(id)); await sl(20); await pay({ balloon: 4, bear: 6, drum: 8, train: 20, guitar: 24, rocket: 28 }[id]); ok(await until(() => busy(), 3000), id + ' nežaidžia'); await until(() => !busy()); await sl(30); ok(st.pet.own.includes('toys:' + id) && card(id).classList.contains('own'), id + ' nenupirktas'); }
        tab('wear'); for (const c of $$('.shop-card').map(x => x.dataset.id)) { const price = Number(/\d+/.exec(card(c).textContent)[0]); press(card(c)); await sl(20); await pay(price); ok(card(c).classList.contains('on'), c + ' neuždėtas'); } ok(st.pet.wear.hat === 'crown' && st.pet.wear.neck === 'medal', 'apranga ' + JSON.stringify(st.pet.wear));
        press(card('crown')); ok(!st.pet.wear.hat, 'karūna nenusiima'); q = S.purse(); press(card('party')); ok(st.pet.wear.hat === 'party' && S.purse() === q, 'nuosavas daiktas perkamas vėl');
        tab('places'); for (const c of $$('.shop-card').map(x => x.dataset.id).slice(1)) { const price = Number(/\d+/.exec(card(c).textContent)[0]); press(card(c)); await sl(20); await pay(price); ok(st.pet.place === c, c + ' nepersikėlė'); }
        // maudynės
        st.pet.needs.clean = { t: Date.now() - 50 * 3600e3, v: 4 }; __dm.hub(); ok($('.pet-btn-mark')?.textContent === '🧽', 'nerodo, kad purvinas'); press($('.pet-btn')); await sl(80); ok($('.shop-tab.on').dataset.cat === 'wash' && $$('.dirt').length === 8, 'dėmės ' + $$('.dirt').length);
        for (let i = 0; i < 40 && $('.dirt'); i++) for (const d of $$('.dirt')) { const r = d.getBoundingClientRect(); if (d.isConnected) ev(d.parentNode, 'pointermove', r.left + r.width / 2, r.top + r.height / 2); } ok(!$('.dirt') && st.pet.needs.clean.v === 4, 'neišsimaudė'); await sl(100);
        // augimas: ne daugiau kaip 6 raundai per dieną
        calm(); S.takeNotes(); g = st.pet.g; st.pet.day = null; for (let i = 0; i < 9; i++) round(); ok(st.pet.g === g + 6, 'per dieną užaugo ' + (st.pet.g - g)); ok(S.takeNotes().filter(x => /auga|paaugo/.test(x.html)).length === 6, 'augimo žinutės');
        for (const [s, need] of [[2, 24], [3, 70]]) { st.pet.g = need; __dm.hub(); ok($('.pet-btn-mark')?.textContent === '❗', 'nerodo, kad paaugo'); press($('.pet-btn')); ok(await until(() => st.pet.stage === s), 'neužaugo iki ' + s); await sl(150); }
        ok(/Užaugo/.test($('.growth').textContent), 'nerodo, kad užaugo'); round(); ok(st.pet.g === 70, 'auga toliau');
        // sodas ir naujas kiaušinis
        tab('garden'); await sl(40); ok($('.garden-new.ready') && $$('.garden-card').length === 16 && $$('.garden-card.unknown').length === 16, 'sodas'); q = S.purse(); press($('.garden-new')); await pay(25);
        ok(st.pets.length === 1 && !st.pet && S.purse() === q - 25, 'neišleistas į sodą'); ok(await until(() => $('.egg-card')), 'nėra naujų kiaušinių'); ok(!$$('.egg-card').some(b => b.dataset.kind === st.pets[0].kind), 'siūlo tą pačią rūšį');
        press($('.garden-btn')); await sl(40); ok($$('.garden-pet').length === 1 && !$('.garden-new'), 'sodas be kiaušinio'); press($('.garden-pet')); press($(`.garden-card[data-kind="${st.pets[0].kind}"]`)); await sl(260); press($('.btn.home')); await sl(40); ok($('.egg-card'), 'iš sodo negrįžta');
        st.pets = Array.from({ length: 48 }, (_, i) => ({ kind: A.PET_IDS[i % 16], color: i / 16 | 0, name: i % 12, wear: {} })); st.eggs = null; __dm.hub(); press($('.pet-btn')); await sl(30); ok($$('.egg-card').length === 6, 'surinkus visus nebėra kiaušinių'); P.showGarden(__dm.app); ok(/48 \/ 48/.test($('.world-top').textContent) && $$('.garden-pet').length === 12, 'pilnas sodas');
      });
    } finally { $$('.overlay').forEach(o => o.remove()); [st.pet, st.pets, st.eggs, st.spent, st.stars, st.missions, st.pranks] = JSON.parse(saved); S.save(); __dm.hub(); }
    return { bad: [...new Set(bad)] };
  };

  // Keli lizdai: papildomas lizdas, perjungimas, sustojęs laikas, kelionė tuo metu, kai žaidžiama su kitu
  window.__nesttest = async () => {
    const bad = [], ok = (c, t) => { if (!c) bad.push(t); }, S = __dm.store, st = S.getState(), keys = ['pet', 'pets', 'others', 'nests', 'eggs', 'stars', 'spent', 'missions', 'pranks', 'cards', 'tripBag', 'tripSet'], saved = JSON.stringify(keys.map(k => st[k] ?? null)); await __dm.extra;
    const P = await import('/js/pet.js'), K = await import('/js/pet-trips.js'), pay = payer(ok), H = 3600e3, round = () => S.logRound('count', 5, 0, 3), openPet = async () => { __dm.hub(); press($('.pet-btn')); await sl(60); };
    const fresh = (kind, name) => ({ kind, color: 0, name, stage: 2, g: 30, needs: { food: { t: Date.now(), v: 3 }, clean: { t: Date.now(), v: 3 }, joy: { t: Date.now(), v: 3 } }, own: [], wear: {}, place: 'yard', born: '2026-01-01', day: null, mess: { d: S.today(), n: 9, r: 0, at: Date.now(), now: null } });
    try {
      await errorsOf(bad, async () => {
        Object.assign(st, { pet: fresh('drakonas', 1), pets: [], others: [], nests: 0, eggs: null, stars: { test: 200 }, spent: 0 }); await openPet();
        ok($('.nest-add') && !$('.nest-pet') && /30/.test($('.nest-add').textContent), 'nėra lizdo mygtuko'); let q = S.purse(); press($('.nest-add')); await sl(20); await pay(30);
        ok(S.purse() === q - 30 && st.nests === 1 && !st.pet && st.others.length === 1 && $$('.egg-card').length === 6, 'lizdas nenupirktas'); ok($('.nest-pet') && !$('.nest-add'), 'renkantis kiaušinį nėra kelio atgal'); ok(!$$('.egg-card').some(b => b.dataset.kind === 'drakonas'), 'siūlo jau auginamą rūšį');
        press($('.nest-pet')); await sl(60); ok(st.pet?.kind === 'drakonas' && !st.others.length && $('.nest-add') && !/⭐/.test($('.nest-add').textContent), 'grįžus lizdas dingo'); q = S.purse(); await sl(260); press($('.nest-add')); await sl(40); ok(S.purse() === q && $$('.egg-card').length === 6, 'už tą patį lizdą mokama dukart');
        press($$('.egg-card')[0]); ok(await until(() => $('.egg-warm'), 4000), 'nėra antro kiaušinio'); press($('.nest-add')); await sl(40); ok(!$('.overlay.pay:not(.x)') && st.others.length === 1, 'trečias lizdas, kol kiaušinis neišsirito');
        // kol su juo nežaidžiama, laikas stovi
        const o = st.others[0], v = JSON.stringify(Object.values(o.needs).map(n => n.v)); o.off -= 50 * H; for (const k in o.needs) o.needs[k].t -= 50 * H; o.mess.at -= 50 * H; round(); ok(o.g === 30 && st.pet.g === 1, 'auga ne tas ' + o.g + ' ' + st.pet.g); await sl(260);
        press($('.nest-pet')); await sl(60); ok(st.pet === o && !('off' in o) && st.others.length === 1 && !st.others[0].stage, 'nepersijungė'); await sl(500); ok(JSON.stringify(Object.values(o.needs).map(n => n.v)) === v && Date.now() - o.mess.at < 60000, 'nežaidžiant išalko ' + JSON.stringify(o.needs));
        // kelionė vyksta ir tada, kai žaidžiama su kitu
        K.startTrip(o); S.save(); await openPet(); ok($('.trip-sign') && $('.nest-pet'), 'kelionės metu negalima žaisti su kitu'); press($('.nest-pet')); await sl(60); ok(st.pet !== o && st.others[0] === o, 'nepersijungė kelionės metu'); S.takeNotes(); for (let i = 0; i < 4; i++) round(); ok(S.takeNotes().some(n => /grįžo/.test(n.html)), 'negrįžo iš kelionės'); await openPet(); ok($('.nest-pet i')?.textContent === '💌', 'nerodo, kad grįžo');
        o.off -= 5 * H; o.trip.t -= 5 * H; for (const k in o.needs) o.needs[k].t -= 5 * H; press($('.nest-pet')); ok(await until(() => $('.overlay.postcard'), 5000), 'nėra atviruko'); ok(JSON.stringify(Object.values(o.needs).map(n => n.v)) === v && !o.trip, 'po kelionės pasikeitė poreikiai ' + JSON.stringify(o.needs)); $$('.overlay').forEach(x => x.remove());
        // trys kartu – daugiau lizdų nėra
        Object.assign(st, { pet: fresh('lape', 2), others: [fresh('kate', 3), fresh('liutas', 4)], nests: 2 }); st.others.forEach(x => { x.off = Date.now(); }); await openPet(); ok($$('.nest-pet').length === 2 && !$('.nest-add'), 'per daug lizdų'); press($$('.nest-pet')[1]); await sl(60); ok(st.pet.kind === 'liutas' && st.others[1].kind === 'lape' && st.others[0].kind === 'kate', 'sukeitė ne tuos');
        st.pet.stage = 3; st.pet.g = 70; P.showGarden(__dm.app); await sl(40); press($('.garden-new')); await sl(20); await pay(25); ok(st.pets.length === 1 && st.others.length === 2 && await until(() => $('.egg-card'), 6000) && $$('.nest-pet').length === 2, 'išleidus į sodą dingo kiti');
      });
    } finally { $$('.overlay').forEach(o => o.remove()); JSON.parse(saved).forEach((v, i) => { st[keys[i]] = v; }); st.cards ||= {}; st.others ||= []; S.save(); __dm.hub(); }
    return { bad: [...new Set(bad)] };
  };
  // Triukų mokykla, pasirodymas ir vakarėlis
  window.__tricktest = async () => {
    const bad = [], ok = (c, t) => { if (!c) bad.push(t); }, S = __dm.store, st = S.getState(), keys = ['pet', 'pets', 'others', 'stars', 'spent', 'missions', 'pranks'], saved = JSON.stringify(keys.map(k => st[k] ?? null)); await __dm.extra;
    const X = await import('/js/pet-tricks.js'), pay = payer(ok), card = id => $(`.shop-card[data-id="${id}"]`), idle = () => until(() => !$('.pet-me.trick'), 6000);
    try {
      await errorsOf(bad, async () => {
        Object.assign(st, { pets: [], others: [], stars: { test: 400 }, spent: 0, pet: { kind: 'lape', color: 0, name: 1, stage: 1, g: 5, needs: { food: { t: Date.now(), v: 3 }, clean: { t: Date.now(), v: 4 }, joy: { t: Date.now(), v: 1 } }, own: [], wear: {}, place: 'yard', born: '2026-01-01', day: null, mess: { d: S.today(), n: 9, r: 0, at: Date.now(), now: null } } });
        __dm.hub(); press($('.pet-btn')); await sl(60); press($('.shop-tab[data-cat="tricks"]')); await sl(30); ok($$('.shop-row.tricks .shop-card').length === X.TRICKS.length && X.TRICKS.length === 10, 'triukų kortelės');
        press($('.trick-show')); await sl(20); ok(!$('.stage-light'), 'pasirodymas be triukų');
        for (const [id, , price] of X.TRICKS) { const q = S.purse(); press(card(id)); await sl(20); await pay(price); ok(S.purse() === q - price && st.pet.tricks.includes(id), id + ' neišmoktas'); ok($('.pet-me.t-' + id), id + ' nerodomas'); ok(getComputedStyle($('.pet-me.t-' + id) || document.body).animationName !== 'none' || id === 'colors', id + ' nejuda'); await idle(); await sl(40); ok(card(id)?.classList.contains('own'), id + ' vis dar parduodamas'); }
        ok(st.pet.needs.joy.v === 4, 'triukai nedžiugina'); const q = S.purse(); press(card('spin')); await sl(40); ok($('.t-spin') && S.purse() === q, 'išmokto triuko nerodo'); press(card('burp')); await sl(30); ok(!$('.t-burp'), 'du triukai iš karto'); await idle(); await sl(300);
        st.pet.tricks = ['spin', 'laugh']; press($('.trick-show')); ok(await until(() => $('.stage-light') && $('.pet-me.trick'), 9000), 'pasirodymas neprasidėjo'); ok($('.pet-shop.hush'), 'per pasirodymą galima pirkti'); ok(await until(() => !$('.stage-light') && !$('.hush'), 20000), 'pasirodymas nesibaigė'); await sl(200);
        // vakarėlis: kaina kaskart, svečiai, balionai
        const q2 = S.purse(); press($('.trick-party')); await sl(20); await pay(X.PARTY_PRICE); ok(S.purse() === q2 - X.PARTY_PRICE, 'vakarėlio kaina'); ok(await until(() => $$('.party-guest').length === 4 && $$('.party-balloon').length === 9), 'svečiai'); press($('.party-guest')); press($('.party-balloon')); await sl(350); ok($$('.party-balloon').length === 8, 'balionas nesprogsta'); ok(await until(() => !$('.pet-party') && !$('.hush'), 30000), 'vakarėlis nesibaigė'); ok(!$('.partying'), 'vis dar šoka');
        // išeinant viduryje niekas nelieka
        await sl(100); press($('.trick-show')); await sl(300); __dm.hub(); await sl(900); ok(!$('.stage-light') && $('.pet-btn'), 'išėjus liko scena'); st.pet.mess.now = { id: 'poop', paid: false }; press($('.pet-btn')); await sl(60); press($('.shop-tab[data-cat="tricks"]')); await sl(30); press(card('spin')); await sl(30); ok(!$('.t-spin'), 'triukas nesutvarkius išdaigos');
        // raštai ant kūno
        st.pet.mess.now = null; st.pet.mess.n = 9; __dm.hub(); press($('.pet-btn')); await sl(60); press($('.shop-tab[data-cat="wear"]')); await sl(30); st.stars = { test: 2000 }; press(card('rainbow')); await sl(20); await pay(30); ok(st.pet.wear.skin === 'rainbow' && /clipPath id="skin/.test($('.pet-me').innerHTML), 'nėra rašto'); press(card('rainbow')); await sl(20); ok(!st.pet.wear.skin, 'raštas nenusiima');
      });
    } finally { $$('.overlay').forEach(o => o.remove()); JSON.parse(saved).forEach((v, i) => { st[keys[i]] = v; }); st.others ||= []; S.save(); __dm.hub(); }
    return { bad: [...new Set(bad)] };
  };

  // Miestelis: tikslas, statybos, puošimas, šventė, taupyklė, prieglauda
  const payer = ok => async price => {
    const o = $('.overlay.pay:not(.x)'); if (!o) return ok(false, 'nėra mokėjimo ' + price);
    ok(Number(o.dataset.price) === price, `kaina ${o.dataset.price} vietoj ${price}`);
    for (let i = 0, left = price; i < 90 && left > 0; i++) { const v = [100, 50, 10, 5, 1].find(v => v <= left && $(`.coin-add[data-v="${v}"]`, o)); if (!v) return ok(false, 'nėra monetos likučiui ' + left); press($(`.coin-add[data-v="${v}"]`, o)); left -= v; await sl(26); }
    ok(Number($('.pay-sum', o).textContent) === price, `suma ${$('.pay-sum', o).textContent} iš ${price}`); ok($('.pay-tray', o).scrollHeight <= $('.pay-tray', o).clientHeight + 2, 'monetos netelpa ' + price);
    o.classList.add('x'); press($('.next', o)); await sl(40);
  };
  window.__towntest = async () => {
    const bad = [], ok = (c, t) => { if (!c) bad.push(t); }, S = __dm.store, st = S.getState(), keys = ['town', 'bank', 'shelter', 'stars', 'spent', 'rounds', 'prizeGoal', 'home'], saved = JSON.stringify(keys.map(k => st[k] ?? null)); await __dm.extra;
    const T = await import('/js/town.js'), A = await import('/js/town-art.js'), pay = payer(ok), lot = id => $(`.lot[data-id="${id}"]`), net = () => S.purse();
    T.TOWN_PHRASES.filter(x => !__dm.audio.hasVoice(x)).forEach(x => bad.push('nėra balso ' + x)); for (let n = 110; n <= 500; n += 10) ok(__dm.audio.hasVoice('n:' + n), 'nėra balso n:' + n);
    for (const id of T.BUILD_IDS) for (const l of [1, 2, 3]) ok(!/undefined|NaN/.test(A.buildingSVG(id, l)), 'piešinys ' + id); for (const id of A.CRITTERS) for (const s of [0, 1, 2, 3]) ok(!/undefined|NaN/.test(A.critterSVG(id, s)), 'piešinys ' + id);
    try {
      await errorsOf(bad, async () => {
        Object.assign(st, { town: { built: {}, goal: null }, bank: [], shelter: { steps: {}, hearts: 0 }, stars: { test: 30 }, spent: 0, prizeGoal: null });
        __dm.hub(); ok($('.town-btn') && /0 \/ 12/.test($('.town-btn').textContent), 'pradžioje nėra miestelio'); press($('.town-btn')); await sl(40); ok($$('.lot').length === 18 && $$('.lot.plan').length === 12, 'sklypų ' + $$('.lot').length);
        press(lot('park')); await sl(40); ok(!$('.overlay.pay') && st.town.goal === 'park' && $('.lot.goal')?.dataset.id === 'park' && /30 \/ 50/.test($('.dream').textContent), 'tikslas neįsimintas'); press($('.btn.home')); await sl(30); ok(/30 \/ 50/.test($('.town-btn').textContent), 'tikslas nerodomas pradžioje');
        st.stars.test = 60; __dm.hub(); ok($('.town-btn.ready .town-mark')?.textContent === '🏗️', 'nerodo, kad užtenka'); st.stars.test = 3000; T.showTown(__dm.app); await sl(30);
        let left = net();
        for (const [i, id] of T.BUILD_IDS.entries()) { const price = T.BUILDINGS[id][0]; press(lot(id)); await sl(20); await pay(price); left -= price; ok(await until(() => !lot(id)?.classList.contains('plan') && !$('.building'), 4000), id + ' nepastatytas'); ok(st.town.built[id] === 1 && net() === left && $$('.lot.plan').length === 11 - i, id + ' ' + net() + ' iš ' + left); ok($('.lot-who', lot(id)), id + ' be gyventojo'); await sl(60); $$('.overlay').forEach(o => o.remove()); }
        ok(!st.town.goal, 'tikslas neišsivalė');
        for (const id of T.BUILD_IDS) { press(lot(id)); await sl(60); const o = $('.overlay.visit'); ok(o && $('.visit-who', o) && $('.visit-deco', o), id + ' neatsidaro'); press($('.visit-pic', o)); press($('.visit-who', o)); await sl(30); if (id === 'park') { for (const l of [2, 3]) { const w = $$('.overlay.visit').at(-1); press($('.visit-deco', w)); await sl(30); await pay(T.DECO_PRICE[l]); left -= T.DECO_PRICE[l]; ok(st.town.built.park === l && net() === left, 'puošimas ' + l); ok(await until(() => $$('.overlay.visit').at(-1) !== w && $('.overlay.visit')), 'po puošimo neatsidaro'); await sl(30); } ok(!$('.visit-deco', $$('.overlay.visit').at(-1)), 'puošia ketvirtą kartą'); } press($('.next', $$('.overlay.visit').at(-1))); $$('.overlay').forEach(x => x.remove()); await sl(30); }
        press(lot('plaza')); await sl(20); await pay(20); left -= 20; ok(net() === left && $('.party-crowd') && $$('.party-row svg').length === 12, 'šventė'); await until(() => $('.boom')); ok($('.boom'), 'nėra fejerverkų'); const n0 = $$('.boom').length; ev($('.party-sky'), 'pointerdown', 200, 100); ok($$('.boom').length > n0, 'fejerverkas nuo palietimo'); ok(await until(() => $('.party-ok'), 9000), 'nėra pabaigos'); press($('.party-ok')); await sl(30); ok($('.town-map'), 'iš šventės negrįžta');
        st.spent = S.totalStars() - 5; T.showTown(__dm.app); await sl(20); press(lot('plaza')); ok(!$('.overlay.pay:not(.x)'), 'šventė be žvaigždučių');
        // taupyklė
        const ago = n => S.dayAgo(n), pig = i => $$('.pig')[i]; st.spent = 0; st.stars = { test: 100 }; T.showTown(__dm.app); await sl(20); press(lot('bank')); await sl(30); ok($$('.pig.empty').length === 5, 'taupyklė');
        for (let i = 0; i < 5; i++) { press(pig(i)); await sl(20); await pay(10); await sl(30); } ok(st.bank.length === 5 && net() === 50 && !$('.pig.empty'), 'padėta ' + st.bank.length); ok(!T.bankReady(), 'užaugo iš karto');
        press(pig(0)); await sl(30); press($('.overlay.bank-ask .next')); await sl(30); ok(st.bank.length === 5 && net() === 50, 'palaukus dingo'); $$('.overlay').forEach(o => o.remove()); await sl(260); press(pig(0)); await sl(30); press($('.overlay.bank-ask .no')); await sl(30); ok(st.bank.length === 4 && net() === 60, 'anksčiau atsiimta ' + net()); $$('.overlay').forEach(o => o.remove());
        st.bank = [7, 9, 6, 0].map(n => ({ d: ago(n) })); ok(T.bankReady(), 'po savaitės neužaugo'); __dm.hub(); ok($('.town-mark')?.textContent === '🐷', 'pradžioje nerodo paršelio'); T.showBank(__dm.app); await sl(30); ok($$('.pig.gold').length === 2 && $$('.pig-days .on').length === 20, 'auksinių ' + $$('.pig.gold').length);
        const p0 = net(), all = S.totalStars(); press($('.pig.gold')); await sl(120); ok(net() === p0 + 12 && S.totalStars() === all + 2 && st.bank.length === 3, 'palūkanos ' + (net() - p0)); ok(await until(() => $$('.pig.gold').length === 1), 'paršelis liko'); press($('.pig.gold')); await sl(120); ok(!T.bankReady() && net() === p0 + 24, 'antras paršelis'); st.spent = S.totalStars(); await until(() => $('.pig.empty')); press($('.pig.empty')); ok(!$('.overlay.pay:not(.x)'), 'taupo neturėdamas');
        // prieglauda
        st.spent = 0; st.stars = { test: 400 }; T.showTown(__dm.app); await sl(20); press(lot('shelter')); await sl(30); left = net(); const pet = id => $(`.dg-card[data-id="${id}"]`); ok($$('.dg-card.s0').length === 8, 'gyvūnėlių ' + $$('.dg-card.s0').length);
        for (const id of A.CRITTERS) for (const s of [0, 1, 2]) { press(pet(id)); await sl(20); await pay(T.GIFTS[s][1]); left -= T.GIFTS[s][1]; await sl(20); ok(st.shelter.steps[id] === s + 1 && net() === left && pet(id).classList.contains('s' + (s + 1)), id + ' dovana ' + s); }
        ok(st.shelter.hearts === 8 && $$('.dg-hearts i.on').length === 2, 'širdelės ' + st.shelter.hearts); press(pet('suniukas')); ok(!$('.overlay.pay:not(.x)'), 'laimingam vis dar perka'); T.showShelter(__dm.app); await sl(30); ok($$('.dg-card.s0').length === 8 && st.shelter.hearts === 8, 'nauji gyvūnėliai neatkeliavo'); st.spent = S.totalStars(); press(pet('suniukas')); ok(!$('.overlay.pay:not(.x)'), 'dovana be žvaigždučių');
        T.showTown(__dm.app); await sl(20); press(lot('home')); await sl(30); ok($('.room'), 'namelis iš miestelio');
      });
    } finally { $$('.overlay').forEach(o => o.remove()); JSON.parse(saved).forEach((v, i) => { st[keys[i]] = v; }); S.save(); __dm.hub(); }
    return { bad: [...new Set(bad)] };
  };

  // Prizų parduotuvė: tėvų skirtukas, taupymas, pirkimas, atidavimas
  window.__prizetest = async () => {
    const bad = [], ok = (c, t) => { if (!c) bad.push(t); }, S = __dm.store, st = S.getState(), saved = JSON.stringify([st.won, st.stars, st.spent, st.prizeGoal ?? null, st.settings.shop ?? null]), ask = window.confirm; await __dm.extra;
    const P = await import('/js/prizes.js'), T = await import('/js/town.js'), pay = payer(ok), click = n => n.click(), body = document.createElement('div'), b = t => $$('button', body).find(x => x.textContent.includes(t)), tab = () => { body.innerHTML = ''; P.prizesTab(body); };
    P.PRIZE_PHRASES.filter(x => !__dm.audio.hasVoice(x)).forEach(x => bad.push('nėra balso ' + x)); window.confirm = () => true; body.style.cssText = 'position:fixed;left:-3000px'; document.body.appendChild(body);
    try {
      await errorsOf(bad, async () => {
        st.won = []; st.stars = { test: 120 }; st.spent = 0; st.prizeGoal = null; st.settings.shop = [];
        T.showTown(__dm.app); await sl(20); press($('.lot[data-id="prizes"]')); await sl(30); ok($('.pz-none') && !$('.pz-card'), 'tuščia parduotuvė');
        tab(); click(b('Ledai')); click(b('Į kiną')); click(b('Pridėti prizą')); const shop = () => st.settings.shop; ok(shop().length === 3 && shop()[0].price === 100 && shop()[1].price === 300 && !shop()[2].text && $$('.p-shop', body).length === 3, 'prizai ' + JSON.stringify(shop())); ok(new Set(shop().map(x => x.id)).size === 3, 'vienodi id');
        const f = i => $$('.p-shop', body)[i], fb = (i, t) => $$('button', f(i)).find(x => x.textContent.includes(t)); click(fb(0, '+10')); click(fb(0, '+50')); click(fb(0, '−10')); ok(shop()[0].price === 150, 'kaina ' + shop()[0].price); click(fb(0, '−50')); for (let i = 0; i < 12; i++) click(fb(1, '+50')); ok(shop()[1].price === 500, 'didžiausia kaina ' + shop()[1].price); for (let i = 0; i < 20; i++) click(fb(1, '−50')); ok(shop()[1].price === 10, 'mažiausia kaina ' + shop()[1].price); shop()[1].price = 300; tab();
        const t = $('.p-text', f(2)); t.value = '<b>Slaptas</b> & prizas'; t.dispatchEvent(new Event('change')); click(fb(2, '🚲')); ok(shop()[2].text === '<b>Slaptas</b> & prizas' && shop()[2].icon === '🚲', 'tekstas neišsaugotas'); shop()[2].price = 20; $$('input[type=checkbox]', f(2))[0].click(); ok(shop()[2].once, 'vienkartinis');
        const id = shop()[2].id; await S.mediaPut(`shop:${id}:img`, 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"><rect width="9" height="9" fill="red"/></svg>'); shop()[2].img = true;
        P.showPrizes(__dm.app, __dm.hub); await sl(80); ok($$('.pz-card').length === 3 && $$('.pz-card.ok').length === 2, 'įperkamų ' + $$('.pz-card.ok').length); ok($(`.pz-card[data-id="${id}"] .pz-text`).textContent === '<b>Slaptas</b> & prizas' && $(`.pz-card[data-id="${id}"] .pz-face img, .pz-card[data-id="${id}"] .pz-face .pic:not(.emoji)`), 'nuotrauka ar tekstas');
        press($$('.pz-card')[1]); await sl(30); ok(!$('.overlay.pay') && st.prizeGoal === shop()[1].id && $('.pz-card.goal'), 'tikslas'); ok(!P.prizeReady(), 'per anksti paruošta'); st.stars.test = 520; ok(P.prizeReady(), 'nepranešė, kad užtenka'); __dm.hub(); ok($('.town-mark')?.textContent === '🎁', 'pradžioje nerodo dovanos');
        P.showPrizes(__dm.app, __dm.hub); await sl(40); press($$('.pz-card')[1]); await sl(20); await pay(300); ok(await until(() => $('.overlay.prize .next')), 'nėra bilieto'); ok(S.purse() === 220 && st.won.length === 1 && st.won[0].shop && !st.won[0].given && !st.prizeGoal && shop().length === 3, 'nupirkta ' + JSON.stringify(st.won)); press($('.overlay.prize .next')); $$('.overlay').forEach(o => o.remove()); await sl(40); ok($$('.pz-ticket').length === 1, 'bilietas nerodomas');
        press($(`.pz-card[data-id="${id}"]`)); await sl(20); await pay(20); ok(await until(() => $('.overlay.prize .next')), 'nėra vienkartinio'); await sl(40); ok(shop().length === 2 && !(await S.mediaKeys()).some(k => String(k).includes(id)), 'vienkartinis liko'); $$('.overlay').forEach(o => o.remove());
        tab(); ok($$('.p-line.yes', body).length === 2, 'tėvai nemato nupirktų'); click(b('Atiduota')); ok(st.won.filter(w => w.given).length === 1 && P.waiting().length === 1 && $$('.p-line.yes', body).length === 1, 'neatiduota'); click(fb(0, 'Pašalinti')); await sl(60); ok(shop().length === 1, 'nepašalinta');
        for (let i = 0; i < 12; i++) if (!b('Pridėti prizą').disabled) click(b('Pridėti prizą')); ok(shop().length === 8 && b('Pridėti prizą').disabled, 'riba ' + shop().length); shop().forEach((x, i) => { x.text = 'Ilgas prizo pavadinimas numeris ' + i; }); P.showPrizes(__dm.app, __dm.hub); await sl(60); const g = $('.pz-grid'); ok($$('.pz-card').length === 8 && g.scrollHeight <= g.clientHeight + 4 && $$('.pz-card').every(c => c.scrollHeight <= c.clientHeight + 3), 'aštuoni prizai netelpa');
      });
    } finally { window.confirm = ask; body.remove(); $$('.overlay').forEach(o => o.remove()); for (const k of await S.mediaKeys()) if (String(k).startsWith('shop:') && !(JSON.parse(saved)[4] || []).some(x => String(k).includes(x.id))) await S.mediaDel(k); let s; [st.won, st.stars, st.spent, st.prizeGoal, s] = JSON.parse(saved); if (s) st.settings.shop = s; else delete st.settings.shop; S.save(); __dm.hub(); }
    return { bad: [...new Set(bad)] };
  };

  // Žvaigždutės už darbus: skyrimas, kiekis, savas darbas, atšaukimas, dovanos dėžutė, įrašas savo balsu
  window.__jobtest = async () => {
    const bad = [], ok = (c, t) => { if (!c) bad.push(t); }, S = __dm.store, st = S.getState(), saved = JSON.stringify([st.awards, st.stars, st.rounds, st.spent, st.settings.jobs ?? null, st.mascot, st.visits]), ask = window.confirm, al = window.alert; await __dm.extra;
    const J = await import('/js/jobs.js'), { openParent } = await import('/js/parent.js'), body = () => $('.p-body'), rows = () => $$('.p-job'), row = t => rows().find(r => r.textContent.includes(t)), btn = (t, r = body()) => $$('button', r).find(b => b.textContent.includes(t)), set = (i, v) => { i.value = v; i.dispatchEvent(new Event('change')); }, tab = () => openParent({ onClose: __dm.hub, tab: '⭐ Darbai' });
    J.JOB_PHRASES.forEach(x => ok(__dm.audio.hasVoice(x) && __dm.audio.phraseText(x), 'nėra balso ' + x)); ok(J.PRESET_IDS.length === 25, 'darbų ' + J.PRESET_IDS.length);
    let alerts = 0; window.confirm = () => true; window.alert = () => { alerts++; };
    try {
      await errorsOf(bad, async () => {
        st.awards = []; st.stars = { test: 7 }; st.spent = 0; delete st.settings.jobs; __dm.hub(); await sl(600); ok(!$('.jobgift'), 'dėžutė be dovanos');
        tab(); ok($('.p-tab.on').textContent === '⭐ Darbai' && rows().length === 8 && $$('.p-idea').length === 17, `sąrašas ${rows().length} ${$$('.p-idea').length}`);
        const r = row('Sutvarkytas kambarys'); btn('+', r).click(); ok($('.p-num', r).value === '15', 'didinimas'); btn('−', r).click(); btn('−', r).click(); btn('−', r).click(); ok($('.p-num', r).value === '3', 'mažinimas ' + $('.p-num', r).value);
        set($('.p-num', r), '999'); ok($('.p-num', r).value === '100', 'riba'); set($('.p-num', r), '-4'); ok($('.p-num', r).value === '1', 'apatinė riba'); set($('.p-num', r), 'x'); ok($('.p-num', r).value === '1', 'ne skaičius'); set($('.p-num', r), '12'); ok(st.settings.jobs[0].stars === 12, 'kiekis neišsaugotas');
        const go = btn('Skirti', r); go.click(); go.click(); ok(S.purse() === 19 && st.awards.length === 1 && go.disabled, 'skirta dukart ' + S.purse()); ok($('.p-h3 b').textContent === '19' && $$('.p-joblog .p-line').length === 1 && /neatidaryta/.test($('.p-joblog').textContent), 'istorija');
        btn('Skirti', row('Žaidimas lauke')).click(); btn('Skirti', $('.p-own')).click(); ok($('.p-own .p-err').textContent && st.awards.length === 2, 'skirta be užrašo');
        $('.p-own .p-text').value = '<b>Padėjo</b> & sodino'; set($('.p-own .p-num'), '20'); $$('.p-own .p-tab')[3].click(); btn('Skirti', $('.p-own')).click(); ok(S.purse() === 49 && st.awards[2].text === '<b>Padėjo</b> & sodino' && st.awards[2].icon === '🌳' && rows().length === 8, 'vienkartinis darbas ' + JSON.stringify(st.awards[2]));
        await sl(1700); ok(!go.disabled && go.textContent === 'Skirti', 'mygtukas neatsigavo');
        $('.p-own .p-text').value = 'Savas darbas'; btn('Įtraukti').click(); ok(rows().length === 9 && st.settings.jobs[8].text === 'Savas darbas', 'neįtraukta'); btn('Sutvarkyti indai').click(); ok(rows().length === 10 && $$('.p-idea').length === 16, 'idėja');
        btn('✏️', row('Savas darbas')).click(); set($('.p-jobs .p-form .p-text'), 'Mano darbas'); $$('.p-jobs .p-form .p-tab')[2].click(); ok(row('Mano darbas') && st.settings.jobs[8].icon !== '⭐', 'netaisoma');
        const id = st.settings.jobs[8].id, wav = new Uint8Array(44 + 9600), dv = new DataView(wav.buffer); [...'RIFF'].forEach((c, i) => { wav[i] = c.charCodeAt(0); }); dv.setUint32(4, 36 + 9600, true); [...'WAVEfmt '].forEach((c, i) => { wav[8 + i] = c.charCodeAt(0); }); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true); dv.setUint32(24, 8000, true); dv.setUint32(28, 16000, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true); [...'data'].forEach((c, i) => { wav[36 + i] = c.charCodeAt(0); }); dv.setUint32(40, 9600, true); for (let i = 0; i < 4800; i++) dv.setInt16(44 + 2 * i, 9000 * Math.sin(i / 4), true);
        await S.mediaPut(`job:${id}:voice`, new Blob([wav], { type: 'audio/wav' })); st.settings.jobs[8].voice = true; btn('Baigta').click(); btn('Skirti', row('Mano darbas')).click(); ok(st.awards.length === 4 && st.awards[3].job === id, 'įrašas nepriskirtas');
        __dm.hub(); ok(await until(() => $('.jobgift .job-box')), 'nėra dėžutės'); ok(J.waiting().length === 4, 'pažymėta neatidarius'); dispatchEvent(new PopStateEvent('popstate')); await sl(40); ok($('.jobgift'), '„atgal“ uždarė dovaną');
        press($('.job-box')); ok(await until(() => $('.job-rows')), 'neatsidarė'); ok($('.job-sum').textContent === '+62 ⭐' && $$('.job-row').length === 4 && $('.job-rows.many') && $$('.job-row b')[0].textContent === 'Sutvarkytas kambarys' && $$('.job-row b')[3].textContent === 'Mano darbas' && $$('.job-row b')[2].textContent === '<b>Padėjo</b> & sodino', 'suma ' + $('.job-sum').textContent); ok(!J.waiting().length, 'liko neatidaryta');
        press($('.jobgift .next')); await sl(900); ok(!$('.jobgift') && $('.world-grid') && $('.pill.stars').textContent.includes('69'), 'po dovanos ' + $('.pill.stars')?.textContent);
        tab(); const undo = () => btn('Atšaukti', $('.p-joblog')); undo().click(); ok(S.purse() === 49 && st.awards.length === 3, 'neatšaukta ' + S.purse()); st.spent = 40; undo().click(); ok(alerts === 1 && st.awards.length === 3 && S.purse() === 9, 'atšaukta išleista'); st.spent = 0;
        btn('✏️', row('Mano darbas')).click(); btn('Pašalinti darbą').click(); ok(rows().length === 9, 'nepašalintas darbas'); let gone = false; for (let i = 0; i < 40 && !gone; i++) { gone = !(await S.mediaKeys()).some(k => String(k).includes(id)); await sl(50); } ok(gone, 'neištrintas įrašas');
        for (const x of [...st.settings.jobs]) { btn('✏️', rows()[0]).click(); btn('Pašalinti darbą').click(); } ok(!rows().length && !st.settings.jobs.length && $$('.p-idea').length === 25, 'tuščias sąrašas'); $$('.p-idea')[0].click(); ok(rows().length === 1, 'po tuščio'); tab(); ok(rows().length === 1, 'grįžo senas sąrašas');
        for (let i = 0; i < 40; i++) { const b = btn('Įtraukti'); $('.p-own .p-text').value = 'Darbas ' + i; if (!b.disabled) b.click(); } ok(rows().length === 30 && btn('Įtraukti').disabled && !$$('.p-idea').length, 'riba ' + rows().length);
        for (let i = 0; i < 70; i++) { J.award({ id: 'x', icon: '⭐', text: 'T' + i, stars: 1 }); st.awards.forEach(a => { a.seen = true; }); } ok(st.awards.length <= 61 && st.awards.at(-1).text === 'T69', 'istorija auga ' + st.awards.length); S.lock(); J.award({ id: 'x', icon: '⭐', text: 'Užrakinta', stars: 2 }); __dm.hub(); await sl(600); ok(!$('.jobgift'), 'dėžutė poilsio ekrane'); S.unlock?.(); 
      });
    } finally {
      window.confirm = ask; window.alert = al; $$('.overlay').forEach(o => o.remove()); for (const k of await S.mediaKeys()) if (String(k).startsWith('job:')) await S.mediaDel(k);
      const v = JSON.parse(saved); [st.awards, st.stars, st.rounds, st.spent, st.settings.jobs, st.mascot, st.visits] = v; if (!st.settings.jobs) delete st.settings.jobs; st.play.locked = false; S.save(); __dm.hub();
    }
    return { bad: [...new Set(bad)] };
  };

  // Cirkas: visi numeriai be klaidų, programa nesikartoja, visas pasirodymas nuo bilieto iki pabaigos
  window.__circustest = async () => {
    const bad = [], ok = (c, t) => { if (!c) bad.push(t); }, S = __dm.store, st = S.getState(), saved = JSON.stringify([st.circus ?? null, st.stars, st.spent, st.pet]); await __dm.extra;
    const C = await import('/js/circus.js'), { mascotSVG } = await import('/js/mascots.js'), pay = payer(ok), sfx = new Proxy({}, { get: (_, k) => (typeof __dm.audio.sfx[k] === 'function' ? () => {} : () => ok(false, 'nėra garso ' + String(k))) });
    C.CIRCUS_PHRASES.filter(x => !__dm.audio.hasVoice(x)).forEach(x => bad.push('nėra balso ' + x));
    try {
      await errorsOf(bad, async () => {
        for (const id of C.ACT_IDS) { const box = document.createElement('div'); let most = 0, n = 0; await C.ACTS[id]({ sleep: async () => { most = Math.max(most, box.children.length); n++; return true; }, sfx, drum() {}, star: () => { const e = document.createElement('div'); e.innerHTML = mascotSVG('robotas'); return e; }, add: (x, l, b, w) => { ok(x instanceof Element && (l == null || (isFinite(l) && isFinite(b) && isFinite(w))), id + ' vieta'); box.appendChild(x); return x; } }); ok(most >= 1 && n >= 3, id + ' tuščias'); let stops = 0; const b2 = document.createElement('div'); await C.ACTS[id]({ sleep: async () => { stops++; return false; }, sfx, drum() {}, star: () => document.createElement('div'), add: x => { b2.appendChild(x); return x; } }); ok(stops === 1, id + ' nesustoja išėjus'); }
        st.circus = { n: 0, bag: [] }; st.stars = { test: 5 }; st.spent = 0; st.pet = null; C.showCircus(__dm.app, __dm.hub); await sl(30); press($('.c-buy')); ok(!$('.overlay.pay'), 'bilietas be žvaigždučių'); st.stars.test = 100; const seen = [], off = __dm.audio.onPhrase(id => { if (C.ACT_IDS.some(a => 'cir:' + a === id)) seen.push(id); });
        for (let i = 0; i < 4; i++) { C.showCircus(__dm.app, __dm.hub); await sl(260); press($('.c-buy')); await sl(20); await pay(10); ok(S.purse() === 90 - i * 10 && st.circus.n === i + 1, 'bilieto kaina'); for (let k = 0; k < 3; k++) { ok(await until(() => $('.c-ctrl .next'), 30000), `pasirodymas ${i} numeris ${k} nesibaigia`); press($('.c-clap')); press($('.c-ctrl .next')); await sl(30); } ok(await until(() => $$('.c-bow').length === 5 && $('.c-ctrl .next'), 8000), 'nėra pabaigos'); press($('.c-ctrl .next')); await sl(30); ok($('.world-grid'), 'iš cirko negrįžta'); }
        off(); ok(seen.length === 12 && new Set(seen).size === 12, 'numeriai kartojasi ' + seen);
        C.showCircus(__dm.app, __dm.hub); await sl(260); press($('.c-buy')); await sl(20); await pay(10); await sl(60); __dm.hub(); await sl(400); ok($('.world-grid') && !$('.c-act'), 'išėjus viduryje');
      });
    } finally { $$('.overlay').forEach(o => o.remove()); [st.circus, st.stars, st.spent, st.pet] = JSON.parse(saved); if (!st.circus) st.circus = { n: 0, bag: [] }; S.save(); __dm.hub(); }
    return { bad: [...new Set(bad)] };
  };

  // Augintinio kelionės: išvykimas, grįžimas po raundų ar valandų, atvirukai
  window.__triptest = async () => {
    const bad = [], ok = (c, t) => { if (!c) bad.push(t); }, S = __dm.store, st = S.getState(), saved = JSON.stringify([st.pet, st.pets, st.cards, st.tripBag ?? null, st.stars, st.spent, st.missions, st.pranks, st.tripSet]); await __dm.extra;
    const K = await import('/js/pet-trips.js'), P = await import('/js/pet.js'), pay = payer(ok), tab = c => press($(`.shop-tab[data-cat="${c}"]`)), H = 3600e3, round = () => S.logRound('count', 5, 0, 3);
    const fresh = () => ({ kind: 'drakonas', color: 0, name: 1, stage: 3, g: 70, needs: { food: { t: Date.now(), v: 3 }, clean: { t: Date.now(), v: 3 }, joy: { t: Date.now(), v: 3 } }, own: [], wear: {}, place: 'yard', born: '2026-01-01', mess: { d: S.today(), n: 9, r: 0, at: Date.now(), now: null } });
    ok(K.TRIP_IDS.length === 24 && K.TRIP_IDS.every(id => K.TRIPS[id]) && Object.keys(K.TRIPS).length === 24, 'vietos'); K.TRIP_IDS.forEach(id => ok(!/undefined|NaN/.test(K.postcard(id, 'x')) && (K.postcard(id).match(/<svg/g) || []).length >= 2, 'atvirukas ' + id));
    try {
      await errorsOf(bad, async () => {
        // senas kelionių maišelis: naujos vietos eina pirmos, senosios neprapuola
        Object.assign(st, { tripBag: ['nida', 'egiptas'], tripSet: 0 }); { const x = fresh(), seq = []; for (let i = 0; i < 14; i++) { K.startTrip(x); seq.push(x.trip.to); x.trip = null; } ok(seq[0] === 'joniskis' && seq[1] === 'darzelis' && seq[12] === 'nida' && seq[13] === 'egiptas' && new Set(seq).size === 14, 'kelionių eilė ' + seq); ok(!st.tripBag.length && st.tripSet === 2, 'maišelis ' + st.tripBag); K.startTrip(x); ok(st.tripBag.length === 23, 'naujas maišelis ' + st.tripBag.length); }
        Object.assign(st, { pet: fresh(), pets: [], cards: {}, tripBag: [], tripSet: 0, stars: { test: 400 }, spent: 0 }); const been = [];
        for (let i = 0; i < 24; i++) {
          if (i > 3 && i < 21) { K.startTrip(st.pet); been.push(K.endTrip(st.pet)); continue; }                // viduriniai – be lango, kad testas truktų trumpiau
          __dm.hub(); press($('.pet-btn')); await sl(60); tab('trips'); await sl(30); ok($$('.trip-card').length === 24 && $$('.trip-card.unknown').length === 24 - i, `atvirukų ${i}: ${$$('.trip-card.unknown').length}`); const q = S.purse(); press($('.trip-go')); await sl(20); await pay(15); ok(S.purse() === q - 15 && st.pet.trip, 'neišvyko'); been.push(st.pet.trip.to); ok(await until(() => $('.trip-sign'), 6000), 'nėra tuščio kiemo');
          ok(!$('.pet-me') && !$('.shop-tab') && $$('.trip-dots .on').length === 0, 'išvykęs, bet matomas'); __dm.hub(); ok($('.pet-btn-mark')?.textContent === '🧳', 'pradžioje nerodo kelionės'); S.takeNotes();
          if (i % 3) { for (let r = 0; r < 4; r++) { round(); const n = S.takeNotes().filter(x => /keliauja|grįžo/.test(x.html)); ok(n.length === 1 && !!n[0].say === (r === 3), 'kelionės žinutė ' + r + JSON.stringify(n)); } round(); ok(!S.takeNotes().some(x => /keliauja|grįžo/.test(x.html)), 'grįžo du kartus'); }
          else { st.pet.trip.t -= 2.9 * H; ok(!K.tripBack(st.pet), 'grįžo per anksti'); st.pet.trip.t -= 0.2 * H; ok(K.tripBack(st.pet), 'negrįžo po trijų valandų'); for (const k in st.pet.needs) st.pet.needs[k].t -= 3.1 * H; }
          const old = JSON.stringify(Object.values(st.pet.needs).map(n => n.v)), to = st.pet.trip.to; __dm.hub(); ok($('.pet-btn-mark')?.textContent === '💌', 'pradžioje nerodo, kad grįžo'); press($('.pet-btn')); ok(await until(() => $('.overlay.postcard .next')), 'nėra atviruko'); ok($('.pc-name').textContent === K.TRIPS[to][0] && $('.pc-me svg') && !st.pet.trip && st.cards[to] === 1, 'atvirukas ' + to); ok(JSON.stringify(Object.values(st.pet.needs).map(n => n.v)) === old && $('.pet-me'), 'kelionėje pasikeitė poreikiai'); press($('.overlay.postcard .next')); $$('.overlay').forEach(o => o.remove()); await sl(60);
        }
        ok(new Set(been).size === 24 && K.cardCount() === 24 && been[0] === 'joniskis', 'vietos kartojasi ' + been); tab('trips'); await sl(30); press($$('.trip-card')[3]); await sl(30); ok($('.overlay.postcard'), 'atvirukas neatsidaro'); $$('.overlay').forEach(o => o.remove());
        st.pet = { ...fresh(), mess: { d: S.today(), n: 0, r: 0, at: Date.now(), now: { id: 'poop', paid: false } } }; P.showPet(__dm.app); await sl(60); tab('trips'); await sl(20); press($('.trip-go')); ok(!$('.overlay.pay:not(.x)') && !st.pet.trip, 'išvyksta nesutvarkęs'); st.pet = fresh(); st.spent = S.totalStars() - 9; P.showPet(__dm.app); await sl(60); tab('trips'); await sl(20); press($('.trip-go')); ok(!$('.overlay.pay:not(.x)'), 'kelionė be žvaigždučių');
        st.spent = 0; st.pet = fresh(); K.startTrip(st.pet); P.showGarden(__dm.app); await sl(40); if ($('.garden-new')) press($('.garden-new')); await sl(30); ok(st.pet && !st.pets.length && !$('.overlay.pay:not(.x)'), 'keliaujantis išleistas į sodą');
      });
    } finally { $$('.overlay').forEach(o => o.remove()); [st.pet, st.pets, st.cards, st.tripBag, st.stars, st.spent, st.missions, st.pranks, st.tripSet] = JSON.parse(saved); if (!st.tripBag) delete st.tripBag; st.cards ||= {}; S.save(); __dm.hub(); }
    return { bad: [...new Set(bad)] };
  };

  // Augintinio išdaigos: kada nutinka, mokėjimas, valymas pirštu, išdaigų knyga, tas pats maistas
  window.__pranktest = async (lvl = 0) => {
    const bad = [], ok = (c, t) => { if (!c) bad.push(t); }, S = __dm.store, st = S.getState(), saved = JSON.stringify([st.pet, st.spent, st.stars, st.missions, st.pranks]); await __dm.extra;
    const M = await import('/js/pet-mess.js'), A = await import('/js/pet-art.js'), now = Date.now;
    const pay = async price => {
      const o = $('.overlay.pay:not(.x)'); if (!o) return ok(false, 'nėra mokėjimo ' + price);
      ok(Number(o.dataset.price) === price, 'kaina ' + o.dataset.price + ' vietoj ' + price);
      for (let i = 0; i < price; i++) { press($('.coin-add[data-v="1"]', o)); await sl(255); }
      o.classList.add('x'); press($('.next', o)); await sl(300);
    };
    const at = (n, type) => { const q = n.getBoundingClientRect(); ev($('.pet-yard'), type, q.left + q.width / 2, q.top + q.height / 2); };
    const clean = async () => { let i = 0; for (; i < 60 && $('.mess:not(.gone)'); i++) { for (const n of $$('.mess:not(.gone)')) if (n.isConnected) at(n, i % 3 ? 'pointermove' : 'pointerdown'); await sl(8); } return i; };
    const newPet = (kind, stage) => ({ kind, color: 0, name: 1, stage, g: [0, 5, 30, 70][stage], needs: { food: { t: now(), v: 2 }, clean: { t: now(), v: 4 }, joy: { t: now(), v: 2 } }, own: [], wear: {}, place: 'yard', born: '2026-01-01', day: null });
    const round = () => S.logRound('count', 5, 0, 3), openPet = async () => { __dm.hub(); press($('.pet-btn')); await sl(60); };
    try {
      await errorsOf(bad, async () => {
        for (const k of A.PET_IDS) for (const s of [1, 2, 3]) for (const id of M.MESS_IDS) { const a = document.createElement('div'), b = document.createElement('div'), n = M.messNodes(id, A.bodyDims(k, s), a, b); if (!n.length || /undefined|NaN/.test(a.innerHTML + b.innerHTML + n.map(x => x.getAttribute('style')))) bad.push('bloga išdaiga ' + id + k + s); }
        ok(M.MESS_IDS.length === 32 && M.MESS_LEVELS.every(x => x.length === 16), 'išdaigų ' + M.MESS_IDS.length);
        if (lvl) {
          // antras lygis: atsirakina pamačius visas pirmąsias, tada eina tik naujos, o paskui – visos pramaišiui
          const [one, two] = M.MESS_LEVELS, seen1 = () => Object.fromEntries(one.map(id => [id, 1]));
          st.stars = { test: 900 }; st.spent = 0; st.pet = newPet('kate', 1); st.pranks = { seen: seen1(), bag: ['mud', 'jam'] }; const got = []; ok(M.level2(), 'neatrakinta');
          for (let i = 0; i < 16; i++) { st.pet.mess ||= { d: S.today(), n: 0, r: 0, at: now(), now: null }; st.pet.mess.r = 10; st.pet.mess.n = 0; got.push(M.trouble(st.pet).id); const r = M.solved(st.pet); ok(r === (i === 15 ? 2 : 0), 'antro lygio pabaiga ' + i + ' ' + r); }
          ok(new Set(got).size === 16 && got.every(id => two.includes(id)), 'antro lygio eilė ' + got); const mix = []; for (let i = 0; i < 32; i++) { st.pet.mess.r = 10; mix.push(M.trouble(st.pet).id); M.solved(st.pet); } ok(new Set(mix).size === 32 && mix[0] !== got[15], 'pramaišiui ne visos ' + new Set(mix).size);
          // knygos puslapiai
          st.pranks = { seen: { fart: 1 }, bag: [] }; st.pet.mess = { d: S.today(), n: 9, r: 0, at: now(), now: null }; await openPet(); press($('.shop-tab[data-cat="pranks"]')); await sl(30); ok($('.prank-lvl[data-lvl="1"].on') && $('.prank-lvl[data-lvl="2"].shut'), 'antras lygis neužrakintas'); press($('.prank-lvl[data-lvl="2"]')); await sl(260); ok($('.prank[data-id="poop"]') && !$('.prank[data-id="bees"]'), 'užrakintas puslapis atsivertė');
          st.pranks = { seen: { ...seen1(), bees: 2 }, bag: [] }; await openPet(); press($('.shop-tab[data-cat="pranks"]')); await sl(30); ok($('.prank-lvl[data-lvl="2"].on') && $$('.prank').length === 16 && $$('.prank.unknown').length === 15 && /1 \/ 16/.test($('.prank-lvl[data-lvl="2"]').textContent), 'antro lygio puslapis'); press($('.prank[data-id="bees"]')); await sl(260); press($('.prank-lvl[data-lvl="1"]')); await sl(30); ok(!$('.prank.unknown') && $('.prank[data-id="poop"]'), 'pirmo lygio puslapis');
          // paskutinė pirmojo lygio išdaiga: pasako, kad yra naujų
          st.pranks = { seen: Object.fromEntries(one.slice(1).map(id => [id, 1])), bag: [] }; st.pet.mess = { d: S.today(), n: 0, r: 0, at: now(), now: { id: one[0], paid: true } }; const said = [], off = __dm.audio.onPhrase(x => x && said.push(x)); await openPet(); await clean(); ok(await until(() => said.includes('pet:mess:lvl2'), 15000), 'nepasakė apie antrą lygį ' + said); off();
        } else {
        // eiliškumas: pirmoji – krūvelė, per 16 – visos skirtingos, pirmoji laukia iškart, kitos – po 4 raundų ar 4 valandų, vėliau – po 10
        st.stars = { test: 900 }; st.spent = 0; st.pranks = { seen: {}, bag: [] }; st.pet = newPet('drakonas', 1); const p = () => st.pet, got = [];
        ok(M.trouble(p())?.id === 'poop', 'pirmoji ' + p().mess.now?.id); ok(M.trouble(p()) === p().mess.now && !M.countRound(p()) && p().mess.r === 0, 'išdaigos kaupiasi');
        for (let i = 0; i < 16; i++) { got.push(p().mess.now.id); const all = M.solved(p()); ok(all === (i === 15 ? 1 : 0), 'visos pamatytos ' + i); if (i === 2) { let r = 0; while (!M.countRound(p()) && r < 30) r++; ok(r === 9, 'ketvirtoji po ' + (r + 1)); } else if (i < 2) { ok(!M.trouble(p()), 'iškart kita'); let r = 0; while (!M.countRound(p()) && r < 30) r++; ok(r === 3, 'kita po ' + (r + 1)); } else { p().mess.r = 10; M.trouble(p()); } }
        ok(new Set(got).size === 16, 'kartojasi ' + got); ok(p().mess.now.id !== got[15], 'ta pati iš eilės');
        M.solved(p()); p().mess.d = '2026-01-02'; ok(M.trouble(p()), 'naują dieną nieko neįvyko'); M.solved(p()); ok(p().mess.n === 1, 'n ' + p().mess.n); p().mess.at -= 4.1 * 3600e3; ok(M.trouble(p()), 'po 4 valandų nieko'); M.solved(p()); p().mess.n = 3; p().mess.at -= 9 * 3600e3; ok(!M.trouble(p()), 'per daug per dieną');
        const young = { ...newPet('vezlys', 1), born: S.today() }; ok(!M.trouble(young), 'ką tik išsirito ir jau išdaiga'); ok(!M.trouble({ ...young, name: null }) && !M.trouble({ ...young, stage: 0 }) && !M.trouble(null), 'kiaušinio išdaiga');
        // raundo žinutė ir ženkliukas
        st.pet = newPet('feniksas', 2); st.pet.mess = { d: S.today(), n: 1, r: 3, at: now(), now: null }; S.takeNotes(); round(); ok(S.takeNotes().some(x => x.say === 'pet:note:mess' && /išdaigą/.test(x.html)), 'nėra žinutės');
        __dm.hub(); ok($('.pet-btn-mark')?.textContent === M.MESS[st.pet.mess.now.id].icon, 'nėra ženkliuko');
        }
        // visos išdaigos lange: kaina nuskaičiuojama vieną kartą, išvaloma pirštu
        st.pranks = { seen: {}, bag: [] }; st.stars = { test: 900 }; st.spent = 0;
        for (const [i, id] of M.MESS_LEVELS[lvl].entries()) {
          const D = M.MESS[id]; st.pet = newPet(A.PET_IDS[lvl ? 15 - i : i], 1 + i % 3); st.pet.mess = { d: S.today(), n: 0, r: 0, at: now(), now: { id, paid: false } }; await openPet();
          ok($$('.mess').length === D.parts(A.bodyDims(st.pet.kind, st.pet.stage)).length && $('.pet-fix'), id + ' nerodoma'); const q = S.purse();
          if (i % 2) press($('.fix-go')); else { at($('.mess'), 'pointerdown'); } await sl(30); ok($$('.overlay.pay:not(.x)').length === 1, id + ' mokėjimų ' + $$('.overlay.pay:not(.x)').length); await pay(D.price);
          ok(S.purse() === q - D.price && st.pet.mess.now?.paid && !$('.pet-fix') && $('.mess-tool'), id + ' nesumokėta ' + (q - S.purse()));
          if (i === 3) { await openPet(); ok($('.mess-tool') && !$('.pet-fix') && S.purse() === q - D.price, 'grįžus prašo mokėti dar kartą'); }
          const n = await clean(); ok(!$('.mess:not(.gone)') && n > 1, id + ' neišsivalo ' + n); ok(!st.pet.mess.now && st.pranks.seen[id] === 1, id + ' neužskaityta'); ok(st.pet.needs.joy.v === 3, id + ' nenudžiugino'); await sl(i % 5 ? 30 : 800);
        }
        if (lvl) return;
        // be žvaigždučių: nieko nenuskaičiuoja, siūlo žaisti
        st.pet = newPet('peleda', 1); st.pet.mess = { d: S.today(), n: 0, r: 0, at: now(), now: { id: 'poop', paid: false } }; st.stars = { test: st.spent + 2 }; await openPet(); press($('.fix-go')); await sl(30); ok(!$('.overlay.pay:not(.x)') && S.purse() === 2 && $('.fix-play'), 'be žvaigždučių'); press($('.fix-play')); await sl(30); ok($('.world-grid'), 'nenuveda žaisti'); st.stars = { test: st.spent + 90 };
        // knyga ir tas pats maistas
        await openPet(); press($('.shop-tab[data-cat="pranks"]')); await sl(20); press($('.prank-lvl[data-lvl="1"]')); await sl(20); ok($$('.prank').length === 16 && !$('.prank.unknown') && /16 \/ 16/.test($('.prank-count').textContent), 'knyga'); press($('.prank[data-id="pot"]')); await sl(420);
        st.pranks = { seen: { fart: 2 }, bag: [] }; st.pet.mess.now = null; st.pet.mess.n = 9; await openPet(); press($('.shop-tab[data-cat="food"]')); await sl(260); press($('.shop-tab[data-cat="pranks"]')); await sl(20); ok($$('.prank.unknown').length === 15 && /1 \/ 16/.test($('.prank-count').textContent), 'nauja knyga'); press($('.prank.unknown'));
        st.pet.mess.now = null; st.pet.mess.n = 9; await openPet(); const food = id => $(`.shop-card[data-id="${id}"]`); let q = S.purse(); press(food('apple')); await until(() => $('.pet-food')); await until(() => !$('.pet-food')); await sl(280); ok(food('apple').classList.contains('same'), 'nepažymėtas tas pats maistas'); press(food('apple')); await sl(60); ok(S.purse() === q - 1 && !$('.pet-food'), 'valgo tą patį'); press(food('carrot')); await until(() => $('.pet-food')); await until(() => !$('.pet-food')); await sl(30); ok(S.purse() === q - 2, 'kito nevalgo');
      });
    } finally { $$('.overlay').forEach(o => o.remove()); [st.pet, st.spent, st.stars, st.missions, st.pranks] = JSON.parse(saved); S.save(); __dm.hub(); }
    return { bad: [...new Set(bad)] };
  };

  // Savaitės misijos: parinkimas, skaičiavimas, dovana, papildomos misijos, tėvų nustatymai
  window.__missiontest = async () => {
    const bad = [], ok = (c, t) => { if (!c) bad.push(t); }, S = __dm.store, st = S.getState(), keys = ['prize', 'misLevel', 'misRepeat'], saved = JSON.stringify([st.missions, st.won, st.stars, st.pet, keys.map(k => st.settings[k] ?? null)]); await __dm.extra;
    const M = await import('/js/missions.js'), ids = Object.keys(M.KINDS), ask = window.confirm;
    M.MISSION_PHRASES.filter(x => !__dm.audio.hasVoice(x)).forEach(x => bad.push('nėra balso ' + x));
    for (const [d, w] of [['2026-12-28', '2026-12-28'], ['2027-01-03', '2026-12-28'], ['2027-01-04', '2027-01-04'], ['2027-03-28', '2027-03-22']]) ok(M.monday(new Date(d + 'T12:00')) === w, 'savaitė ' + d + ' ' + M.monday(new Date(d + 'T12:00')));
    try {
      window.confirm = () => true;
      await errorsOf(bad, async () => {
        st.pet = null; let last = [], seen = new Set();
        for (const lvl of [0, 1, 2]) { st.settings.misLevel = lvl; for (let i = 0; i < 150; i++) { const p = M.plan(last); if (p.length !== 3 || new Set(p.map(x => x.k)).size !== 3 || p.some(x => last.some(y => y.k === x.k)) || p.some(x => x.n !== M.KINDS[x.k].n[lvl])) bad.push('planas ' + JSON.stringify(p)); p.forEach(x => seen.add(x.k)); last = p; } }
        ok(seen.size === ids.length, 'neparenkamos ' + ids.filter(k => !seen.has(k))); st.settings.misLevel = 1;
        for (const k of ids) {
          const K = M.KINDS[k]; (K.games || []).forEach(g => { if (!__dm.GAMES[g]) bad.push(k + ': nėra žaidimo ' + g); }); ok(K.games?.length || K.event, k + ' neskaičiuojama');
          st.missions = { week: M.monday(), list: [{ k, n: 2, have: 0 }], claimed: false, round: 0 }; __dm.hub(); press($('.mis-btn')); await sl(25);
          press($('.mis-card')); ok($('.mis-card.sel'), k + ' nepasirenka'); await sl(255); press($('.mis-card')); await sl(40); ok(!$('.screen.missions') && !$('.world-grid'), k + ' niekur nenuveda');
          if (K.games) S.logRound(K.games[0], 1, 0, 3); else S.emit(K.event); S.logRound('nesamas', 5, 0, 3); ok(st.missions.list[0].have === 1, k + ' suskaičiavo ' + st.missions.list[0].have); if (K.games) S.logRound(K.games.at(-1), 9, 0, 3); else S.emit(K.event);
          const n = S.takeNotes().filter(x => /🎯/.test(x.html)); ok(st.missions.list[0].have === 2 && n.at(-1)?.say === 'mis:all' && M.missionsReady(), k + ' neužsibaigė');
        }
        // dovana su prizu
        st.settings.prize = { text: 'Ledai', icon: '🍦', img: false, voice: false, repeat: false }; st.won = []; await S.mediaPut('prize:img', 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 9 9"/>'); st.settings.prize.img = true;
        st.missions = { week: M.monday(), list: [{ k: 'count', n: 5, have: 0 }, { k: 'draw', n: 1, have: 0 }], claimed: false, round: 0 }; __dm.hub(); press($('.mis-btn')); await until(() => $('.mis-face .pic.photo, .mis-face img')); ok($('.mis-face img') && /Ledai/.test($('.mis-prize').textContent), 'prizas nerodomas'); press($('.mis-gift')); await sl(30); ok(!$('.overlay'), 'dovana atsidarė per anksti');
        S.logRound('count', 5, 0, 3); ok(!M.missionsReady(), 'per anksti'); S.emit('draw'); ok(await until(() => $('.toast.note')), 'nėra pranešimo'); __dm.hub(); ok($('.mis-btn.ready') && $$('.mis-btn-dots .on').length === 2, 'pradžioje nerodo dovanos');
        let q = S.purse(); press($('.mis-btn')); await sl(40); press($('.mis-gift')); ok(await until(() => $('.overlay.prize .next')), 'dovana neatsidaro'); ok(S.purse() === q + 30 && st.won.length === 1 && st.won[0].text === 'Ledai' && !st.settings.prize.text && $('.overlay.prize img'), 'prizas ' + JSON.stringify([S.purse() - q, st.won, st.settings.prize]));
        press($('.overlay.prize .next')); await sl(60); ok($('.mis-more') && /Ledai/.test($('.mis-won')?.textContent), 'nėra papildomų misijų'); S.emit('draw'); ok(st.missions.list[1].have === 1, 'skaičiuoja po dovanos');
        press($('.mis-more')); await sl(60); ok(st.missions.round === 1 && st.missions.list.length === 3 && !st.missions.claimed && /Papildomos/.test($('.world-title').textContent), 'papildomos misijos'); st.missions.list.forEach(x => { x.have = x.n; }); __dm.hub(); q = S.purse(); press($('.mis-btn')); await sl(40); press($('.mis-gift')); ok(await until(() => $('.overlay.prize .next')), 'papildoma dovana'); ok(S.purse() === q + 30 && st.won.length === 1, 'papildomas prizas'); press($('.overlay.prize .next')); await sl(40);
        // kita savaitė: naujos arba tos pačios misijos, prizas kartojamas
        const base = st.missions.base.map(x => x.k); st.missions.week = '2020-01-06'; st.settings.misRepeat = true; ok(String(M.current().list.map(x => x.k)) === String(base) && M.current().list.every(x => !x.have) && !st.missions.claimed, 'nekartoja misijų'); st.settings.misRepeat = false; st.missions.week = '2020-01-06'; ok(M.current().week === M.monday() && M.current().list.length === 3, 'nauja savaitė');
        st.settings.prize = { text: 'Kinas', icon: '🎬', img: false, voice: false, repeat: true }; st.missions.list.forEach(x => { x.have = x.n; }); __dm.hub(); press($('.mis-btn')); await sl(40); press($('.mis-gift')); await until(() => $('.overlay.prize .next')); ok(st.settings.prize.text === 'Kinas' && st.won.length === 2, 'kartojamas prizas dingo'); press($('.overlay.prize .next')); await sl(40);
        // tėvų zona
        st.missions = null; const box = document.body.appendChild(document.createElement('div')), body = box.appendChild(document.createElement('div')); box.style.cssText = 'position:fixed;inset:0;z-index:90;overflow:auto;background:#fff'; const b = t => $$('button', body).find(x => x.textContent.includes(t));
        M.missionsTab(body); ok($$('.p-line.yes', body).length === 2 && $$('.p-mis', body).length === 3, 'tėvų skirtukas'); b('Atiduota').click(); ok(st.won.filter(w => w.given).length === 1 && $$('.p-line.yes', body).length === 1, 'atiduota');
        const n1 = st.missions.list[0].n; b('+').click(); ok(st.missions.list[0].n > n1, 'nedidina'); b('−').click(); ok(st.missions.list[0].n === n1, 'nemažina'); b('Pridėti').click(); b('Pridėti').click(); ok(st.missions.list.length === 5 && b('Pridėti').disabled && new Set(st.missions.list.map(x => x.k)).size === 5, 'pridėjimas'); b('🗑').click(); ok(st.missions.list.length === 4, 'trynimas'); b('Parinkti').click(); ok(st.missions.list.length === 3, 'parinkti kitas');
        const sel = $('.p-mis select', body), to = [...sel.options].find(o => !o.disabled && !o.selected); sel.value = to.value; sel.dispatchEvent(new Event('change')); ok(st.missions.list[0].k === to.value, 'misijos keitimas'); const inp = $('.p-text', body); inp.value = '  Žygis <b>su</b> seneliais '; inp.dispatchEvent(new Event('change')); ok(st.settings.prize.text === 'Žygis <b>su</b> seneliais', 'prizo tekstas');
        b('🍕').click(); ok(st.settings.prize.icon === '🍕' && $('.p-text', body).value === 'Žygis <b>su</b> seneliais', 'ženkliukas'); while ($('.p-mis', body)) b('🗑').click(); box.remove(); __dm.hub(); press($('.mis-btn')); await sl(40); ok($('.mis-none') && !$('.mis-gift.ready') && $('.mis-what b').textContent.includes('<b>'), 'be misijų');
      });
    } finally { window.confirm = ask; $$('.overlay, .toast').forEach(o => o.remove()); let s; [st.missions, st.won, st.stars, st.pet, s] = JSON.parse(saved); keys.forEach((k, i) => { if (s[i] === null) delete st.settings[k]; else st.settings[k] = s[i]; }); S.save(); await S.mediaDel('prize:img'); __dm.hub(); }
    return { bad: [...new Set(bad)] };
  };

  // Mano knygelės (reikia mikrofono – tinka ir netikras: naršyklė su --use-fake-device-for-media-stream)
  window.__booktest = async () => {
    const bad = [], ok = (c, t) => { if (!c) bad.push(t); }, S = __dm.store, st = S.getState(), saved = JSON.stringify([st.stars, st.pet, st.missions, st.spent]), had = new Set(await S.mediaKeys()); await __dm.extra;
    const B = await import('/js/book.js'), mine = async () => (await S.mediaKeys()).filter(k => /^book:/.test(k) && !had.has(k)), click = n => n.click(), books = async () => { __dm.app.go('books'); await sl(150); };
    B.BOOK_PHRASES.filter(x => !__dm.audio.hasVoice(x)).forEach(x => bad.push('nėra balso ' + x));
    try {
      await errorsOf(bad, async () => {
        st.pet = { kind: 'drakonas', color: 1, stage: 2, g: 30, name: 0, needs: { food: { t: Date.now(), v: 4 }, clean: { t: Date.now(), v: 4 }, joy: { t: Date.now(), v: 4 } }, own: [], wear: {}, place: 'yard', day: null };
        __dm.app.go('own:stories'); press($('.bk-banner')); await sl(150); click($('.bk-new')); await sl(40); press($('.ok-btn')); ok($$('.bk-pick').length === 9, 'be veikėjų nepraleidžia');
        let n = 0; for (const t of ['family', 'friends', 'tale', 'animals']) { press($(`.bk-tabs [data-id="${t}"]`)); await sl(10); for (const p of $$('.bk-pick').map(x => x.dataset.p)) { click($(`.bk-pick[data-p="${p}"]`)); n++; ok($(`.bk-pick[data-p="${p}"]`).classList.contains('on'), p + ' nepasirenka'); } } ok(n === 58 && $$('.bk-slot > *').length === 3, 'veikėjai ' + n);
        press($('.bk-tabs [data-id="family"]')); await sl(10); $$('.bk-slot > *').forEach(() => {}); click($('.bk-pick[data-p="@senelis"]')); click($('.bk-pick[data-p="@mociute"]')); press($('.bk-tabs [data-id="friends"]')); await sl(10); click($('.bk-pick[data-p^="pet:"]')); await sl(260); press($('.ok-btn')); await sl(40);
        ok($$('.bk-place').length === 21, 'vietos ' + $$('.bk-place').length); click($('.bk-place[data-bg="mountain"]')); await sl(60);
        const key = (await mine())[0], load = () => S.mediaGet(key); let b = await load(); ok(b && b.pages.length === 5 && B.titleOf(b) === 'Pasaka apie senelį, močiutę ir drakoniuką', 'pavadinimas ' + (b && B.titleOf(b)));
        // tempimas, dydis, apvertimas, šalinimas
        const sheet = $('.bp.big'), R = sheet.getBoundingClientRect(), one = $$('.bi', sheet)[0], r = one.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2; ok(Math.abs(cx - R.left - R.width * .22) < 3, 'padėtis ' + (cx - R.left) / R.width);
        ev(one, 'pointerdown', cx, cy); ev(one, 'pointermove', cx + R.width * .2, cy - R.height * .3); ev(one, 'pointerup', cx, cy); ok(Math.abs(one._it.x - 42) < 1 && Math.abs(one._it.y - 36) < 1 && $('.bk-tools.show'), 'tempimas ' + one._it.x + ' ' + one._it.y);
        const tool = k => press($(`.bk-tools [data-k="${k}"]`)); tool(1); ok(one._it.s === 50, 'didinimas ' + one._it.s); tool(0); ok(one._it.f && one.classList.contains('flip'), 'apvertimas');
        for (const t of ['heroes', 'things']) { press($(`.bk-tab[data-id="${t}"]`)); await sl(20); for (const x of $$('.bk-tray .bk-pick').slice(0, 12)) click(x); await sl(20); } ok($$('.bi', sheet).length === 20, 'daiktų riba ' + $$('.bi', sheet).length); press($('.bk-tab[data-id="things"]')); await sl(20); for (let i = 0; i < 16; i++) { await sl(255); if (i === 2) break; } ev($$('.bi', sheet).at(-1), 'pointerdown', 0, 0); tool('null'); ok($$('.bi', sheet).length === 19, 'nešalina');
        // fonas, nuosavas piešinys
        press($('.bk-tab[data-id="places"]')); await sl(20); ok($$('.bk-tray [data-bg]').length === 21, 'fonai'); click($('.bk-tray [data-bg="space"]')); ok(!$('.bk-tray.open'), 'lentynėlė neužsidaro');
        const cv = document.createElement('canvas'); cv.width = 160; cv.height = 100; cv.getContext('2d').fillRect(10, 10, 60, 60); const blob = await new Promise(f => cv.toBlob(f)); await S.mediaPut('draw:9999999999999', { blob, thumb: blob, day: S.today() });
        click($$('.bk-thumb')[1]); await sl(20); press($('.bk-tab[data-id="draws"]')); ok(await until(() => $('.bk-tray img'), 3000), 'nėra piešinių'); click($('.bk-tray .bk-pick')); ok($('.bp.big .bp-draw'), 'piešinys netapo fonu');
        // balsas trijuose lapuose
        for (const i of [0, 1, 2]) { click($$('.bk-thumb')[i]); await sl(260); press($('.bk-mic')); ok(await until(() => $('.bk-mic.on'), 4000), 'neįrašinėja ' + i); await sl(1100); press($('.bk-mic')); ok(await until(() => $$('.bk-thumb')[i].querySelector('u'), 4000), 'neįrašyta ' + i); await sl(60); } ok($('.bk-ok.ready'), 'varnelė neparuošta');
        // lapai: pridėti iki 12, ištrinti (tik paspaudus du kartus)
        for (let i = 0; i < 9; i++) { click($('.bk-plus')); await sl(15); } ok($$('.bk-thumb:not(.bk-plus)').length === 12, 'lapų ' + $$('.bk-thumb').length); await sl(260); press($('.bk-del')); ok($$('.bk-thumb:not(.bk-plus)').length === 12, 'ištrynė iš karto'); await sl(40); press($('.bk-del.sure')); await sl(30); ok($$('.bk-thumb:not(.bk-plus)').length === 11, 'lapas neištrintas');
        const q = S.purse(); S.takeNotes(); st.missions = { week: st.missions?.week, list: [{ k: 'book', n: 1, have: 0 }], claimed: false, round: 0 }; st.missions.week = (await import('/js/missions.js')).monday(); press($('.bk-ok')); ok(await until(() => $('.bk-done .next')), 'nesibaigė'); ok(S.purse() === q + 5 && /Misija/.test($('.reward-notes')?.textContent), 'atlygis ' + (S.purse() - q)); await sl(100);
        b = await load(); ok(b.done && b.pages.length === 11 && b.pages.filter(p => p.voice instanceof Blob).length === 3 && b.pages[1].draw instanceof Blob && b.pages[0].bg === 'space' && b.pages[0].items.some(x => x.f), 'išsaugota ' + JSON.stringify(b.pages.map(p => [p.bg, !!p.voice, p.items.length])));
        // skaitymas
        press($('.bk-done .next')); await sl(80); ok($('.bk-sheet.cover') && $$('.bk-dots i').length === 13, 'viršelis'); for (let i = 1; i < 13; i++) { await sl(255); press($('.bk-read .next')); await until(() => $$('.bk-dots i')[i].classList.contains('on'), 3000); ok($$('.bk-sheet').length === 1, 'lapai lieka ' + i); } ok($('.bk-sheet.last'), 'nėra pabaigos');
        const stage = $('.bk-stage'); ev(stage, 'pointerdown', 100, 100); ev(stage, 'pointerup', 300, 100); await until(() => $$('.bk-dots i')[11].classList.contains('on'), 3000); ok($$('.bk-dots i')[11].classList.contains('on'), 'braukimas atgal'); ev(stage, 'pointerdown', 300, 100); ev(stage, 'pointerup', 100, 100); await until(() => $('.bk-sheet.last'), 3000); await sl(260); press($('.bk-read .next')); ok(await until(() => $$('.bk-dots i')[0].classList.contains('on'), 3000), 'iš pabaigos į pradžią');
        // taisymas po baigimo žvaigždučių nebeduoda; trynimas – du paspaudimai
        await sl(100); press($$('.world-top .tool')[0]); await sl(60); ok($('.bk-ok'), 'nėra taisymo'); const q2 = S.purse(); press($('.bk-ok')); await sl(120); ok($('.bk-read') && S.purse() === q2, 'taisymas'); await books(); ok($(`.bk-cover[data-id="${key}"]`), 'nėra lentynoje'); click($(`.bk-cover[data-id="${key}"]`)); await sl(60); press($('.bk-del')); await sl(255); ok(await load(), 'ištrynė iš karto'); press($('.bk-del.sure')); await sl(200); ok(!(await load()) && $('.bk-shelf'), 'neištrinta');
        // išėjus neužbaigta knygelė lieka su ženkleliu, o įrašas – joje
        click($('.bk-new')); await sl(40); click($('.bk-pick')); press($('.ok-btn')); await sl(40); click($('.bk-place')); await sl(260); press($('.bk-mic')); await until(() => $('.bk-mic.on'), 4000); await sl(900); press($('.btn.home')); await sl(400); const k2 = (await mine())[0], b2 = await S.mediaGet(k2); ok(b2 && !b2.done && b2.pages[0].voice, 'išėjus įrašas dingo'); await books(); ok($(`.bk-cover[data-id="${k2}"] .bk-mark`), 'nėra ženklelio'); click($(`.bk-cover[data-id="${k2}"]`)); await sl(60); ok($('.bk-mic'), 'nebaigta neatsidaro taisyti');
        // mikrofonas uždraustas
        const g = navigator.mediaDevices.getUserMedia; navigator.mediaDevices.getUserMedia = () => Promise.reject(new Error('x')); await sl(260); press($('.bk-mic')); await sl(80); ok(!$('.bk-mic.on'), 'įrašinėja be mikrofono'); delete navigator.mediaDevices.getUserMedia; if (navigator.mediaDevices.getUserMedia !== g) navigator.mediaDevices.getUserMedia = g;
      });
    } finally { __dm.hub(); await sl(300); $$('.overlay').forEach(o => o.remove()); for (const k of [...await mine(), 'draw:9999999999999']) await S.mediaDel(k); [st.stars, st.pet, st.missions, st.spent] = JSON.parse(saved); S.save(); __dm.hub(); }
    return { bad: [...new Set(bad)] };
  };

  // Trumpas garso įrašas (WAV) – vietoj mikrofono
  const beep = (f, sec = 0.4) => { const n = Math.round(8000 * sec), b = new DataView(new ArrayBuffer(44 + n * 2)), w = (o, s) => [...s].forEach((c, i) => b.setUint8(o + i, c.charCodeAt(0))); w(0, 'RIFF'); b.setUint32(4, 36 + n * 2, true); w(8, 'WAVEfmt '); b.setUint32(16, 16, true); b.setUint16(20, 1, true); b.setUint16(22, 1, true); b.setUint32(24, 8000, true); b.setUint32(28, 16000, true); b.setUint16(32, 2, true); b.setUint16(34, 16, true); w(36, 'data'); b.setUint32(40, n * 2, true); for (let i = 0; i < n; i++) b.setInt16(44 + i * 2, 9000 * Math.sin(i * f * 6.283 / 8000), true); return new Blob([b], { type: 'audio/wav' }); };
  const photo = (w, h, c) => { const k = document.createElement('canvas'); k.width = w; k.height = h; const g = k.getContext('2d'); g.fillStyle = c; g.fillRect(0, 0, w, h); return k.toDataURL('image/jpeg'); };
  // Pagyrimai: balsai (ar negarsu, ar ne tušti), „maišeliai“, serijos, pagyrimas po klaidos, tėvų įrašai, raundo pabaiga; visi vedliai
  window.__praisetest = async () => {
    const bad = [], ok = (c, t) => { if (!c) bad.push(t); }, S = __dm.store, st = S.getState(), P = __dm.praise, A = __dm.audio, M = await import('/js/mascots.js'), D = await import('/js/data.js'), H = await import('/js/home-art.js'); await __dm.extra;
    const saved = JSON.stringify([st.said, st.mascot, st.home, st.stars]), kindOf = id => id.replace(/:\d+$/, ''), long = id => !/^okd?:/.test(id);
    try {
      await errorsOf(bad, async () => {
        const ids = P.allIds(), n = P.KINDS.map(k => ids.filter(i => kindOf(i) === k).length), size = k => ids.filter(i => kindOf(i) === k).length;
        ok(ids.length >= 320, 'pagyrimų tik ' + ids.length); P.KINDS.forEach((k, i) => ok(n[i] >= 3 || /^prw:(family|jokes|stories|duel)$/.test(k), `${k}: tik ${n[i]}`)); M.MASCOTS.forEach(m => ok(size('prm:' + m.id) === 6 && A.hasVoice('mas:' + m.id), 'vedlio balsas ' + m.id));
        for (const w of new Set(Object.values(__dm.GAMES).map(g => g.world))) ok(size('prw:' + w) >= 3 || w === 'family' || w === 'stories', 'skyrius be pagyrimų ' + w);
        // kiekvienas įrašas: ne tyla ir protinga trukmė
        const packs = {}; for (const f of ['index', 'extra']) packs[f] = [await (await fetch(`audio/${f}.json`)).json(), await (await fetch(`audio/${f === 'index' ? 'pack' : f}.bin`)).arrayBuffer()];
        await Promise.all([...ids, ...Array.from({ length: 12 }, (_, i) => 'no:' + (i + 1)), ...M.MASCOTS.map(m => 'mas:' + m.id)].map(async id => {
          const [ix, bin] = Object.values(packs).find(p => p[0][id]) || []; if (!ix) return ok(false, 'nėra įrašo ' + id);
          const b = await A.audioCtx().decodeAudioData(bin.slice(ix[id][0], ix[id][0] + ix[id][1])), d = b.getChannelData(0); let e = 0; for (let i = 0; i < d.length; i += 4) e += d[i] * d[i];
          const rms = Math.sqrt(e / (d.length / 4)); ok(rms > 0.012 && b.duration > 0.35 && b.duration < 9, `${id}: garsumas ${rms.toFixed(4)}, ${b.duration.toFixed(1)} s`);
        }));
        // nepasikartoja, kol nenuskamba visi
        st.said = {}; for (const k of ['ok', 'prf', 'no', 'endp']) { const all = k === 'no' ? 12 : size(k), a = Array.from({ length: all * 3 }, () => P.draw(k)); for (let r = 0; r < 3; r++) ok(new Set(a.slice(r * all, r * all + all)).size === all, k + ' kartojasi'); ok(a.every((x, i) => x !== a[i + 1]), k + ' du kartus iš eilės'); }
        ok(P.draw('nera') === null, 'nesama rūšis');
        // serijos ir ilgi pagyrimai
        P.resetStreak(); const got = Array.from({ length: 20 }, () => P.forAnswer({ world: 'numbers' })), marks = got.map((g, i) => g.streak && [i + 1, g.streak, kindOf(g.id)].join()).filter(Boolean).join(' ');
        ok(marks === '3,3,prs:3 5,5,prs:5 10,10,prs:10 15,15,prs:more 20,20,prs:more', 'serijos ' + marks); got.forEach((g, i) => ok(!i || got[i].streak || !(long(got[i].id) && long(got[i - 1].id)), 'du ilgi iš eilės ' + got[i - 1]?.id + ' ' + g.id));
        const r = P.forAnswer({ world: 'numbers', retried: true }); ok(kindOf(r.id) === 'prt' && !r.streak, 'po klaidos ' + r.id); const after = [1, 2, 3].map(() => P.forAnswer({ world: 'abc' }).streak).join(); ok(after === '0,0,3', 'serija po klaidos ' + after);
        // temos ir vedlio pagyrimai
        for (const m of ['lape', 'traktorius']) { st.mascot = m; const kinds = {}; for (let i = 0; i < 400; i++) { P.resetStreak(); const k = kindOf(P.forAnswer({ world: 'english' }).id); kinds[k] = (kinds[k] || 0) + 1; } ok(kinds['prm:' + m] > 40 && kinds['en:pr'] > 60 && kinds['prw:english'] > 25 && kinds.prf > 25 && kinds.prh > 3 && !Object.keys(kinds).some(k => k.startsWith('prm:') && k !== 'prm:' + m || k.startsWith('prw:') && k !== 'prw:english'), JSON.stringify(kinds)); }
        // tėvų įrašai
        const buf = () => A.audioCtx().createBuffer(1, 2400, 24000), recs = [buf(), buf(), buf()]; A.setRecordings(recs); let hits = []; for (let i = 0; i < 600; i++) { P.resetStreak(); const x = P.forAnswer({}).id; if (recs.includes(x)) hits.push(recs.indexOf(x)); } A.setRecordings([]);
        ok(hits.length > 120 && hits.length < 250 && [0, 1, 2].every(i => Math.abs(hits.filter(h => h === i).length - hits.length / 3) < 2), 'tėvų įrašai ' + hits.length);
        // raundo pabaiga
        for (const [s, short, re] of [[3, 0, /^endp:/], [2, 0, /^end:/], [1, 0, /^endk:/], [3, 1, /^(prf|okd):/]]) for (let i = 0; i < 12; i++) ok(re.test(P.endId(s, short)), 'pabaiga ' + s);
        // vedliai: kortelės, prisistatymas, garsas, kepurės, maistas
        const { CATALOG } = await import('/js/home.js'); st.mascot = 'giliukas'; __dm.hub(); press($('.mas-change')); await sl(120); ok($$('.mas-card').length === M.MASCOTS.length && M.MASCOTS.length === 18, 'kortelių ' + $$('.mas-card').length);
        const said = []; const off = A.onPhrase(p => p && said.push(p));
        for (const m of M.MASCOTS) { const c = $(`.mas-card[data-id="${m.id}"]`); said.length = 0; press(c); ok(M.mascotId() === m.id && c.classList.contains('cur') && $$('.cur').length === 1, m.id + ' nepasirinktas'); await sl(90); ok(said[0] === 'mas:' + m.id, m.id + ' prisistatė ' + said[0]); if (m.id === 'panda') { await sl(280); said.length = 0; press(c); await sl(90); ok(/^prm:panda:/.test(said[0]), 'antras paspaudimas ' + said[0]); }
          for (const h of Object.keys(H.HATS)) { const s = M.mascotSVG(m.id, h), d = new DOMParser().parseFromString(s, 'image/svg+xml'); ok(!d.querySelector('parsererror') && !/NaN|undefined/.test(s) && d.querySelector('.mouth-open') && d.querySelector('.mouth-closed') && d.querySelectorAll('.pupil').length === 2, `${m.id} su ${h}`); } }
        off(); press($('.mas-done')); await sl(60); ok(__dm.route() === 'hub' && $('.hub-guide .mascot').dataset.id === M.MASCOTS[17].id, 'pradžioje kitas vedlys');
        for (const m of M.MASCOTS) { st.mascot = m.id; __dm.home('food'); await sl(20); ok($$('.shop-card .fav').length === 1, m.id + ' be mėgstamo maisto'); } ok(CATALOG, 'katalogas');
        // tėvų zona
        const { openParent } = await import('/js/parent.js'); openParent({ onClose: __dm.hub, tab: 'Pagyrimai' }); await sl(60); $('.p-hear .p-btn').click(); ok($('.p-heard').textContent.length > 4, 'tėvų zonos pavyzdys'); A.stop();
      });
    } finally { [st.said, st.mascot, st.home, st.stars] = JSON.parse(saved); S.save(); $$('.overlay').forEach(o => o.remove()); __dm.hub(); }
    return { bad: bad.slice(0, 40), badCount: bad.length };
  };
  // Serijos ženklelis tikrame raunde
  window.__streaktest = async () => {
    const seen = [], mo = new MutationObserver(l => l.forEach(m => m.addedNodes.forEach(n => { if (n.classList?.contains('streak')) seen.push(n.textContent); }))); mo.observe(document.body, { childList: true, subtree: true });
    __dm.praise.resetStreak(); const said = [], off = __dm.audio.onPhrase(p => p && said.push(p)); const r = await window.__autotest(['clock', 'count'], [1]); mo.disconnect(); off();
    return { seen, praise: said.filter(x => /^(ok|okd|pr[a-z]|end)/.test(x)), rounds: r.map(x => [x.id, x.ok, x.notes]) };
  };
  window.__familytest = async () => {
    const bad = [], ok = (c, t) => { if (!c) bad.push(t); }, S = __dm.store, st = S.getState(), had = new Set(await S.mediaKeys()), ready = st.settings.famReady; await __dm.extra;
    const F = await import('/js/family.js'), { openParent } = await import('/js/parent.js'), conf = window.confirm; F.FAMILY_PHRASES.filter(x => !__dm.audio.hasVoice(x)).forEach(x => bad.push('nėra balso ' + x));
    const round = async own => {
      world('family'); await sl(150); press($('.fam-start .play')); const seen = [];
      ok(await until(() => { const b = $('.choices:not(.solved)'), q = $('.quiz-q'); if (b && q && !q.__s) { q.__s = 1; seen.push(q.textContent + (q.querySelector('img') ? '[foto]' : '')); const g = $$('.choice', b); if (g.filter(x => x.dataset.ok === '1').length !== 1 || g.length < 2) bad.push('atsakymai: ' + q.textContent); if (/undefined|null/.test(b.textContent + q.textContent)) bad.push('undefined: ' + q.textContent); press(g.find(x => x.dataset.ok === '0')); press(g.find(x => x.dataset.ok === '1')); } return $('.overlay.reward .next'); }, 40000), 'raundas nesibaigė');
      press($('.overlay.reward .next')); ok(await near(() => $('.fam-start')), 'negrįžo į šeimos langą'); await sl(50); ok(new Set(seen).size === seen.length, 'kartojasi ' + seen); return seen;
    };
    await errorsOf(bad, async () => {
      window.confirm = () => true; const n0 = (await F.questions()).length;
      if (!n0) { delete st.settings.famReady; const a = await round(); ok(a.length === 6, 'paruoštų klausimų ' + a.length); }
      const btn = t => $$('.p-body button').find(b => b.textContent.includes(t)), type = (i, v) => { const x = $$('.p-form .p-text')[i]; x.value = v; x.dispatchEvent(new Event('input')); };
      openParent({ onClose: __dm.hub, tab: 'Klausimai' }); await sl(80); btn('Naujas klausimas').click(); btn('Išsaugoti').click(); ok(/Parašykite klausimą/.test($('.p-err').textContent), 'priimtas tuščias klausimas');
      type(0, 'Kur gyvena močiutė <b>Sandra</b>?'); type(1, 'Kaune'); btn('Išsaugoti').click(); ok(/dviejų/.test($('.p-err').textContent), 'priimtas vienas atsakymas'); type(3, 'Vilniuje'); const r = $$('.p-ans input[type=radio]'); r[1].checked = true; r[1].dispatchEvent(new Event('change')); btn('Išsaugoti').click(); ok(/tuščias/.test($('.p-err').textContent), 'teisingas – tuščias');
      const sel = $$('.p-ans select')[1]; sel.value = 'mociute'; sel.dispatchEvent(new Event('change')); ok($$('.p-form .p-text')[0].value.includes('Sandra') && $$('.p-ans.ok .avatar').length === 1, 'pasirinkus narį dingo tekstas'); btn('Išsaugoti').click(); await until(() => $$('.p-fq').length === n0 + 1, 3000);
      ok($$('.p-fq').length === n0 + 1 && $('.p-fq').textContent.includes('<b>Sandra</b>'), 'klausimas neišsaugotas arba netinkamai rodomas'); const q = (await F.questions()).at(-1); ok(q.a.length === 3 && q.ok === 1 && q.a[1].who === 'mociute', 'blogai išsaugota ' + JSON.stringify(q));
      await S.mediaPut('fq:9000000000001', { q: 'Kas čia nuotraukoje?', img: photo(900, 600, '#8ac'), voice: beep(500), a: [{ t: '', img: photo(300, 300, '#f00'), voice: beep(300) }, { t: 'Šuo', img: null, voice: beep(700) }], ok: 0 });
      await S.mediaPut('fq:9000000000002', { q: '', img: null, voice: beep(440), a: ['Taip', 'Ne', 'Gal', 'Nežinau'].map(t => ({ t })), ok: 3 });
      st.settings.famReady = false; const b = await round(); ok(b.length === n0 + 3 && b.some(x => x.includes('[foto]')) && b.includes('👂') && b.some(x => x.includes('<b>')), 'savi klausimai ' + JSON.stringify(b)); st.settings.famReady = true; const c = await round(); ok(c.length === 6, 'mišrus raundas ' + c.length);
      openParent({ onClose: __dm.hub, tab: 'Klausimai' }); await until(() => $$('.p-fq').length === n0 + 3, 3000); $$('.p-fq')[n0].querySelector('.p-btn').click(); ok($$('.p-form .p-text')[1].value === 'Kaune' && $$('.p-ans')[1].classList.contains('ok'), 'taisant kiti duomenys'); btn('Atšaukti').click(); await until(() => $$('.p-fq').length === n0 + 3, 3000); $$('.p-fq')[n0].querySelector('.ghost').click(); await until(() => $$('.p-fq').length === n0 + 2, 3000); ok($$('.p-fq').length === n0 + 2, 'neištrinta');
    });
    window.confirm = conf; for (const k of await S.mediaKeys()) if (/^fq:/.test(k) && !had.has(k)) await S.mediaDel(k); if (ready === undefined) delete st.settings.famReady; else st.settings.famReady = ready; S.save(); __dm.hub();
    return { bad };
  };

  window.__learntest = async () => {
    const bad = [], ok = (c, t) => { if (!c) bad.push(t); }, S = __dm.store, st = S.getState(), L = await import('/js/learn.js'), { openParent } = await import('/js/parent.js'), saved = JSON.stringify([st.learn, st.log, st.days]);
    try {
      st.learn = {}; st.log = {}; openParent({ onClose: __dm.hub, tab: 'Ataskaita' }); ok(/Duomenų dar nėra/.test($('.p-body').textContent), 'tuščia ataskaita');
      for (const c of 'AEIOUM') for (let i = 0; i < 3; i++) L.note('l:' + c, true); for (let i = 0; i < 2; i++) { L.note('l:Š', false, 'l:Ž'); L.note('l:Ž', false, 'l:Š'); L.note('n:7', false); } L.note('s:MA', true);
      ok(L.stateOf('l:A') === 'got' && L.stateOf('l:Š') === 'hard' && L.stateOf('s:MA') === 'learning' && L.stateOf('l:B') === 'new', 'būsenos'); ok(L.confusedWith('l:Š')[0] === 'l:Ž', 'painiojama pora');
      const { LETTERS } = await import('/js/data.js'); let hard = 0, a = 0; for (let i = 0; i < 600; i++) { const s = L.sample(LETTERS, 6, x => 'l:' + x.ch); if (s.length !== 6 || new Set(s).size !== 6) { ok(false, 'pasikartoja'); break; } hard += s.some(x => x.ch === 'Š'); a += s.some(x => x.ch === 'A'); } ok(hard > a * 2, `sunkios ${hard}, išmoktos ${a} iš 600`);
      S.logRound('count', 5, 0, 3); S.logRound('count', 5, 0, 3); S.logRound('abc', 6, 5, 1); S.logRound('abc', 6, 5, 1); openParent({ onClose: __dm.hub, tab: 'Ataskaita' }); const t = $('.p-body').innerText;
      ok(/išmoko 6 raides \(A, E, I, O, U, M\)/.test(t) || /išmoko 6 raides \(/.test(t), 'išmoktos: ' + t.slice(0, 300)); ok(/painioja Š su Ž/.test(t), 'poros'); ok(/sekasi: 7/.test(t), 'sunkus skaičius'); ok(/4 raundus/.test(t) && /⭐ 8/.test(t), 'raundai'); ok($$('.p-keys .got').length === 6 && $$('.p-keys .hard').length === 3, 'spalvų lentelė');
      for (const [n, w] of [[1, 'a'], [2, 'b'], [10, 'c'], [11, 'c'], [21, 'a'], [25, 'b'], [30, 'c']]) ok(L.plural(n, ['a', 'b', 'c']) === w, 'linksnis ' + n);
    } catch (e) { bad.push('KLAIDA: ' + e.message + (e.stack || '').split('\n')[1]); }
    [st.learn, st.log, st.days] = JSON.parse(saved); S.save(); __dm.hub(); return { bad };
  };

  window.__parallel = async (n = 4, ids = Object.keys(__dm.GAMES), levels = [1, 2, 3, 4, 5]) => {
    // failo turinys – iš window.__autotestCode arba iš puslapyje įdėto <script src="…autotest.js">
    const code = window.__autotestCode || await (await fetch([...document.scripts].find(s => /autotest/.test(s.src)).src)).text();
    document.querySelectorAll('.at-frame').forEach(f => f.remove());
    const frames = await Promise.all(Array.from({ length: n }, async (_, k) => {
      const f = document.createElement('iframe');
      f.className = 'at-frame';
      f.style.cssText = `position:fixed;z-index:999;width:1280px;height:800px;border:0;transform-origin:0 0;transform:scale(.38);left:${(k % 2) * 500}px;top:${Math.floor(k / 2) * 320}px`;
      f.src = location.pathname; document.body.appendChild(f);
      await new Promise(r => (f.onload = r)); while (!f.contentWindow.__dm) await sl(50);
      const w = f.contentWindow; w.eval(code);
      const st = w.AudioBufferSourceNode.prototype.start;
      w.AudioBufferSourceNode.prototype.start = function (...a) { this.playbackRate.value = SPEED; return st.apply(this, a); };
      w.__autotest(ids.filter((_, i) => i % n === k), levels);
      return w;
    }));
    window.__par = () => { const all = frames.flatMap(w => w.__results || []); return { finished: frames.every(w => w.__finished), n: all.length, bad: all.filter(r => !r.ok || r.notes.length), quiet: all.filter(r => r.praise < r.total).map(r => `${r.id}${r.lvl}: ${r.praise}/${r.total}`) }; };
  };

  // Vienas sprendėjo žingsnis: atlieka tai, ko šiuo metu prašo ekranas
  async function step(mod, notes) {
    if (/undefined|NaN|null/.test($('.stage')?.textContent || '')) notes.push('undefined ekrane');
    const box = $('.choices:not(.solved)'), canvas = $('.trace-canvas'), puz = $('.puzzle');
    try {
      if (box) {
        const all = $$('.choice', box), good = all.filter(c => c.dataset.ok === '1');
        if (good.length !== 1) notes.push('teisingų: ' + good.length);
        if (all.some(c => !c.textContent.trim() && !c.querySelector('svg,img,.blob,.drops,[style]'))) notes.push('tuščias pasirinkimas');
        if (box.classList.contains('guess')) { press(++guesses % 2 ? good[0] : all.find(c => c !== good[0])); if (!box.classList.contains('solved')) notes.push('spėjimas nepriimtas'); return; }
        $$('.count-item').forEach(press);
        if (!tried.has(box) && $$('.dots i.on').length === 0) { const bad = all.find(c => c.dataset.ok === '0'); press(bad); if (!bad.classList.contains('off')) notes.push('bloga neišjungta'); }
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
    } catch (e) { notes.push('testas: ' + e.message); }
  }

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
        const t0 = performance.now(); r.praise = 0;
        const offPraise = __dm.audio.onPhrase(p => { if (/^(ok|okd|pr[fhmstw]|en:pr):/.test(p || '')) r.praise++; });
        while (performance.now() - t0 < 45000) {
          if ($('.overlay.reward')) { r.ok = true; break; }
          await step(mod, r.notes);
          await sl(40);
        }
        offPraise(); r.dots = $$('.dots i.on').length; r.ms = Math.round(performance.now() - t0);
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
