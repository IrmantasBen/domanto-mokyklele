// Tėvų zona: žaidimo laikas ir užraktas, šeimos nuotraukos, įrašyti pagyrimai, pažanga, nustatymai.
import * as audio from './audio.js';
import * as store from './store.js';
import * as music from './music.js';
import * as learn from './learn.js';
import { FAMILY, WORLDS, GAME_INFO, LETTERS, SYLLABLES, SYLLABLES3, PERSON_TITLES as NAMES, range } from './data.js';
import { el } from './ui.js';
import { avatar, setPhoto } from './art.js';
import { button, recorder, photoButton } from './parent-kit.js';
import { questionsTab } from './family.js';
import { missionsTab } from './missions.js';
import { prizesTab } from './prizes.js';
import { jobsTab } from './jobs.js';
import * as praise from './praise.js';
import * as update from './update.js';

// Tėvų įrašai -> AudioBuffer sąrašas pagyrimams
export async function loadRecordings() {
  try {
    const keys = (await store.mediaKeys()).filter(k => String(k).startsWith('rec:'));
    const bufs = [];
    for (const k of keys) {
      const r = await store.mediaGet(k);
      if (!r?.blob) continue;
      try { bufs.push(await audio.decode(r.blob)); } catch {}                  // be tylos įrašo pradžioje ir gale
    }
    audio.setRecordings(bufs);
  } catch {}
}

// onClose – uždaryti, onLock – užrakinti dabar, onUnlock – atrakinimo langelis, tab – kurį skirtuką atidaryti
export function openParent({ onClose, onLock, onUnlock, tab }) {
  const screen = document.getElementById('screen');
  audio.stop();
  screen.innerHTML = '';
  screen.className = 'screen parent';
  const head = el('div', 'p-head');
  const tabs = el('div', 'p-tabs');
  const body = el('div', 'p-body');
  head.append(el('h2', '', '👨‍👩‍👦‍👦 Tėvų zona'), button('p-close', 'Uždaryti ✕', () => onClose()));
  screen.append(head, tabs, body);
  const TABS = [['Laikas', b => timeTab(b, { onLock, onUnlock })], ['⭐ Darbai', jobsTab], ['Ataskaita', reportTab], ['Misijos', missionsTab], ['Prizai', prizesTab], ['Klausimai', questionsTab], ['Nuotraukos', photosTab], ['Pagyrimai', recTab], ['Pažanga', progressTab], ['Nustatymai', settingsTab]];
  const btns = TABS.map(([name, fn], i) => {
    const b = button('p-tab', name, () => { btns.forEach(x => x.classList.remove('on')); b.classList.add('on'); body.innerHTML = ''; fn(body); });
    tabs.appendChild(b);
    return b;
  });
  const start = Math.max(0, TABS.findIndex(t => t[0] === tab));
  btns[start].classList.add('on');
  TABS[start][1](body);
}

// ---- žaidimo laikas ir užraktas ----
const minutes = sec => { const m = Math.max(0, Math.round(sec / 60)), h = Math.floor(m / 60); return h ? `${h} val.${m % 60 ? ` ${m % 60} min.` : ''}` : `${m} min.`; };
const DAYS = ['Sk', 'Pr', 'An', 'Tr', 'Kt', 'Pn', 'Št'];
function choice(label, options, value, onChange) {
  const row = el('label', 'p-set'), sel = el('select');
  options.forEach(([v, t]) => { const o = el('option', '', t); o.value = v; o.selected = v === value; sel.appendChild(o); });
  sel.addEventListener('change', () => onChange(options[sel.selectedIndex][0]));
  row.append(el('span', '', label), sel);
  return row;
}
function timeTab(body, acts) {
  const s = store.getState().settings;
  const redraw = () => { body.innerHTML = ''; timeTab(body, acts); };
  const change = c => { store.setLimit(c); redraw(); };

  const left = store.remaining(), locked = store.isLocked();
  const sum = el('div', 'p-time');
  sum.append(el('div', '', `<small>Šiandien žaista</small><b>${minutes(store.playedToday())}</b>`),
    el('div', '', `<small>Dar liko</small><b>${locked ? '🔒 užrakinta' : left === Infinity ? 'be ribos' : minutes(left)}</b>`));
  const bars = el('div', 'p-bars'), days = store.lastDays(7), top = Math.max(1800, ...days.map(d => d.sec));
  days.forEach((d, i) => bars.appendChild(el('div', i === 6 ? 'now' : '', `<span>${d.sec >= 30 ? Math.max(1, Math.round(d.sec / 60)) : ''}</span><i style="height:${Math.round(d.sec / top * 70)}px"></i><small>${DAYS[d.date.getDay()]}</small>`)));
  sum.appendChild(bars);

  const now = locked ? button('p-btn', '🔓 Atrakinti…', () => acts.onUnlock()) : button('p-btn danger', '🔒 Užrakinti dabar', () => acts.onLock());

  const on = el('label', 'p-set'), chk = el('input');
  chk.type = 'checkbox'; chk.checked = s.limitOn;
  chk.addEventListener('change', () => change({ limitOn: chk.checked }));
  on.append(el('span', '', '<b>Riboti žaidimo laiką</b>'), chk);

  const box = el('div', 'p-limit' + (s.limitOn ? '' : ' off'));
  const hours = s.limitUnit === 'h', step = hours ? 0.5 : 5, max = hours ? 12 : 600;
  const setN = n => change({ limitOn: true, limitN: Math.min(max, Math.max(hours ? 0.5 : 1, n)) });
  const num = el('input'); num.type = 'number'; num.min = hours ? 0.5 : 1; num.max = max; num.step = hours ? 0.5 : 1; num.value = s.limitN;
  num.addEventListener('change', () => { const n = parseFloat(String(num.value).replace(',', '.')); if (n > 0) setN(hours ? Math.round(n * 2) / 2 : Math.round(n)); else redraw(); });
  const unit = el('select');
  [['min', 'min.'], ['h', 'val.']].forEach(([v, t]) => { const o = el('option', '', t); o.value = v; o.selected = v === s.limitUnit; unit.appendChild(o); });
  unit.addEventListener('change', () => { if (unit.value === 'h') change({ limitUnit: 'h', limitN: Math.max(0.5, Math.round(s.limitN / 30) / 2) }); else change({ limitUnit: 'min', limitN: Math.round(s.limitN * 60) }); });
  const line = el('div', 'p-num');
  line.append(el('span', '', 'Leisti žaisti'), button('p-btn small', '−', () => setN(s.limitN > step ? s.limitN - step : s.limitN)), num,
    button('p-btn small', '+', () => setN(!hours && s.limitN < 5 ? 5 : s.limitN + step)), unit);
  const chips = el('div', 'p-chips');
  [[15, 'min', '15 min.'], [20, 'min', '20 min.'], [30, 'min', '30 min.'], [45, 'min', '45 min.'], [1, 'h', '1 val.'], [2, 'h', '2 val.']].forEach(([n, u, t]) =>
    chips.appendChild(button('p-tab' + (s.limitN === n && s.limitUnit === u ? ' on' : ''), t, () => change({ limitOn: true, limitN: n, limitUnit: u }))));
  box.append(line, chips);

  body.append(sum, now, on, box,
    choice('Kas atrakina, kai laikas baigiasi', [['parent', 'Tik tėvai (daugybos klausimas)'], ['day', 'Tėvai arba atsirakina kitą dieną']], s.relock, v => { s.relock = v; store.save(); }),
    choice('Siūlyti judėjimo pertraukėlę', [[0, 'Nesiūlyti'], [10, 'Kas 10 min.'], [15, 'Kas 15 min.'], [20, 'Kas 20 min.'], [30, 'Kas 30 min.']], s.breakEvery, v => { s.breakEvery = v; store.breakDone(); }),
    el('p', 'p-note', 'Laikas skaičiuojamas, kol vaikas žaidžia; pakeitus ribą – skaičiuojama iš naujo. Likus 5 ir 1 minutei vedlys įspėja, o pradėtą užduotį leidžiama pabaigti (iki 1 min.). Tada žaidimas užsirakina: norint atrakinti, reikia 2 sekundes palaikyti spyną ir atsakyti į daugybos klausimą.'),
    el('p', 'p-note', '<b>Kad užsirakintų visa planšetė, o ne tik šis žaidimas:</b> interneto programėlė pati išjungti kitų programų negali. Įjunkite „Android“ ekrano prisegimą (Nustatymai → Sauga → Ekrano arba programų prisegimas, su PIN kodu) ir prisekite šį žaidimą – tada vaikas negalės iš jo išeiti. Kitas būdas – „Google Family Link“ dienos laiko riba.'));
}

// ---- nuotraukos ----
function photosTab(body) {
  body.appendChild(el('p', 'p-note', 'Nuotraukos saugomos tik šioje planšetėje ir niekur nesiunčiamos. Geriausia – veidas per vidurį.'));
  const grid = el('div', 'p-photos');
  for (const id of Object.keys(FAMILY)) {
    const card = el('div', 'p-photo');
    const prev = el('div', 'p-prev');
    prev.appendChild(avatar(id));
    const up = photoButton('📷 Įkelti', 'p-btn', async data => {
      try { await store.mediaPut('photo:' + id, data); } catch { alert('Nepavyko išsaugoti nuotraukos – planšetėje gali trūkti vietos.'); return; }
      setPhoto(id, data);
      prev.innerHTML = ''; prev.appendChild(avatar(id));
    }, 360, true);
    const del = button('p-btn ghost', 'Piešinys', async () => {
      await store.mediaDel('photo:' + id); setPhoto(id, null);
      prev.innerHTML = ''; prev.appendChild(avatar(id));
    });
    card.append(prev, el('b', '', NAMES[id]), up, del);
    grid.appendChild(card);
  }
  body.appendChild(grid);
}


// ---- pagyrimų įrašai ----
function recTab(body) {
  body.appendChild(el('p', 'p-note', 'Įrašykite trumpus pagyrimus savo balsu, pvz.: „Šaunuolis, Domantai!“, „Mama tavimi didžiuojasi!“, „Tėtis sako – puiku!“. Žaidimas kartais juos paleis vietoj įprasto pagyrimo.'));
  const heard = el('span', 'p-heard'), hear = el('div', 'p-hear');
  hear.append(button('p-btn ghost', '▶ Paklausyti žaidimo pagyrimo', () => { const id = praise.sample(); heard.textContent = `„${audio.phraseText(id)}“`; audio.say(id); }), heard);
  const info = el('p', 'p-note', `Žaidime jau yra <b></b> paruoštų pagyrimų: trumpi, su vardu, pagal žaidimo temą, po klaidos, už kelis teisingus atsakymus iš eilės ir kiekvieno vedlio savi. Jie nesikartoja, kol nenuskamba visi.`), howMany = () => { info.querySelector('b').textContent = praise.allIds().length; };
  howMany(); audio.ready().then(howMany); body.append(info, hear);
  const list = el('div', 'p-recs');
  body.append(recorder('🎙 Įrašyti (iki 5 s)', 5, async blob => {
    if (blob) { await store.mediaPut('rec:' + Date.now(), { blob }); await loadRecordings(); }
    refresh();
  }), list);

  async function refresh() {
    list.innerHTML = '';
    const keys = (await store.mediaKeys()).filter(k => String(k).startsWith('rec:')).sort();
    if (!keys.length) list.appendChild(el('p', 'p-note', 'Įrašų dar nėra.'));
    keys.forEach((k, i) => {
      const row = el('div', 'p-rec');
      row.append(el('span', '', `Pagyrimas ${i + 1}`),
        button('p-btn', '▶', async () => {
          const r = await store.mediaGet(k);
          const buf = await audio.audioCtx().decodeAudioData(await r.blob.arrayBuffer());
          audio.say(buf);
        }),
        button('p-btn ghost', '🗑', async () => { await store.mediaDel(k); refresh(); loadRecordings(); }));
      list.appendChild(row);
    });
  }

  refresh();
}

// ---- savaitės ataskaita ----
const list = a => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' ir ' + a[a.length - 1]);
function reportTab(body) {
  const r = learn.report(), W = learn.plural, line = (icon, html, cls = '') => body.appendChild(el('div', 'p-line ' + cls, `<span>${icon}</span><div>${html}</div>`));
  body.appendChild(el('h3', 'p-h3', 'Paskutinės 7 dienos'));
  if (!r.rounds && !Object.keys(store.getState().learn).length) {
    body.appendChild(el('p', 'p-note', 'Duomenų dar nėra. Ataskaita atsiras, kai Domantas pažais raidžių, skaičių ar skiemenų žaidimus: įsimenama, į ką atsakoma iš karto, o kas painiojama. Painiojami dalykai žaidimuose parodomi dažniau.'));
    return;
  }
  const raund = n => `${n} ${W(n, ['raundą', 'raundus', 'raundų'])}`;
  line('🕒', `Žaidė <b>${minutes(r.sec)}</b> per ${r.days} ${W(r.days, ['dieną', 'dienas', 'dienų'])}, baigė ${raund(r.rounds)} ir surinko <b>⭐ ${r.stars}</b>.${r.lastRounds ? ` Ankstesnę savaitę – ${raund(r.lastRounds)}.` : ''}`);
  if (r.learned.length) line('🎉', 'Šią savaitę išmoko ' + list(r.learned.map(g => `<b>${g.list.length} ${W(g.list.length, g.kind)}</b> (${g.list.join(', ')})`)) + '.', 'yes');
  else line('🌱', 'Šią savaitę naujų raidžių, skaičių ar skiemenų dar neįtvirtino (reikia trijų teisingų atsakymų iš eilės).');
  if (r.pairs.length) line('🔀', 'Dar painioja ' + list(r.pairs.map(p => `<b>${p[0]}</b> su <b>${p[1]}</b>`)) + '. Šias poras žaidimas rodo dažniau.', 'warn');
  if (r.hard.length) line('🔁', `Dar sunkiau sekasi: <b>${r.hard.join(', ')}</b>.`, 'warn');
  if (!r.pairs.length && !r.hard.length) line('👍', 'Nuolat painiojamų raidžių, skaičių ar skiemenų nėra.', 'yes');
  const games = g => list(g.map(x => `<b>${x.name}</b> (${x.pct} %)`));
  if (r.best.length) line('⭐', `Geriausiai sekasi: ${games(r.best)} – tiek užduočių atlieka be klaidų.`);
  if (r.weak.length) line('💡', `Verta pažaisti kartu: ${games(r.weak)}.`);

  body.appendChild(el('p', 'p-legend', '<i class="got"></i> išmokta <i class="learning"></i> mokosi <i class="hard"></i> dar painioja <i></i> dar neklausta'));
  const map = (title, keys, open) => {
    const d = el('details', 'p-map'), box = el('div', 'p-keys');
    d.open = open;
    d.appendChild(el('summary', '', `${title}: išmokta ${keys.filter(k => learn.stateOf(k) === 'got').length} iš ${keys.length}`));
    keys.forEach(k => box.appendChild(el('span', learn.stateOf(k), k.slice(2))));
    d.appendChild(box); body.appendChild(d);
  };
  map('Raidės', LETTERS.map(l => 'l:' + l.ch), true);
  map('Skaičiai', range(0, 20).map(n => 'n:' + n), true);
  map('Skiemenys', [...SYLLABLES, ...SYLLABLES3].map(s => 's:' + s), false);
}

// ---- pažanga ----
function progressTab(body) {
  const s = store.getState();
  body.appendChild(el('p', 'p-note', `Iš viso žvaigždučių: ${store.totalStars()} (namelyje išleista ${s.spent}) · Lipdukų: ${s.stickers.length + s.shiny.length} · Nuotykių: ${s.adventures}. Kitas lygis atsirakina, kai vaikas gauna bent 2 žvaigždutes. Mygtukais − ir + galite atrakinti ar užrakinti patys (skaičius – aukščiausias atrakintas lygis).`));
  body.appendChild(button('p-btn', '🔓 Atrakinti visus lygius', () => {
    WORLDS.forEach(w => w.games.forEach(g => store.setLevel(g, store.MAX_LEVEL))); body.innerHTML = ''; progressTab(body);
  }));
  const table = el('div', 'p-table');
  for (const w of WORLDS) {
    if (!w.games.length) continue;
    table.appendChild(el('div', 'p-world', `${/^[a-z]+:/.test(w.icon) ? '💬' : w.icon} ${w.title}`));
    for (const g of w.games) {
      const row = el('div', 'p-row');
      const lvl = el('b', 'p-lvl', String(store.unlocked(g)));
      row.append(el('span', 'p-gname', GAME_INFO[g][0]), el('span', 'p-stat', `${s.rounds[g] || 0} raund. · ⭐ ${s.stars[g] || 0}`),
        button('p-btn small', '−', () => { store.setLevel(g, store.unlocked(g) - 1); lvl.textContent = store.unlocked(g); }),
        lvl,
        button('p-btn small', '+', () => { store.setLevel(g, store.unlocked(g) + 1); lvl.textContent = store.unlocked(g); }));
      table.appendChild(row);
    }
  }
  body.appendChild(table);
}

// ---- nustatymai ----
function settingsTab(body) {
  const s = store.getState();
  const cap = el('label', 'p-set');
  const chk = el('input'); chk.type = 'checkbox'; chk.checked = s.settings.captions;
  chk.addEventListener('change', () => { s.settings.captions = chk.checked; store.save(); document.body.classList.toggle('no-captions', !chk.checked); });
  cap.append(el('span', '', 'Rodyti vedlio žodžius užrašu'), chk);

  const mus = el('label', 'p-set');
  const mchk = el('input'); mchk.type = 'checkbox'; mchk.checked = s.settings.music;
  mchk.addEventListener('change', () => { s.settings.music = mchk.checked; store.save(); music.setEnabled(mchk.checked); });
  mus.append(el('span', '', 'Fono muzika meniu languose (melodiją vaikas renkasi pradžios lange, mygtuku „🎵 Muzika“)'), mchk);

  const homes = choice('Vedlio namelis: kada kraustytis į naują (daiktai perkami iš naujo)', [[0, 'kai įrengtas ir vaikas nori'], [7, 'kas savaitę'], [14, 'kas 2 savaites'], [30, 'kas mėnesį']], s.settings.homeDays || 0,
    v => { s.settings.homeDays = v; if (s.home) s.home.since = store.today(); store.save(); });

  const voice = audio.hasVoicePack() ? '✅ Lietuviškas balsas įdiegtas' : '⚠️ Balso failai nerasti – rodomi tik užrašai (arba planšetės balsas, jei yra lietuviškas)';
  const reset = button('p-btn danger', 'Ištrinti pažangą', () => {
    if (confirm('Ištrinti visas žvaigždutes, lipdukus, lobius, lygius, vedlio namelį, augintinius, misijas ir ataskaitos duomenis? Nuotraukos, įrašai, šeimos klausimai, piešiniai, knygelės, prizai, sukurta melodija ir laiko nustatymai liks.')) { store.resetProgress(); body.innerHTML = ''; settingsTab(body); }
  });
  const ver = window.__dm?.VERSION || '', note = el('p', 'p-note upd-note', update.ready() ? '✨ Nauja versija jau parsiųsta.' : '');
  const upd = button('p-btn', '🔄 Atnaujinti programėlę', async () => {
    if (upd.disabled) return;
    upd.disabled = true; note.textContent = 'Tikrinama…';
    let s = await update.check(true);
    if (s === 'loading') {
      note.textContent = '⏬ Parsiunčiama nauja versija. Neuždarykite žaidimo – baigus jis persikraus pats.';
      s = await update.loaded() ? 'ready' : 'failed';
    }
    if (s === 'ready' || s === 'off') return update.apply();
    note.textContent = { offline: '⚠️ Nėra interneto ryšio. Prisijunkite ir bandykite dar kartą.', failed: '⚠️ Parsiųsti nepavyko. Patikrinkite internetą ir bandykite dar kartą.' }[s] || `✅ Čia jau naujausia versija (${ver}).`;
    upd.disabled = false;
  });
  const credit = el('p', 'p-note small p-credit', `${music.CREDIT} (<a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">creativecommons.org/licenses/by/4.0</a>). Kūriniai: ${music.TRACKS.map(t => `„${t.title}“`).join(', ')}. Dauguma įrašų sutrumpinti, suvienodintas garsumas.`);
  body.append(mus, cap, homes, el('p', 'p-note', voice), upd, note, reset, credit,
    el('p', 'p-note small', `Versija ${ver} · Visi duomenys saugomi tik šioje planšetėje. Žaidimas naujos versijos ieško pats, kaskart jį atvėrus; atnaujinus pažanga lieka.`));
}
