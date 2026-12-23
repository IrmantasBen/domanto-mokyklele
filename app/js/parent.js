// Tėvų zona: žaidimo laikas ir užraktas, šeimos nuotraukos, įrašyti pagyrimai, pažanga, nustatymai.
import * as audio from './audio.js';
import * as store from './store.js';
import * as music from './music.js';
import { FAMILY, WORLDS, GAME_INFO, PERSON_TITLES as NAMES } from './data.js';
import { el, button as baseButton } from './ui.js';
import { avatar, setPhoto } from './art.js';

// Tėvų zona slenkama, todėl mygtukai veikia tik pilnai paspaudus ('click'), o ne vos palietus.
// Be to, failo pasirinkimo langą naršyklė atidaro tik po 'click'.
function button(cls, content, fn) {
  const b = baseButton(cls, content);
  if (fn) b.addEventListener('click', fn);
  return b;
}


// Tėvų įrašai -> AudioBuffer sąrašas pagyrimams
export async function loadRecordings() {
  try {
    const keys = (await store.mediaKeys()).filter(k => String(k).startsWith('rec:'));
    const bufs = [];
    for (const k of keys) {
      const r = await store.mediaGet(k);
      if (!r?.blob) continue;
      try { bufs.push(await audio.audioCtx().decodeAudioData(await r.blob.arrayBuffer())); } catch {}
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
  const TABS = [['Laikas', b => timeTab(b, { onLock, onUnlock })], ['Nuotraukos', photosTab], ['Pagyrimai', recTab], ['Pažanga', progressTab], ['Nustatymai', settingsTab]];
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
    const input = el('input');
    input.type = 'file'; input.accept = 'image/*'; input.hidden = true;
    input.addEventListener('change', async () => {
      const f = input.files?.[0];
      if (!f) return;
      input.value = '';
      let data;
      try {
        data = await squarePhoto(f);
        await store.mediaPut('photo:' + id, data);
      } catch { alert('Nepavyko įkelti šios nuotraukos. Pabandykite kitą (JPG arba PNG).'); return; }
      setPhoto(id, data);
      prev.innerHTML = ''; prev.appendChild(avatar(id));
    });
    const up = button('p-btn', '📷 Įkelti', () => input.click());
    const del = button('p-btn ghost', 'Piešinys', async () => {
      await store.mediaDel('photo:' + id); setPhoto(id, null);
      prev.innerHTML = ''; prev.appendChild(avatar(id));
    });
    card.append(prev, el('b', '', NAMES[id]), up, del, input);
    grid.appendChild(card);
  }
  body.appendChild(grid);
}

async function squarePhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const S = 360, c = document.createElement('canvas');
    c.width = c.height = S;
    const side = Math.min(img.width, img.height);
    // šiek tiek aukščiau centro – veidai dažniausiai viršutinėje dalyje
    const sx = (img.width - side) / 2, sy = Math.max(0, (img.height - side) / 2 - (img.height - side) * 0.25);
    c.getContext('2d').drawImage(img, sx, sy, side, side, 0, 0, S, S);
    return c.toDataURL('image/jpeg', 0.85);
  } finally { URL.revokeObjectURL(url); }
}

// ---- pagyrimų įrašai ----
function recTab(body) {
  body.appendChild(el('p', 'p-note', 'Įrašykite trumpus pagyrimus savo balsu, pvz.: „Šaunuolis, Domantai!“, „Mama tavimi didžiuojasi!“, „Tėtis sako – puiku!“. Žaidimas kartais juos paleis vietoj įprasto pagyrimo.'));
  const list = el('div', 'p-recs');
  const recBtn = button('p-btn rec', '🎙 Įrašyti (iki 5 s)', () => toggle());
  body.append(recBtn, list);
  let mr = null, chunks = [], timer = null;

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

  async function toggle() {
    if (mr) { mr.stop(); return; }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      chunks = [];
      mr = new MediaRecorder(stream);
      mr.ondataavailable = e => e.data.size && chunks.push(e.data);
      mr.onstop = async () => {
        clearTimeout(timer);
        stream.getTracks().forEach(t => t.stop());
        const blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
        mr = null;
        recBtn.innerHTML = '🎙 Įrašyti (iki 5 s)'; recBtn.classList.remove('on');
        if (blob.size > 1000) { await store.mediaPut('rec:' + Date.now(), { blob }); await loadRecordings(); }
        refresh();
      };
      mr.start();
      recBtn.innerHTML = '⏹ Sustabdyti'; recBtn.classList.add('on');
      timer = setTimeout(() => mr?.state === 'recording' && mr.stop(), 5000);
    } catch {
      alert('Nepavyko įjungti mikrofono. Leiskite naršyklei naudoti mikrofoną.');
    }
  }
  refresh();
}

// ---- pažanga ----
function progressTab(body) {
  const s = store.getState();
  body.appendChild(el('p', 'p-note', `Iš viso žvaigždučių: ${store.totalStars()} · Lipdukų: ${s.stickers.length} · Nuotykių: ${s.adventures}. Kitas lygis atsirakina, kai vaikas gauna bent 2 žvaigždutes. Mygtukais − ir + galite atrakinti ar užrakinti patys (skaičius – aukščiausias atrakintas lygis).`));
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

  const voice = audio.hasVoicePack() ? '✅ Lietuviškas balsas įdiegtas' : '⚠️ Balso failai nerasti – rodomi tik užrašai (arba planšetės balsas, jei yra lietuviškas)';
  const reset = button('p-btn danger', 'Ištrinti pažangą', () => {
    if (confirm('Ištrinti visas žvaigždutes, lipdukus, lobius ir lygius? Nuotraukos, įrašai, piešiniai ir laiko nustatymai liks.')) { store.resetProgress(); body.innerHTML = ''; settingsTab(body); }
  });
  const upd = button('p-btn', '🔄 Atnaujinti programėlę', async () => {
    upd.textContent = 'Tikrinama…';
    try {
      const r = await navigator.serviceWorker?.getRegistration();
      await r?.update();
      const sw = r?.installing || r?.waiting;
      // palaukiam, kol nauja versija bus visa parsiųsta (iki 60 s)
      if (sw && sw.state !== 'activated') await new Promise(res => {
        sw.addEventListener('statechange', () => { if (sw.state === 'activated' || sw.state === 'redundant') res(); });
        setTimeout(res, 60000);
      });
    } catch {}
    location.reload();
  });
  body.append(mus, cap, el('p', 'p-note', voice), upd, reset,
    el('p', 'p-note small', `Versija ${window.__dm?.VERSION || ''} · Visi duomenys saugomi tik šioje planšetėje.`));
}
