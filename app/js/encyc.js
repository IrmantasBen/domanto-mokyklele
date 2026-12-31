// Enciklopedija: 12 temų po 10 įdomių faktų (turinys – tools/encyclopedia.txt -> data/encyclopedia.json).
// Vaikas verčia didelius puslapius, vedlys juos skaito, o paskui galima pasitikrinti: 5 klausimai apie tai, kas perskaityta.
// Frazės: ec:t:<tema>, ec:f:<tema>:<nr> – faktas, ec:q:<tema>:<nr> – klausimas, qa:<pavadinimas>, ec:* – visa kita.
import * as audio from './audio.js';
import * as store from './store.js';
import { shuffle, sample } from './data.js';
import { el, button, tap, animate, confetti } from './ui.js';
import { pic } from './art.js';
import { mascot } from './mascots.js';
import { askAloud } from './games/quiz.js';
import { usePage, pageSVG } from './encyc-art.js';

let loading = null;
export function loadFacts() {
  if (!loading) loading = fetch('data/encyclopedia.json').then(r => r.json()).then(list => { list.forEach(t => t.facts.forEach(f => { if (f.p.startsWith('pg:')) usePage(f.p.slice(3)); })); return list; }).catch(e => { loading = null; throw e; });
  return loading;
}
const S = () => (store.getState().facts ||= { r: {}, m: {} });           // r – perskaityti puslapiai, m – žinovo medaliai (geriausias rezultatas 1..3)
const read = id => S().r[id] || [];
export const factsRead = () => Object.values(S().r).reduce((a, l) => a + l.length, 0);
const QUIZ = 5;                                                          // tiek puslapių reikia perskaityti, kad atsirastų klausimai
const MEDALS = ['', '🥉', '🥈', '🥇'];
// Dienos faktas: visą dieną tas pats, kitą dieną – jau iš kitos temos
export function dayFact(list, d = new Date()) {
  const all = list.flatMap((t, k) => t.facts.map((_, i) => [k, i])), n = Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5);
  return all[(n * 37) % all.length];
}

export async function showEncyc(app, { say = true } = {}) {
  if (!app.enter('world theme-encyc ec-menu', 'encyc', app.hub)) return;
  const { screen } = app, top = el('div', 'world-top'), count = el('div', 'pill'), grid = el('div', 'ec-grid');
  top.append(button('round home', '<span>⬅</span>', app.back), el('h2', 'world-title', '📚 Enciklopedija'), count);
  screen.append(top, grid);
  if (say) audio.say('ec:hi');
  const list = await loadFacts().catch(() => []);
  if (!screen.contains(grid) || !list.length) return;
  count.innerHTML = `📖 <b>${factsRead()} / ${list.reduce((a, t) => a + t.facts.length, 0)}</b>`;
  const [dt, di] = dayFact(list), f = list[dt].facts[di], day = button('ec-day', '', () => { audio.sfx.sparkle(); openBook(app, list, dt, di, true); });
  day.style.setProperty('--c', list[dt].color);
  day.append(pic(f.p), el('div', 'ec-day-t', `<small>✨ Dienos faktas</small><b>${f.t}</b>`), el('i', '', '▶'));
  top.after(day);
  list.forEach((t, k) => {
    const got = read(t.id).length, b = button('ec-topic', '', () => { audio.sfx.flip(); const next = t.facts.findIndex((_, i) => !read(t.id).includes(i)); openBook(app, list, k, Math.max(0, next)); });
    b.dataset.t = t.id; b.style.setProperty('--c', t.color); b.style.animationDelay = k * .04 + 's';
    b.append(pic(t.icon), el('b', '', t.title), el('span', 'goal-bar', `<i style="width:${100 * got / t.facts.length}%"></i><b>${got} / ${t.facts.length}</b>`));
    if (S().m[t.id]) b.appendChild(el('span', 'ec-medal', MEDALS[S().m[t.id]]));
    grid.appendChild(b);
  });
}

function openBook(app, list, k, at, isDay = false) {
  if (!app.enter('ec-book theme-encyc', 'fact', () => showEncyc(app))) return;
  const { screen } = app, t = list[k], n = t.facts.length;
  let cur = at, turn = 0;
  screen.style.setProperty('--c', t.color);
  const top = el('div', 'topbar'), dots = el('div', 'ec-dots'), main = el('div', 'ec-main'), view = el('div', 'ec-pic'), side = el('div', 'ec-text'), acts = el('div', 'ec-acts');
  const title = el('h3'), text = el('p'), m = mascot('small');
  top.append(button('round home', '<span>⬅</span>', app.back), el('div', 'story-name', t.title), dots, button('round replay', '<span>🔊</span>', () => tell()));
  side.append(title, text, m); main.append(view, side);
  const prev = button('big again ec-prev', '<span>◀</span>', () => go(-1)), next = button('big next ec-next', '<span>▶</span>', () => go(1)), ask = button('ec-ask', '', () => {
    if (read(t.id).length < QUIZ) { audio.sfx.bad(); animate(ask, 'shake', 500); audio.say('ec:locked'); return; }
    audio.sfx.good(); check(app, list, k);
  });
  acts.append(prev, ask, next); screen.append(top, main, acts);
  t.facts.forEach((_, i) => { const d = button('ec-dot', '', () => { if (i !== cur) { audio.sfx.flip(); show(i); } }); dots.appendChild(d); });
  audio.setCaptionElement(null);
  screen._cleanup = audio.onSpeaking(on => m.classList.toggle('talking', on));
  tap(side, () => tell()); tap(view, () => { animate(view.firstChild, 'pop', 400); tell(); });
  // braukimas pirštu verčia puslapį
  let x0 = null;
  main.addEventListener('pointerdown', e => { x0 = e.clientX; });
  main.addEventListener('pointerup', e => { const d = x0 === null ? 0 : e.clientX - x0; x0 = null; if (Math.abs(d) > innerWidth * .12) go(d < 0 ? 1 : -1); });
  function go(d) { audio.sfx.flip(); show((cur + d + n) % n); }
  function marks() {
    const got = read(t.id), left = QUIZ - got.length;
    dots.querySelectorAll('.ec-dot').forEach((d, i) => { d.classList.toggle('on', got.includes(i)); d.classList.toggle('cur', i === cur); });
    ask.classList.toggle('ready', left <= 0);
    ask.innerHTML = left > 0 ? `🔒 <b>Klausimai: dar ${left}</b>` : `❓ <b>Pasitikrink!</b>${S().m[t.id] ? ' ' + MEDALS[S().m[t.id]] : ''}`;
  }
  async function tell(first) {
    const my = ++turn, i = cur, f = t.facts[i];
    await audio.say(first === true ? (isDay ? 'ec:day' : 'ec:t:' + t.id) : null, 'qa:' + f.t, `ec:f:${t.id}:${i}`);
    if (my !== turn || !screen.contains(main)) return;
    next.classList.add('pulse');
  }
  function show(i, first) {
    cur = i; const f = t.facts[i], page = f.p.startsWith('pg:') && pageSVG(f.p.slice(3));
    view.innerHTML = ''; view.className = 'ec-pic' + (page ? ' page' : ''); next.classList.remove('pulse');
    if (page) view.appendChild(el('div', 'ec-full', page)); else view.appendChild(pic(f.p));
    title.textContent = f.t; text.textContent = f.f;
    animate(main, 'story-in', 400);
    if (!read(t.id).includes(i)) {                                         // puslapis atverstas – vadinasi, jau perskaitytas
      S().r[t.id] = [...read(t.id), i]; store.emit('fact');
      if (read(t.id).length === n) { audio.sfx.tada(); confetti(60); }
    }
    marks(); tell(first);
  }
  show(cur, true);
}

// Klausimai tik apie jau perskaitytus puslapius; atsakymai – kiti tos pačios temos pavadinimai
async function check(app, list, k) {
  const t = list[k], items = shuffle(sample(read(t.id), QUIZ)); let miss = 0, ended = false;
  const r = await app.play({
    id: 'encyc', world: 'encyc', tasks: items.length,
    async play(api) {
      api.screen.classList.add('quiz-mode');
      for (const i of items) {
        if (!api.alive) return;
        api.clear();
        const f = t.facts[i], card = el('div', 'quiz-q'), text = el('span'); text.textContent = f.q; card.appendChild(text); api.stage.appendChild(card);
        const opts = shuffle([i, ...sample(t.facts.map((_, x) => x).filter(x => x !== i), 2)]).map(x => ({ p: t.facts[x].p, t: t.facts[x].t, id: 'qa:' + t.facts[x].t, ok: x === i }));
        await askAloud(api, { card, q: [`ec:q:${t.id}:${i}`], after: [`ec:f:${t.id}:${i}`], opts, onRight() { text.textContent = f.f; card.classList.add('fact'); } });
        api.step();
      }
      ended = api.alive; miss = api.mistakes;
      if (ended) { const m = store.starsFor(items.length, miss); if (m > (S().m[t.id] || 0)) { S().m[t.id] = m; store.save(); } }
    },
  }, { short: true });
  if (r === 'again') return check(app, list, k);
  await showEncyc(app, { say: false });
  if (ended) audio.say('ec:master');
}
