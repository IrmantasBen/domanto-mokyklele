// Šeimos klausimai: tėvai Tėvų zonoje sukuria klausimų (nuotrauka, balsas, 2–4 atsakymai), o vaikas į juos atsako.
// Kol savų nėra, klausiama paruoštų apie šeimos narius (frazės ff:<id>). Viskas saugoma tik planšetėje (IndexedDB, raktai fq:<laikas>).
import * as audio from './audio.js';
import * as store from './store.js';
import { FAMILY, FAMILY_IDS, PERSON_TITLES, shuffle, sample } from './data.js';
import { el, button, tap } from './ui.js';
import { avatar, pic } from './art.js';
import { askAloud } from './games/quiz.js';
import { button as pbutton, recorder, photoButton } from './parent-kit.js';

// Paruošti klausimai: [id, teisingi atsakymai (parenkamas vienas), netinkami]
const READY = [['dad', ['tetis'], ['senelis', 'mikas', 'vytis']], ['mom', ['mama'], ['mociute', 'azuolas']], ['brother', ['azuolas'], ['benas', 'mikas']], ['grandpa', ['senelis'], ['tetis', 'vytis', 'benas']],
  ['grandma', ['mociute'], ['mama', 'tetis']], ['garden', ['mikas', 'benas'], ['senelis', 'mociute', 'tetis']], ['cousin', ['vytis'], ['mikas', 'benas']], ['me', ['domantas'], ['benas', 'vytis', 'mikas']]];
export const FAMILY_PHRASES = ['ff:new', 'ff:play', ...READY.map(q => 'ff:' + q[0])];
const MAX = 40, ROUND = 6;
const title = id => FAMILY[id].full[0] + FAMILY[id].full.slice(1).toLowerCase();
const settings = () => store.getState().settings;

export async function questions() {
  const keys = (await store.mediaKeys()).filter(k => String(k).startsWith('fq:')).sort();
  return (await Promise.all(keys.map(async k => ({ key: k, ...await store.mediaGet(k) })))).filter(q => q.a?.length);
}

// ---------- vaikui ----------
export async function showFamily(app) {
  if (!app.enter('world theme-family', 'world', app.hub)) return;
  const { screen } = app, top = el('div', 'world-top'), box = el('div', 'fam-start'), row = el('div', 'fam-faces');
  top.append(button('round home', '<span>⬅</span>', app.back), el('h2', 'world-title', '👨‍👩‍👦 Šeimos klausimai'));
  FAMILY_IDS.forEach((id, i) => { const a = avatar(id); a.style.animationDelay = i * 0.06 + 's'; tap(a, () => { audio.sfx.tap(); audio.say('w:' + FAMILY[id].full); }); row.appendChild(a); });
  const go = button('play', '▶'), note = el('p', 'fam-note', '');
  box.append(row, go, note);
  screen.append(top, box);
  const own = await questions().catch(() => []);
  if (!screen.contains(box)) return;
  const ready = settings().famReady !== false || !own.length;
  note.innerHTML = own.length ? `Klausimų: <b>${own.length + (ready ? READY.length : 0)}</b>` : 'Tėvams: savo klausimų su nuotraukomis ir jūsų balsu sukursite Tėvų zonoje, skirtuke „Klausimai“.';
  tap(go, async () => { audio.sfx.good(); await playFamily(app, own, ready); showFamily(app); });
  audio.say('wd:family', own.length ? 'ff:play' : 'ff:new');
}

// Raundas: pirmiausia tėvų klausimai (rečiau klausti – anksčiau), trūkstami – iš paruoštų
async function playFamily(app, own, ready) {
  const asked = (store.getState().famAsked ||= {});
  const mine = shuffle(own).sort((a, b) => (asked[a.key] || 0) - (asked[b.key] || 0)).slice(0, ROUND);
  const list = shuffle([...mine, ...(ready ? sample(READY, Math.max(0, ROUND - mine.length)) : [])]);
  const game = {
    id: 'famq', world: 'family', tasks: list.length,
    async play(api) {
      api.screen.classList.add('quiz-mode');
      for (const q of list) {
        if (!api.alive) return;
        api.clear();
        await (Array.isArray(q) ? askReady(api, q) : askOwn(api, q));
        if (q.key && api.alive) { asked[q.key] = (asked[q.key] || 0) + 1; store.save(); }
        api.step();
      }
    },
  };
  return app.play(game, { short: true, level: 1 });
}
async function askReady(api, [id, right, wrong]) {
  const ok = shuffle(right)[0], card = el('div', 'quiz-q');
  card.appendChild(el('span', '', audio.phraseText('ff:' + id)));
  api.stage.appendChild(card);
  await askAloud(api, { card, q: ['ff:' + id], after: ['w:' + FAMILY[ok].full], opts: shuffle([ok, ...sample(wrong, 2)]).map(x => ({ p: '@' + x, t: title(x), id: 'w:' + FAMILY[x].full, ok: x === ok })) });
}
const voiceOf = async b => { if (!b) return null; try { return await audio.decode(b); } catch { return null; } };
async function askOwn(api, q) {
  const [voice, ...answers] = await Promise.all([voiceOf(q.voice), ...q.a.map(a => voiceOf(a.voice))]);
  if (!api.alive) return;
  const card = el('div', 'quiz-q fam-q' + (q.img ? ' with-photo' : ''));
  if (q.img) card.appendChild(pic(q.img, 'fam-photo'));
  if (q.q) card.appendChild(el('span', '')).textContent = q.q;
  if (!q.img && !q.q) card.appendChild(el('span', '', '👂'));
  api.stage.appendChild(card);
  const opts = q.a.map((a, i) => ({ p: a.img || (a.who ? '@' + a.who : ''), t: a.t || '', id: answers[i] || (a.who && !a.t ? FAMILY[a.who].say : audio.hasVoice('qa:' + a.t) ? 'qa:' + a.t : null), ok: i === q.ok }));
  await askAloud(api, { card, q: [voice], after: [opts[q.ok].id], opts: shuffle(opts) });
}

// ---------- tėvams: klausimų kūrimas ----------
let draft = null;                                              // pradėtas pildyti klausimas nedingsta netyčia uždarius langą
export async function questionsTab(body) {
  if (draft) { form(body); return; }
  body.innerHTML = '';
  body.appendChild(el('p', 'p-note', 'Sukurkite klausimų apie savo šeimą: „Kur gyvena močiutė Sandra?“, „Kas šioje nuotraukoje?“, „Kaip vadinasi mūsų šuo?“. Pridėkite nuotrauką ir įrašykite klausimą savo balsu – vaikas jį išgirs. Klausimai, nuotraukos ir įrašai saugomi tik šioje planšetėje ir niekur nesiunčiami.'));
  const add = pbutton('p-btn', '➕ Naujas klausimas', () => { draft = { q: '', img: null, voice: null, a: [{}, {}, {}, {}], ok: 0 }; form(body); }), list = el('div', 'p-recs');
  const chk = el('input'), set = el('label', 'p-set');
  chk.type = 'checkbox'; chk.checked = settings().famReady !== false;
  chk.addEventListener('change', () => { settings().famReady = chk.checked; store.save(); });
  set.append(el('span', '', `Klausti ir ${READY.length} paruoštų klausimų (kuo vardu tėtis, močiutė ir pan.)`), chk);
  body.append(add, list, set);
  const all = await questions().catch(() => []);
  if (all.length >= MAX) { add.disabled = true; add.textContent = `Daugiausia ${MAX} klausimų`; }
  if (!all.length) list.appendChild(el('p', 'p-note', 'Savo klausimų dar nėra.'));
  all.forEach(q => {
    const row = el('div', 'p-rec p-fq'), text = el('span'), thumb = el('div', 'p-thumb');
    if (q.img) thumb.appendChild(pic(q.img)); else thumb.textContent = '❓';
    text.textContent = q.q || 'Klausimas tik balsu';
    text.appendChild(el('small', '', `Atsakymų: ${q.a.length}${q.voice ? ' · 🎙 įgarsintas' : ' · be balso – vaikas klausimo negirdės'}`));
    row.append(thumb, text, pbutton('p-btn small', '✏️', () => { draft = { ...q, a: [0, 1, 2, 3].map(i => ({ ...(q.a[i] || {}) })) }; form(body); }),
      pbutton('p-btn small ghost', '🗑', async () => { if (!confirm('Ištrinti šį klausimą?')) return; await store.mediaDel(q.key); questionsTab(body); }));
    list.appendChild(row);
  });
}

function form(body) {
  const d = draft, redraw = () => { const y = body.parentNode?.scrollTop; form(body); if (body.parentNode) body.parentNode.scrollTop = y; };
  body.innerHTML = '';
  const listen = blob => pbutton('p-btn small', '▶', async () => { const b = await voiceOf(blob); if (b) audio.say(b); });
  const drop = fn => pbutton('p-btn small ghost', '✕', () => { fn(); redraw(); });
  const field = (value, holder, onInput, max) => { const i = el('input', 'p-text'); i.type = 'text'; i.value = value || ''; i.placeholder = holder; i.maxLength = max; i.addEventListener('input', () => onInput(i.value.trim())); return i; };

  const main = el('div', 'p-form');
  main.append(el('h3', '', d.key ? 'Klausimo taisymas' : 'Naujas klausimas'), field(d.q, 'Klausimas, pvz., Kur gyvena močiutė Sandra?', v => { d.q = v; }, 120));
  const media = el('div', 'p-media');
  if (d.img) { const t = el('div', 'p-thumb big'); t.appendChild(pic(d.img)); media.append(t, drop(() => { d.img = null; })); }
  media.append(photoButton(d.img ? '📷 Keisti nuotrauką' : '📷 Nuotrauka (nebūtina)', 'p-btn ghost', x => { d.img = x; redraw(); }, 900, false),
    recorder(d.voice ? '🎙 Įrašyti iš naujo' : '🎙 Įrašyti klausimą balsu', 12, b => { if (b) d.voice = b; redraw(); }));
  if (d.voice) media.append(listen(d.voice), drop(() => { d.voice = null; }));
  main.append(media, el('p', 'p-note', 'Atsakymai (2–4). Pažymėkite teisingą. Atsakymas gali būti užrašas, nuotrauka arba šeimos narys; 🎙 – kad vaikas jį ir išgirstų.'));

  d.a.forEach((a, i) => {
    const row = el('div', 'p-ans' + (d.ok === i ? ' ok' : '')), r = el('input');
    r.type = 'radio'; r.name = 'ok'; r.checked = d.ok === i; r.title = 'Teisingas atsakymas';
    r.addEventListener('change', () => { d.ok = i; main.querySelectorAll('.p-ans').forEach((x, k) => x.classList.toggle('ok', k === i)); });
    const who = el('select');
    [['', '👤 Šeimos narys…'], ...FAMILY_IDS.map(id => [id, PERSON_TITLES[id]])].forEach(([v, t]) => { const o = el('option', '', t); o.value = v; o.selected = (a.who || '') === v; who.appendChild(o); });
    who.addEventListener('change', () => { a.who = who.value || null; if (a.who) a.img = null; redraw(); });
    row.append(r, field(a.t, `${i + 1} atsakymas${i > 1 ? ' (nebūtinas)' : ''}`, v => { a.t = v; }, 40), who);
    if (a.img || a.who) { const t = el('div', 'p-thumb'); t.appendChild(pic(a.img || '@' + a.who)); row.append(t, drop(() => { a.img = null; a.who = null; })); }
    row.append(photoButton('📷', 'p-btn small ghost', x => { a.img = x; a.who = null; redraw(); }, 360, true), recorder('🎙', 5, b => { if (b) a.voice = b; redraw(); }, 'p-btn small rec'));
    if (a.voice) row.append(listen(a.voice), drop(() => { a.voice = null; }));
    main.appendChild(row);
  });

  const err = el('p', 'p-err');
  const save = pbutton('p-btn', '✔ Išsaugoti', async () => {
    const full = a => a.t || a.img || a.who, a = d.a.filter(full).map(({ t, img, who, voice }) => ({ t: t || '', img: img || null, who: who || null, voice: voice || null }));
    err.textContent = !d.q && !d.voice ? 'Parašykite klausimą arba įrašykite jį balsu.' : a.length < 2 ? 'Reikia bent dviejų atsakymų.' : !full(d.a[d.ok]) ? 'Teisingu pažymėtas tuščias atsakymas.' : '';
    if (err.textContent) return;
    try { await store.mediaPut(d.key || 'fq:' + Date.now(), { q: d.q, img: d.img, voice: d.voice, a, ok: d.a.filter(full).indexOf(d.a[d.ok]) }); }
    catch { err.textContent = 'Nepavyko išsaugoti – planšetėje gali trūkti vietos.'; return; }
    draft = null; questionsTab(body);
  });
  main.append(err, save, pbutton('p-btn ghost', 'Atšaukti', () => { draft = null; questionsTab(body); }));
  body.appendChild(main);
}
