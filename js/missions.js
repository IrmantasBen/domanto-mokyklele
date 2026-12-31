// Savaitės misijos: trys (arba tėvų parinktos) užduotys nuo pirmadienio iki sekmadienio. Įvykdžius visas atsidaro dovana:
// žvaigždutės ir tėvų sugalvotas prizas (užrašas, nuotrauka, balso įrašas – Tėvų zonoje, skirtuke „Misijos“).
// Atlikus savaitės misijas, galima gauti papildomų – už jas tik žvaigždutės.
// Frazės: mis:k:<misija>, mis:* – visa kita.
import * as audio from './audio.js';
import * as store from './store.js';
import { WORLDS, pick, shuffle } from './data.js';
import { plural } from './learn.js';
import { weight } from './adventure.js';
import { el, button, animate, confetti, overlay } from './ui.js';
import { pic } from './art.js';
import { mascot } from './mascots.js';
import { button as pbutton, recorder, photoButton } from './parent-kit.js';

const TASKS = ['užduotis', 'užduotys', 'užduočių'], gamesOf = (...ids) => ids.flatMap(id => WORLDS.find(w => w.id === id).games);
// games – kurių žaidimų užduotys skaičiuojamos, event – koks įvykis; n – kiek reikia (lengviau, vidutiniškai, sunkiau); go – kur nuveda mygtukas
export const KINDS = {
  read: { icon: '📖', title: 'Skaityk žodžius', units: ['žodis', 'žodžiai', 'žodžių'], games: ['who', 'syl', 'word', 'build'], n: [10, 20, 30], go: 'world:reading', core: 'reading' },
  count: { icon: '🔢', title: 'Skaičiuok', units: TASKS, games: gamesOf('numbers'), n: [10, 20, 30], go: 'world:numbers', core: 'numbers' },
  letters: { icon: '🔤', title: 'Ieškok raidžių', units: TASKS, games: gamesOf('letters'), n: [10, 20, 30], go: 'world:letters', core: 'letters' },
  write: { icon: '✏️', title: 'Rašyk raides ir skaičius', units: TASKS, games: gamesOf('writing'), n: [5, 10, 20], go: 'world:writing', core: 'writing' },
  shapes: { icon: '🔺', title: 'Pažink figūras ir spalvas', units: TASKS, games: gamesOf('shapes'), n: [10, 15, 25], go: 'world:shapes' },
  memory: { icon: '🧠', title: 'Lavink atmintį', units: TASKS, games: gamesOf('memory'), n: [5, 10, 15], go: 'world:memory' },
  logic: { icon: '🧩', title: 'Spręsk galvosūkius', units: TASKS, games: gamesOf('logic'), n: [10, 15, 25], go: 'world:logic' },
  science: { icon: '🔬', title: 'Daryk bandymus', units: ['bandymas', 'bandymai', 'bandymų'], games: gamesOf('science'), n: [5, 10, 15], go: 'world:science' },
  daily: { icon: '🏡', title: 'Laikrodis ir parduotuvė', units: TASKS, games: gamesOf('daily'), n: [5, 10, 15], go: 'world:daily' },
  english: { icon: 'flag:GB', title: 'Mokykis angliškai', units: TASKS, games: gamesOf('english'), n: [10, 15, 25], go: 'world:english' },
  cars: { icon: '🏎️', title: 'Mašinų užduotys', units: TASKS, games: gamesOf('cars'), n: [5, 10, 15], go: 'world:cars' },
  quiz: { icon: '🏆', title: 'Atsakyk į klausimus', units: ['klausimas', 'klausimai', 'klausimų'], games: gamesOf('quiz', 'riddles'), n: [10, 15, 25], go: 'world:quiz' },
  manners: { icon: '🤗', title: 'Mokykis gražaus elgesio', units: ['klausimas', 'klausimai', 'klausimų'], games: gamesOf('manners'), n: [6, 12, 24], go: 'world:manners' },
  health: { icon: '🥗', title: 'Tapk sveikuoliu', units: TASKS, games: gamesOf('health'), n: [10, 15, 25], go: 'world:health' },
  body: { icon: 'bd:sirdis', title: 'Pažink savo kūną', units: TASKS, games: gamesOf('body'), n: [6, 12, 24], go: 'world:body' },
  adventure: { icon: '🗺️', title: 'Baik dienos nuotykį', units: ['nuotykis', 'nuotykiai', 'nuotykių'], event: 'adventure', n: [1, 2, 4], go: 'adventure', fun: true },
  move: { icon: '🤸', title: 'Pajudėk', units: ['kartas', 'kartai', 'kartų'], event: 'move', n: [2, 3, 5], go: 'own:move', fun: true },
  story: { icon: '🐉', title: 'Klausykis pasakų', units: ['pasaka', 'pasakos', 'pasakų'], event: 'story', n: [1, 2, 4], go: 'own:stories', fun: true },
  draw: { icon: '🎨', title: 'Nupiešk ir išsaugok', units: ['piešinys', 'piešiniai', 'piešinių'], event: 'draw', n: [1, 3, 5], go: 'own:draw', fun: true },
  travel: { icon: '🧭', title: 'Keliauk po Lietuvą', units: ['vieta', 'vietos', 'vietų'], event: 'travel', n: [1, 2, 4], go: 'own:travel', fun: true },
  facts: { icon: '💡', title: 'Skaityk enciklopediją', units: ['puslapis', 'puslapiai', 'puslapių'], event: 'fact', n: [5, 10, 20], go: 'own:encyc', fun: true, quiet: true },          // quiet – apie kiekvieną puslapį nepranešama
  book: { icon: '📚', title: 'Sukurk knygelę', units: ['knygelė', 'knygelės', 'knygelių'], event: 'book', n: [1, 1, 2], go: 'books', fun: true },
  pet: { icon: '🐾', title: 'Rūpinkis augintiniu', units: ['diena', 'dienos', 'dienų'], event: 'pet', n: [2, 4, 5], go: 'pet', fun: true },
};
const IDS = Object.keys(KINDS), STARS = 30, MAX = 5;
const S = () => store.getState(), settings = () => S().settings;
export const prize = () => (settings().prize ||= { text: '', icon: '🎁', img: false, voice: false, repeat: false });
const hasPrize = () => !!prize().text || prize().img || prize().voice;

export function monday(d = new Date()) { const x = new Date(d); x.setDate(x.getDate() - (x.getDay() + 6) % 7); return store.dayOf(x); }
const daysLeft = () => (7 - new Date().getDay()) % 7;           // sekmadienį – 0

// Trys misijos: viena iš skaitymo, skaičių, raidžių ar rašymo (dažniau – ko sekasi sunkiau), viena iš kitų žaidimų ir viena veikla
export function plan(last = []) {
  const lvl = settings().misLevel ?? 1, used = last.map(x => x.k), free = f => { const all = IDS.filter(k => f(KINDS[k])), fresh = all.filter(k => !used.includes(k)); return fresh.length ? fresh : all; };
  const core = free(K => K.core).map(k => [k, weight(WORLDS.find(w => w.id === KINDS[k].core))]);
  let r = Math.random() * core.reduce((a, x) => a + x[1], 0), i = 0;
  while (i < core.length - 1 && (r -= core[i][1]) > 0) i++;
  return [core[i][0], pick(free(K => !K.core && !K.fun)), pick(free(K => K.fun))].map(k => ({ k, n: KINDS[k].n[lvl], have: 0 }));
}
export function current() {
  const st = S(), week = monday();
  if (st.missions?.week !== week) {
    const old = st.missions?.list || [];
    st.missions = { week, list: settings().misRepeat && old.length ? (st.missions.base || old).map(x => ({ k: x.k, n: x.n, have: 0 })) : plan(old), claimed: false, round: 0 };
    store.save();
  }
  return st.missions;
}
const done = x => x.have >= x.n, allDone = m => m.list.length > 0 && m.list.every(done);
export const missionsReady = () => { const m = current(); return allDone(m) && !m.claimed; };
export const missionDots = () => { const m = current(); return m.list.map(x => Math.min(1, x.have / x.n)); };

store.onEvent((kind, d) => {
  const m = current();
  if (m.claimed) return null;
  const out = [];
  for (const x of m.list) {
    const K = KINDS[x.k], add = done(x) ? 0 : K.event === kind ? 1 : kind === 'round' && K.games?.includes(d.game) ? d.tasks : 0;
    if (!add) continue;
    x.have = Math.min(x.n, x.have + add);
    if (K.quiet && !done(x)) continue;
    out.push(done(x) ? { html: `🎯 Misija įvykdyta: ${K.title}!`, say: allDone(m) ? 'mis:all' : 'mis:one' } : { html: `🎯 ${K.title}: <b>${x.have} / ${x.n}</b>` });
  }
  return out;
});

// ---------- vaikui ----------
export async function showMissions(app) {
  if (!app.enter('missions', 'missions', app.hub)) return;
  const { screen } = app, m = current(), p = prize(), left = daysLeft(), bonus = m.round > 0;
  const top = el('div', 'world-top'), main = el('div', 'mis-main'), list = el('div', 'mis-list'), side = el('div', 'mis-prize');
  top.append(button('round home', '<span>⬅</span>', app.back), el('h2', 'world-title', bonus ? '🎯 Papildomos misijos' : '🎯 Savaitės misijos'),
    el('div', 'pill', left ? `📅 Liko <b>${left}</b> ${plural(left, ['diena', 'dienos', 'dienų'])}` : '📅 <b>Paskutinė diena!</b>'));
  m.list.forEach((x, i) => {
    const K = KINDS[x.k], ok = done(x);
    const b = button('mis-card' + (ok ? ' done' : ''), '', () => {
      if (ok) { audio.sfx.sparkle(); audio.say('mis:k:' + x.k, 'mis:one'); return; }
      if (!b.classList.contains('sel')) { audio.sfx.tap(); list.querySelectorAll('.sel').forEach(n => n.classList.remove('sel')); b.classList.add('sel'); audio.say('mis:k:' + x.k, 'mis:left', x.n - x.have <= 50 ? 'n:' + (x.n - x.have) : null); return; }
      audio.sfx.good(); app.go(K.go);
    });
    b.dataset.k = x.k; b.style.animationDelay = i * 0.08 + 's';
    const text = el('div', 'mis-text');
    text.append(el('b', '', K.title), el('span', 'goal-bar', `<i style="width:${100 * x.have / x.n}%"></i><b>${x.have} / ${x.n} ${plural(x.n, K.units)}</b>`));
    b.append(app.icon(K.icon, 'mis-icon'), text, el('span', 'mis-go', ok ? '✔' : '▶'));
    list.appendChild(b);
  });
  main.append(list, side);
  screen.append(top, main);
  if (!m.list.length) list.appendChild(el('p', 'mis-none', 'Šią savaitę misijų nėra.'));

  const ready = allDone(m) && !m.claimed, show = !bonus && hasPrize();
  const won = S().won.filter(w => !w.given).slice(-3);
  if (m.claimed) {
    side.append(mascot('mid bounce'), el('b', '', 'Misijos įvykdytos!'), button('mis-more', '🎯 <b>Dar misijų!</b>', () => {
      m.base ||= m.list; Object.assign(m, { list: plan(m.list), claimed: false, round: m.round + 1 }); store.save();
      audio.sfx.good(); showMissions(app).then(() => audio.say('mis:new'));
    }));
  } else {
    const box = button('mis-gift' + (ready ? ' ready' : ''), '', () => {
      if (!ready) { audio.sfx.bad(); animate(box, 'shake', 500); audio.say('mis:locked'); return; }
      openPrize(app, m);
    });
    box.append(el('span', 'mis-box', ready ? '🎁' : '🔒'));
    side.append(el('b', '', ready ? 'Atidaryk!' : 'Prizas'), box, el('div', 'mis-what'));
    const what = side.lastChild;
    if (show) {
      const img = p.img ? await store.mediaGet('prize:img').catch(() => null) : null;
      if (!side.isConnected) return;
      const face = el('div', 'mis-face'); face.appendChild(img ? pic(img) : pic(p.icon));
      const t = el('b'); t.textContent = p.text; what.append(face, t);
    }
    what.append(el('span', 'mis-stars', `+${STARS} ⭐`));
  }
  if (won.length) {
    const w = el('div', 'mis-won', '<small>🏆 Laimėta:</small>');
    won.forEach(x => { const s = el('span'); s.textContent = `${x.icon} ${x.text}`; w.appendChild(s); });
    side.appendChild(w);
  }
  audio.say(ready ? 'mis:all' : m.claimed ? 'mis:wait' : 'mis:hi');
}

async function openPrize(app, m) {
  const p = { ...prize() }, real = !m.round && hasPrize(), st = S();
  m.claimed = true;
  const [img, blob] = real ? await Promise.all([p.img && store.mediaGet('prize:img'), p.voice && store.mediaGet('prize:voice')]).catch(() => []) : [];
  if (real) {
    st.won.push({ day: store.today(), text: p.text || 'Tėvų prizas', icon: p.icon, given: false });
    st.won = st.won.slice(-30);
    if (!p.repeat) clearPrize();
  }
  store.addStars('missions', STARS);
  audio.stop(); audio.sfx.tada(); confetti(120);
  const { card, close } = overlay('reward prize'), face = el('div', 'reward-sticker new prize-face');
  face.appendChild(pic(real ? img || p.icon : '🏆'));
  const label = el('div', 'reward-label'); label.textContent = real ? p.text || 'Tėvų prizas!' : 'Misijos įvykdytos!';
  card.append(face, label, el('div', 'reward-unlock', `+${STARS} ⭐`), button('big next', '✔', () => { audio.stop(); close(); showMissions(app); }));
  let voice = null;
  if (blob) try { voice = await audio.decode(blob); } catch {}
  audio.say(real ? 'mis:prize' : 'mis:stars', voice);
}
function clearPrize() {
  Object.assign(prize(), { text: '', icon: '🎁', img: false, voice: false });
  store.mediaDel('prize:img').catch(() => {}); store.mediaDel('prize:voice').catch(() => {});
}

// ---------- tėvams ----------
const ICONS = ['🎁', '🍦', '🍕', '🎬', '🎡', '🦁', '🏊', '🚲', '🧸', '🎈', '🏕️', '📚', '🎣', '⚽', '🍿', '🏰'];
export function missionsTab(body) {
  const m = current(), p = prize(), s = settings(), won = S().won;
  const redraw = () => { const y = body.parentNode?.scrollTop; body.innerHTML = ''; missionsTab(body); if (body.parentNode) body.parentNode.scrollTop = y; };
  const save = () => { store.save(); redraw(); };
  body.appendChild(el('p', 'p-note', 'Kiekvieną pirmadienį vaikas gauna naujas misijas. Įvykdžius visas, atsidaro dovana: 30 žvaigždučių ir jūsų sugalvotas prizas. Pirmąją misiją žaidimas dažniau parenka iš to, kas sekasi sunkiau.'));

  const wait = won.filter(w => !w.given);
  if (wait.length) {
    body.appendChild(el('h3', 'p-h3', '🏆 Laimėti prizai'));
    wait.forEach(w => {
      const row = el('div', 'p-line yes'), t = el('div'); t.textContent = `${w.text} (${w.day})`;
      row.append(el('span', '', w.icon), t, pbutton('p-btn small', 'Atiduota ✔', () => { w.given = true; save(); }));
      body.appendChild(row);
    });
  }

  body.appendChild(el('h3', 'p-h3', m.round ? 'Papildomos misijos (už žvaigždutes)' : 'Šios savaitės misijos'));
  if (m.claimed) body.appendChild(el('p', 'p-note', '✅ Įvykdytos, dovana atidaryta.'));
  m.list.forEach((x, i) => {
    const K = KINDS[x.k], step = K.fun ? 1 : 5, row = el('div', 'p-rec p-mis'), sel = el('select');
    IDS.forEach(k => { const o = el('option', '', `${KINDS[k].icon.includes(':') ? '🇬🇧' : KINDS[k].icon} ${KINDS[k].title}`); o.value = k; o.selected = k === x.k; o.disabled = k !== x.k && m.list.some(y => y.k === k); sel.appendChild(o); });
    sel.addEventListener('change', () => { Object.assign(x, { k: sel.value, n: KINDS[sel.value].n[s.misLevel ?? 1], have: 0 }); save(); });
    row.append(sel, pbutton('p-btn small', '−', () => { x.n = Math.max(step, x.have, x.n - step); save(); }), el('b', 'p-lvl', String(x.n)), pbutton('p-btn small', '+', () => { x.n = Math.min(K.fun ? 20 : 100, x.n + step); save(); }),
      el('span', 'p-stat', `atlikta ${x.have} iš ${x.n}`), pbutton('p-btn small ghost', '🗑', () => { m.list.splice(i, 1); save(); }));
    if (m.claimed) row.querySelectorAll('button, select').forEach(b => { b.disabled = true; });
    body.appendChild(row);
  });
  if (!m.claimed) {
    const add = pbutton('p-btn', '➕ Pridėti misiją', () => { const k = shuffle(IDS.filter(x => !m.list.some(y => y.k === x)))[0]; m.list.push({ k, n: KINDS[k].n[s.misLevel ?? 1], have: 0 }); save(); });
    add.disabled = m.list.length >= MAX;
    const acts = el('div', 'p-media');
    acts.append(add, pbutton('p-btn ghost', '🎲 Parinkti kitas', () => { if (m.list.some(x => x.have) && !confirm('Šios savaitės pažanga misijose bus pradėta iš naujo. Tęsti?')) return; m.list = plan(m.list); save(); }));
    body.appendChild(acts);
  }

  body.appendChild(el('h3', 'p-h3', 'Prizas'));
  const form = el('div', 'p-form'), text = el('input', 'p-text');
  text.type = 'text'; text.value = p.text; text.maxLength = 60; text.placeholder = 'Pvz., ledai su tėčiu, šeštadienį į kiną, žygis su seneliais';
  text.addEventListener('change', () => { p.text = text.value.trim(); store.save(); });
  const icons = el('div', 'p-chips');
  ICONS.forEach(e => icons.appendChild(pbutton('p-tab' + (p.icon === e ? ' on' : ''), e, () => { p.text = text.value.trim(); p.icon = e; save(); })));
  const media = el('div', 'p-media'), drop = fn => pbutton('p-btn small ghost', '✕', async () => { await fn(); save(); }), keep = async (key, val, flag) => {
    p.text = text.value.trim();
    try { await store.mediaPut(key, val); p[flag] = true; } catch { alert('Nepavyko išsaugoti – planšetėje gali trūkti vietos.'); }
    save();
  };
  if (p.img) { const t = el('div', 'p-thumb big'); store.mediaGet('prize:img').then(x => x && t.appendChild(pic(x))).catch(() => {}); media.append(t, drop(() => { p.img = false; return store.mediaDel('prize:img'); })); }
  media.append(photoButton(p.img ? '📷 Keisti nuotrauką' : '📷 Nuotrauka (nebūtina)', 'p-btn ghost', x => keep('prize:img', x, 'img'), 700, true),
    recorder(p.voice ? '🎙 Įrašyti iš naujo' : '🎙 Įrašyti sveikinimą balsu', 15, b => { if (b) keep('prize:voice', b, 'voice'); }));
  if (p.voice) media.append(pbutton('p-btn small', '▶', async () => { const b = await store.mediaGet('prize:voice'); if (b) audio.say(await audio.decode(b)); }), drop(() => { p.voice = false; return store.mediaDel('prize:voice'); }));
  form.append(text, icons, media);
  body.appendChild(form);

  const check = (label, value, on) => { const l = el('label', 'p-set'), c = el('input'); c.type = 'checkbox'; c.checked = value; c.addEventListener('change', () => { on(c.checked); store.save(); }); l.append(el('span', '', label), c); return l; };
  const lvl = el('label', 'p-set'), sel = el('select');
  ['lengvesnės', 'vidutinės', 'sunkesnės'].forEach((t, i) => { const o = el('option', '', t); o.value = i; o.selected = (s.misLevel ?? 1) === i; sel.appendChild(o); });
  sel.addEventListener('change', () => { s.misLevel = Number(sel.value); store.save(); });
  lvl.append(el('span', '', 'Automatiškai parenkamos misijos (galioja naujoms)'), sel);
  body.append(check('Tą patį prizą siūlyti kiekvieną savaitę', p.repeat, v => { p.repeat = v; }), check('Kitą savaitę kartoti tas pačias misijas', !!s.misRepeat, v => { s.misRepeat = v; }), lvl,
    el('p', 'p-note', 'Jei prizas nelaimimas iki sekmadienio, jis lieka kitai savaitei. Prizo užrašas, nuotrauka ir įrašas saugomi tik šioje planšetėje.'));
}
export const MISSION_PHRASES = ['mis:hi', 'mis:left', 'mis:one', 'mis:all', 'mis:locked', 'mis:prize', 'mis:stars', 'mis:new', 'mis:wait', ...IDS.map(k => 'mis:k:' + k)];
