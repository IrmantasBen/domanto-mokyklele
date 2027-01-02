// Žvaigždutės už darbus: tėvai (Tėvų zona → „Darbai“) pasirenka darbą ar gerą įprotį, kiekį ir paspaudžia „Skirti“.
// Vaikas pradžios lange randa dovanos dėžutę: ją palietęs pamato ir išgirsta, už ką gavo žvaigždučių.
// Darbų sąrašas – settings.jobs, skirtos žvaigždutės – state.awards. Balso įrašai lieka tik planšetėje. Frazės: job:* (tools/phrases-jobs.json).
import * as audio from './audio.js';
import * as store from './store.js';
import { el, button, burst, confetti, overlay, wait } from './ui.js';
import { button as pbutton, recorder } from './parent-kit.js';

// Paruošti darbai: ženkliukas, užrašas (tinka ir tėvams, ir vaikui), žvaigždutės; balsu sakoma job:<id>
const PRESETS = {
  room: ['🧹', 'Sutvarkytas kambarys', 10], toys: ['🧸', 'Sudėti žaislai', 5], bed: ['🛏️', 'Paklota lova', 5], table: ['🍽️', 'Padengtas stalas', 5],
  outside: ['🌳', 'Žaidimas lauke', 10], teeth: ['🦷', 'Išvalyti dantys', 3], sleep: ['🌙', 'Laiku į lovą', 5], off: ['📴', 'Pats išjungė planšetę', 10],
  dishes: ['🥣', 'Sutvarkyti indai', 5], trash: ['🗑️', 'Išneštos šiukšlės', 5], plants: ['🌷', 'Palaistytos gėlės', 5], laundry: ['🧺', 'Sulankstyti skalbiniai', 10],
  cook: ['🥕', 'Pagalba virtuvėje', 10], shop: ['🛒', 'Pagalba parduotuvėje', 5], bike: ['🚲', 'Pasivažinėta dviračiu', 10], walk: ['🥾', 'Ilgas pasivaikščiojimas', 10],
  sport: ['⚽', 'Sportas, mankšta', 10], dress: ['👕', 'Pats apsirengė', 3], hands: ['🧼', 'Nuplautos rankos', 2], eat: ['🥦', 'Suvalgytos daržovės', 5],
  azuolas: ['🤝', 'Gražiai žaidė su Ąžuolu', 5], polite: ['🙏', 'Mandagūs žodžiai', 3], brave: ['🦸', 'Buvo drąsus', 10], book: ['📖', 'Perskaityta knygelė', 5], help: ['❤️', 'Padėjo kitam', 5],
};
export const PRESET_IDS = Object.keys(PRESETS);
const START = PRESET_IDS.slice(0, 8), ICONS = ['⭐', '🧹', '🧸', '🌳', '🤸', '🚲', '🏊', '⚽', '🍽️', '🐶', '🌷', '🎨', '🎵', '📖', '❤️', '💪'];
export const JOB_PHRASES = ['job:gift', 'job:hi', 'job:other', 'job:end:1', 'job:end:2', 'job:end:3', ...PRESET_IDS.map(id => 'job:' + id)];
export const MIN = 1, MAX = 100;
const MAX_JOBS = 30, KEEP = 60, STEPS = [1, 2, 3, 5, 10, 15, 20, 25, 30, 40, 50, 75, 100];

const S = () => store.getState(), uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 5), key = id => `job:${id}:voice`;
const fromPreset = id => ({ id: uid(), say: id, icon: PRESETS[id][0], text: PRESETS[id][1], stars: PRESETS[id][2], voice: false });
const list = () => (S().settings.jobs ||= START.map(fromPreset)), awards = () => (S().awards ||= []);
const clamp = n => Math.min(MAX, Math.max(MIN, Math.round(Number(n)) || MIN));
// Ar balsu sakoma paruošta frazė (tėvams pakeitus užrašą ji nebetiktų)
const phrase = x => (x.say && PRESETS[x.say]?.[1] === x.text ? x.say : null);

export const waiting = () => awards().filter(a => !a.seen);
export function award(x) {
  const a = { id: uid(), d: store.today(), icon: x.icon, text: x.text, stars: clamp(x.stars), say: phrase(x), job: x.voice ? x.id : null, seen: false };
  awards().push(a);
  const old = awards().filter(y => y.seen).slice(0, -KEEP);                                        // neatidarytos dovanos niekada nedingsta
  S().awards = awards().filter(y => !old.includes(y));
  store.addStars('jobs', a.stars);
  return a;
}
// Atšaukti galima tik tol, kol vaikas žvaigždučių neišleido
export function undo(a) {
  if (store.purse() < a.stars) return false;
  const st = S();
  st.stars.jobs -= a.stars; st.rounds.jobs = Math.max(0, (st.rounds.jobs || 1) - 1);
  st.awards = awards().filter(x => x.id !== a.id); store.save();
  return true;
}

// ---------- vaikui: dovanos dėžutė pradžios lange ----------
export function showGift(done) {
  const all = waiting();
  if (!all.length) return done();
  const { o, card, close } = overlay('reward jobgift'), sum = all.reduce((n, a) => n + a.stars, 0);
  const box = button('job-box', '<span>🎁</span>', open);
  card.append(box, el('div', 'reward-label', 'Tau dovana nuo tėvelių!'));
  audio.sfx.bell(); audio.say('job:gift');

  async function open() {
    if (card.dataset.open) return;
    card.dataset.open = 1;
    all.forEach(a => { a.seen = true; }); store.save();
    audio.stop(); audio.sfx.tada(2); burst(box, 16); confetti(Math.min(160, 60 + sum * 2));
    const voices = await Promise.all(all.slice(0, 4).map(async a => {
      if (a.job) try { const b = await store.mediaGet(key(a.job)); if (b) return await audio.decode(b); } catch {}
      return a.say ? 'job:' + a.say : 'job:other';
    }));
    if (!o.isConnected) return;
    card.innerHTML = '';
    const rows = el('div', 'job-rows' + (all.length > 3 ? ' many' : '')), total = el('div', 'job-sum', `+${sum} ⭐`);
    all.slice(-8).forEach((a, i) => {
      const r = el('div', 'job-row'), t = el('b'); t.textContent = a.text;
      r.style.animationDelay = i * 0.12 + 's'; r.append(el('span', 'job-icon', a.icon), t, el('i', '', `+${a.stars} ⭐`)); rows.appendChild(r);
    });
    card.append(total, rows, button('big next', '✔', () => { audio.stop(); close(); done(); }));
    const said = voices.filter((v, i) => typeof v !== 'string' || voices.indexOf(v) === i);            // ta pati frazė sakoma tik kartą
    await wait(500);
    if (o.isConnected) audio.say('job:hi', ...said, 'job:end:' + (1 + Math.floor(Math.random() * 3)));
  }
}

// ---------- tėvams ----------
const word = (n, [one, few, many]) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 === 0 || (n % 100 > 10 && n % 100 < 20) ? many : few);
function stepper(value, onChange) {                                // − [skaičius] + : mygtukai šokinėja, tikslų skaičių galima įrašyti
  const box = el('div', 'p-step'), inp = el('input', 'p-num'), set = n => { inp.value = clamp(n); onChange(clamp(n)); };
  Object.assign(inp, { type: 'number', min: MIN, max: MAX, value, inputMode: 'numeric' });
  inp.addEventListener('change', () => set(inp.value));
  box.append(pbutton('p-btn small ghost', '−', () => set([...STEPS].reverse().find(s => s < clamp(inp.value)) ?? MIN)), inp, el('span', '', '⭐'),
    pbutton('p-btn small ghost', '+', () => set(STEPS.find(s => s > clamp(inp.value)) ?? MAX)));
  box.value = () => clamp(inp.value);
  return box;
}
const iconPicker = (now, pick) => {
  const box = el('div', 'p-chips');
  [...new Set([now, ...ICONS])].forEach(e => { const b = pbutton('p-tab' + (e === now ? ' on' : ''), e, () => { box.querySelectorAll('.on').forEach(n => n.classList.remove('on')); b.classList.add('on'); pick(e); }); box.appendChild(b); });
  return box;
};
let editing = null;                                                // kuris darbas dabar taisomas

export function jobsTab(body) {
  const redraw = () => { const s = document.getElementById('screen'), y = s.scrollTop; body.innerHTML = ''; jobsTab(body); s.scrollTop = y; };
  const save = () => { store.save(); redraw(); };
  const give = (x, btn) => {
    if (btn.disabled) return;
    award(x); btn.disabled = true; btn.innerHTML = `✔ +${clamp(x.stars)} ⭐`; btn.classList.add('done');
    setTimeout(() => { if (btn.isConnected) { btn.disabled = false; btn.innerHTML = 'Skirti'; btn.classList.remove('done'); } }, 1600);          // kad netyčia nebūtų skirta dukart
    purse.textContent = store.purse(); drawLog();
  };
  body.appendChild(el('p', 'p-note', 'Skirkite žvaigždučių už buities darbus ir gerus įpročius: nustatykite kiekį ir paspauskite „Skirti“. Pradžios lange Domantas ras dovanos dėžutę ir išgirs, už ką gavo. Palyginimui: vienas žaidimas duoda 1–3 ⭐.'));
  const head = el('h3', 'p-h3', 'Darbai (vaikas dabar turi <b></b> ⭐)'), purse = head.querySelector('b'); purse.textContent = store.purse();
  const rows = el('div', 'p-jobs');
  body.append(head, rows);
  list().forEach(x => {
    const row = el('div', 'p-job'), t = el('b', 'p-job-text'), go = pbutton('p-btn p-give', 'Skirti', () => { x.stars = steps.value(); give(x, go); });
    const steps = stepper(x.stars, n => { x.stars = n; store.save(); });
    t.textContent = x.text; row.dataset.id = x.id;
    row.append(el('span', 'p-job-icon', x.icon), t, steps, go, pbutton('p-btn small ghost p-edit', '✏️', () => { editing = editing === x.id ? null : x.id; redraw(); }));
    rows.appendChild(row);
    if (editing === x.id) rows.appendChild(editForm(x));
  });
  if (!list().length) rows.appendChild(el('p', 'p-note', 'Sąrašas tuščias. Pridėkite darbą žemiau.'));

  function editForm(x) {
    const form = el('div', 'p-form p-shop'), text = el('input', 'p-text'), media = el('div', 'p-media');
    Object.assign(text, { type: 'text', value: x.text, maxLength: 40 });
    const keep = () => { x.text = text.value.trim() || x.text; store.save(); };
    text.addEventListener('change', keep);
    media.append(recorder(x.voice ? '🎙 Įrašyti iš naujo' : '🎙 Pasakyti savo balsu', 10, async b => { if (!b) return; keep(); try { await store.mediaPut(key(x.id), b); x.voice = true; } catch { alert('Nepavyko išsaugoti – planšetėje gali trūkti vietos.'); } save(); }, 'p-btn small rec'));
    if (x.voice) media.append(pbutton('p-btn small ghost', '✕ Ištrinti įrašą', () => { keep(); x.voice = false; store.mediaDel(key(x.id)).catch(() => {}); save(); }));
    media.append(pbutton('p-btn small ghost', '🗑 Pašalinti darbą', () => {
      if (!confirm(`Pašalinti „${x.text}“ iš sąrašo? Jau skirtos žvaigždutės liks.`)) return;
      S().settings.jobs = list().filter(y => y.id !== x.id); editing = null; store.mediaDel(key(x.id)).catch(() => {}); save();               // sąrašas atsinaujina iškart, nelaukiant įrašo trynimo
    }), pbutton('p-btn small', 'Baigta', () => { keep(); editing = null; redraw(); }));
    form.append(text, iconPicker(x.icon, e => { x.icon = e; keep(); redraw(); }), media);
    return form;
  }

  // savas darbas: skirti vieną kartą arba įtraukti į sąrašą
  const own = { icon: '⭐', stars: 5 }, form = el('div', 'p-form p-shop p-own'), text = el('input', 'p-text'), acts = el('div', 'p-media'), err = el('div', 'p-err');
  Object.assign(text, { type: 'text', maxLength: 40, placeholder: 'Pvz., padėjo seneliui sodinti obelį' });
  const steps = stepper(own.stars, n => { own.stars = n; }), full = list().length >= MAX_JOBS;
  const ready = () => { const t = text.value.trim(); err.textContent = t ? '' : 'Pirmiausia įrašykite, už ką skiriate.'; return t && { id: uid(), icon: own.icon, text: t, stars: steps.value(), voice: false }; };
  const once = pbutton('p-btn p-give', 'Skirti', () => { const x = ready(); if (x) { give(x, once); text.value = ''; } });
  const add = pbutton('p-btn ghost', '➕ Įtraukti į sąrašą', () => { const x = ready(); if (x) { list().push(x); save(); } });
  add.disabled = full;
  acts.append(steps, once, add); form.append(text, iconPicker(own.icon, e => { own.icon = e; }), acts, err);
  body.append(el('h3', 'p-h3', 'Kitas darbas'), form);

  const more = full ? [] : PRESET_IDS.filter(id => !list().some(x => x.say === id));
  if (more.length) {
    const ideas = el('div', 'p-chips');
    more.forEach(id => ideas.appendChild(pbutton('p-tab p-idea', `${PRESETS[id][0]} ${PRESETS[id][1]} · ${PRESETS[id][2]} ⭐`, () => { list().push(fromPreset(id)); save(); })));
    body.append(el('h3', 'p-h3', 'Idėjos (paspauskite, kad įtrauktumėte į sąrašą)'), ideas);
  }

  const log = el('div', 'p-joblog'); body.appendChild(log); drawLog();
  function drawLog() {
    log.innerHTML = '';
    const from = store.dayAgo(6), week = awards().filter(a => a.d >= from), n = week.length;
    log.appendChild(el('h3', 'p-h3', 'Skirtos žvaigždutės'));
    if (!awards().length) { log.appendChild(el('p', 'p-note', 'Dar neskirta.')); return; }
    log.appendChild(el('p', 'p-note', `Per 7 dienas: ${n} ${word(n, ['darbas', 'darbai', 'darbų'])}, ${week.reduce((s, a) => s + a.stars, 0)} ⭐.`));
    awards().slice(-10).reverse().forEach(a => {
      const row = el('div', 'p-line' + (a.seen ? '' : ' warn')), t = el('div');
      t.textContent = `${a.text} – ${a.stars} ⭐ (${a.d === store.today() ? 'šiandien' : a.d}${a.seen ? '' : ', dėžutė dar neatidaryta'})`;
      row.append(el('span', '', a.icon), t, pbutton('p-btn small ghost', 'Atšaukti', () => {
        if (!undo(a)) { alert('Domantas šias žvaigždutes jau išleido, todėl atšaukti nebegalima.'); return; }
        purse.textContent = store.purse(); drawLog();
      }));
      log.appendChild(row);
    });
  }
  body.appendChild(el('p', 'p-note', 'Darbai ir balso įrašai saugomi tik šioje planšetėje.'));
}
