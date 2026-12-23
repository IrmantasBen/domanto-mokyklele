// Tėvų zona: šeimos nuotraukos, įrašyti pagyrimai, pažanga, nustatymai.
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

export function openParent(onClose) {
  const screen = document.getElementById('screen');
  audio.stop();
  screen.innerHTML = '';
  screen.className = 'screen parent';
  const head = el('div', 'p-head');
  const tabs = el('div', 'p-tabs');
  const body = el('div', 'p-body');
  head.append(el('h2', '', '👨‍👩‍👦‍👦 Tėvų zona'), button('p-close', 'Uždaryti ✕', () => onClose()));
  screen.append(head, tabs, body);
  const TABS = [['Nuotraukos', photosTab], ['Pagyrimai', recTab], ['Pažanga', progressTab], ['Nustatymai', settingsTab]];
  const btns = TABS.map(([name, fn], i) => {
    const b = button('p-tab', name, () => { btns.forEach(x => x.classList.remove('on')); b.classList.add('on'); body.innerHTML = ''; fn(body); });
    tabs.appendChild(b);
    return b;
  });
  btns[0].classList.add('on');
  photosTab(body);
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
  body.appendChild(el('p', 'p-note', `Iš viso žvaigždučių: ${store.totalStars()} · Lipdukų: ${s.stickers.length}. Kitas lygis atsirakina, kai vaikas gauna bent 2 žvaigždutes. Mygtukais − ir + galite atrakinti ar užrakinti patys (skaičius – aukščiausias atrakintas lygis).`));
  body.appendChild(button('p-btn', '🔓 Atrakinti visus lygius', () => {
    WORLDS.forEach(w => w.games.forEach(g => store.setLevel(g, store.MAX_LEVEL))); body.innerHTML = ''; progressTab(body);
  }));
  const table = el('div', 'p-table');
  for (const w of WORLDS) {
    if (!w.games.length) continue;
    table.appendChild(el('div', 'p-world', `${w.icon} ${w.title}`));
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
  const limit = el('div', 'p-set');
  limit.appendChild(el('span', '', 'Dienos žaidimo laikas'));
  const sel = el('select');
  [[0, 'Neribotas'], [10, '10 min.'], [15, '15 min.'], [20, '20 min.'], [30, '30 min.'], [45, '45 min.'], [60, '1 val.']].forEach(([v, t]) => {
    const o = el('option', '', t); o.value = v; if (s.settings.dailyLimit === v) o.selected = true; sel.appendChild(o);
  });
  sel.addEventListener('change', () => { s.settings.dailyLimit = Number(sel.value); store.save(); });
  limit.appendChild(sel);
  const played = s.playDay === new Date().toISOString().slice(0, 10) ? Math.round(s.playSec / 60) : 0;

  const cap = el('label', 'p-set');
  const chk = el('input'); chk.type = 'checkbox'; chk.checked = s.settings.captions;
  chk.addEventListener('change', () => { s.settings.captions = chk.checked; store.save(); document.body.classList.toggle('no-captions', !chk.checked); });
  cap.append(el('span', '', 'Rodyti Giliuko žodžius užrašu'), chk);

  const mus = el('label', 'p-set');
  const mchk = el('input'); mchk.type = 'checkbox'; mchk.checked = s.settings.music;
  mchk.addEventListener('change', () => { s.settings.music = mchk.checked; store.save(); music.setEnabled(mchk.checked); });
  mus.append(el('span', '', 'Fono muzika meniu languose'), mchk);

  const voice = audio.hasVoicePack() ? '✅ Lietuviškas balsas įdiegtas' : '⚠️ Balso failai nerasti – rodomi tik užrašai (arba planšetės balsas, jei yra lietuviškas)';
  const reset = button('p-btn danger', 'Ištrinti pažangą', () => {
    if (confirm('Ištrinti visas žvaigždutes, lipdukus ir lygius? Nuotraukos ir įrašai liks.')) { store.resetProgress(); body.innerHTML = ''; settingsTab(body); }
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
  body.append(limit, el('p', 'p-note', `Šiandien žaista: ${played} min.`), mus, cap, el('p', 'p-note', voice), upd, reset,
    el('p', 'p-note small', `Versija ${window.__dm?.VERSION || ''} · Visi duomenys saugomi tik šioje planšetėje.`));
}
