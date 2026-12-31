// Šeimos prizų parduotuvė: tėvai (Tėvų zona → „Prizai“) įrašo tikrus prizus ir jų kainas, vaikas taupo ir perka.
// Nupirkus atsiranda bilietas; jis dingsta, kai tėvai pažymi „Atiduota“. Nuotraukos ir balso įrašai lieka tik planšetėje.
// Frazės: pz:* (tools/phrases-town.json).
import * as audio from './audio.js';
import * as store from './store.js';
import { el, button, animate, confetti, overlay } from './ui.js';
import { pic } from './art.js';
import { payStars } from './pay.js';
import { button as pbutton, recorder, photoButton } from './parent-kit.js';

const S = () => store.getState(), list = () => (S().settings.shop ||= []);
const key = (x, what) => `shop:${x.id}:${what}`, img = x => (x.img ? store.mediaGet(key(x, 'img')).catch(() => null) : Promise.resolve(null));
export const MIN = 10, MAX = 500, waiting = () => S().won.filter(w => w.shop && !w.given);
// Prizas, kuriam vaikas taupo, jau įperkamas (kai nieko nepasirinkta – pigiausias)
export const prizeReady = () => list().some(x => x.text && x.id === S().prizeGoal && store.purse() >= x.price);
function face(x) {
  const n = el('div', 'pz-face'); n.appendChild(pic(x.icon || '🎁'));
  img(x).then(d => { if (d) n.replaceChildren(pic(d)); });
  return n;
}

export function showPrizes(app, back) {
  if (!app.enter('town prizes', 'prizes', back)) return;
  const top = el('div', 'world-top'), grid = el('div', 'pz-grid'), all = list().filter(x => x.text);
  grid.classList.toggle('many', all.length > 3);
  top.append(button('round home', '<span>⬅</span>', app.back), el('h2', 'world-title', '🎁 Prizų parduotuvė'), el('div', 'pill stars', `⭐ <b>${store.purse()}</b>`));
  all.forEach(x => {
    const ok = store.purse() >= x.price, b = button('pz-card' + (ok ? ' ok' : '') + (S().prizeGoal === x.id ? ' goal' : ''), face(x), () => choose(x, b)), t = el('b', 'pz-text');
    t.textContent = x.text; b.dataset.id = x.id;
    b.append(t, el('span', 'goal-bar', `<i style="width:${Math.min(100, Math.round(100 * store.purse() / x.price))}%"></i><b>${Math.min(store.purse(), x.price)} / ${x.price} ⭐</b>`));
    grid.appendChild(b);
  });
  if (!all.length) grid.append(el('div', 'pz-none', '<span>🎁</span><b>Čia bus tikri prizai!</b><p>Tėveliai juos prideda Tėvų zonoje 🔒, skirtuke „Prizai“.</p>'));
  app.screen.append(top, grid);
  const mine = waiting();
  if (mine.length) {
    const row = el('div', 'pz-tickets');
    mine.slice(-4).forEach(w => { const b = button('pz-ticket', '', () => { audio.sfx.flip(); animate(b, 'pop', 400); audio.say('pz:wait'); }), t = el('b'); t.textContent = w.text; b.append(el('span', '', '🎟️'), t); row.appendChild(b); });
    app.screen.append(row);
  }
  app.later(() => audio.say(all.length ? 'pz:hi' : 'pz:empty'), 300);

  async function choose(x, node) {
    audio.sfx.tap();
    if (store.purse() < x.price) {
      S().prizeGoal = x.id; store.save();
      grid.querySelectorAll('.goal').forEach(n => n.classList.remove('goal')); node.classList.add('goal'); animate(node, 'pop', 400);
      audio.say('pz:poor', await voice(x)); return;
    }
    payStars({ node: face(x), price: x.price, say: ['pz:pay'], onPaid: () => paid(x) });
  }
  async function voice(x) { try { const b = x.voice && await store.mediaGet(key(x, 'voice')); return b ? await audio.decode(b) : null; } catch { return null; } }
  async function paid(x) {
    const st = S();
    store.spend(x.price);
    st.won.push({ day: store.today(), text: x.text, icon: x.icon, given: false, shop: true }); st.won = [...st.won.filter(w => !w.given), ...st.won.filter(w => w.given).slice(-30)];
    if (st.prizeGoal === x.id) st.prizeGoal = null;
    const f = face(x), say = await voice(x);
    if (x.once) await removePrize(x);
    store.save(); audio.sfx.tada(3); confetti(140);
    const { card, close } = overlay('reward prize'), t = el('b', 'pz-text'), tick = el('div', 'pz-big');
    t.textContent = x.text; tick.append(el('span', '', '🎟️'), f, t);
    card.append(tick, button('big next', '✔', () => { audio.stop(); close(); showPrizes(app, back); }));
    audio.say('pz:won', say);
  }
}
async function removePrize(x) {
  S().settings.shop = list().filter(y => y.id !== x.id); store.save();
  await Promise.all(['img', 'voice'].map(k => store.mediaDel(key(x, k)).catch(() => {})));
}

// ---------- tėvams ----------
const ICONS = ['🎁', '🍦', '🍕', '🎬', '🎡', '🦁', '🏊', '🚲', '🧸', '🎈', '🏕️', '📚', '🎣', '⚽', '🍿', '🎳', '🍰', '🚗'];
const IDEAS = [['🍦', 'Ledai', 100], ['📚', 'Dvi pasakos vakare', 50], ['🍕', 'Picų vakaras', 200], ['🏊', 'Į baseiną', 250], ['🎬', 'Į kiną', 300], ['🎣', 'Žvejyba su seneliu', 300], ['🧸', 'Naujas žaisliukas', 500]];
export function givenList(body, save, only = () => true) {        // laimėti ir nupirkti prizai, kurių tėvai dar neatidavė
  const wait = S().won.filter(w => !w.given && only(w));
  if (!wait.length) return;
  body.appendChild(el('h3', 'p-h3', '🏆 Prizai, kurių vaikas laukia'));
  wait.forEach(w => {
    const row = el('div', 'p-line yes'), t = el('div'); t.textContent = `${w.text} (${w.day}${w.shop ? ', nupirkta' : ''})`;
    row.append(el('span', '', w.icon), t, pbutton('p-btn small', 'Atiduota ✔', () => { w.given = true; save(); }));
    body.appendChild(row);
  });
}
export function prizesTab(body) {
  const redraw = () => { const y = body.parentNode?.scrollTop; body.innerHTML = ''; prizesTab(body); if (body.parentNode) body.parentNode.scrollTop = y; };
  const save = () => { store.save(); redraw(); };
  body.appendChild(el('p', 'p-note', 'Įrašykite tikrus prizus ir jų kainas – vaikas juos matys miestelio prizų parduotuvėje ir taupys žvaigždutes.'));
  givenList(body, save);
  body.appendChild(el('h3', 'p-h3', `Parduotuvės prizai (vaikas dabar turi ${store.purse()} ⭐)`));
  if (!list().length) body.appendChild(el('p', 'p-note', 'Kol kas tuščia. Pasirinkite idėją žemiau arba pridėkite savo.'));
  list().forEach(x => {
    const form = el('div', 'p-form p-shop'), text = el('input', 'p-text'), icons = el('div', 'p-chips'), media = el('div', 'p-media'), cost = el('div', 'p-media p-cost');
    form.dataset.id = x.id;
    text.type = 'text'; text.value = x.text; text.maxLength = 40; text.placeholder = 'Kas tai per prizas?';
    text.addEventListener('change', () => { x.text = text.value.trim(); store.save(); });
    const keep = fn => { x.text = text.value.trim(); fn(); save(); }, step = n => keep(() => { x.price = Math.min(MAX, Math.max(MIN, x.price + n)); });
    ICONS.forEach(e => icons.appendChild(pbutton('p-tab' + (x.icon === e ? ' on' : ''), e, () => keep(() => { x.icon = e; }))));
    cost.append(el('span', '', 'Kaina:'), pbutton('p-btn small', '−50', () => step(-50)), pbutton('p-btn small', '−10', () => step(-10)), el('b', 'p-lvl', `${x.price} ⭐`), pbutton('p-btn small', '+10', () => step(10)), pbutton('p-btn small', '+50', () => step(50)));
    const put = async (what, val) => { x.text = text.value.trim(); try { await store.mediaPut(key(x, what), val); x[what] = true; } catch { alert('Nepavyko išsaugoti – planšetėje gali trūkti vietos.'); } save(); };
    const drop = what => pbutton('p-btn small ghost', '✕', async () => { x[what] = false; await store.mediaDel(key(x, what)).catch(() => {}); save(); });
    if (x.img) { const t = el('div', 'p-thumb'); img(x).then(d => d && t.appendChild(pic(d))); media.append(t, drop('img')); }
    media.append(photoButton(x.img ? '📷 Keisti' : '📷 Nuotrauka', 'p-btn small ghost', d => put('img', d), 500, true), recorder(x.voice ? '🎙 Iš naujo' : '🎙 Balsas', 10, b => { if (b) put('voice', b); }, 'p-btn small rec'));
    if (x.voice) media.append(drop('voice'));
    const once = el('label', 'p-set'), box = el('input'); box.type = 'checkbox'; box.checked = !!x.once; box.addEventListener('change', () => { x.once = box.checked; store.save(); }); once.append(el('span', '', 'Vienkartinis (nupirktas dingsta iš parduotuvės)'), box);
    media.append(pbutton('p-btn small ghost', '🗑 Pašalinti', async () => { if (x.text && !confirm(`Pašalinti prizą „${x.text}“?`)) return; await removePrize(x); redraw(); }));
    form.append(text, icons, cost, media, once); body.appendChild(form);
  });
  const add = (icon = '🎁', text = '', price = 100) => { list().push({ id: Date.now().toString(36) + Math.random().toString(36).slice(2, 5), text, icon, price, img: false, voice: false, once: false }); save(); };
  const acts = el('div', 'p-media'), full = list().length >= 8, more = pbutton('p-btn', '➕ Pridėti prizą', () => add());
  more.disabled = full; acts.append(more); body.appendChild(acts);
  if (!full) {
    body.appendChild(el('h3', 'p-h3', 'Idėjos (paspauskite, kad pridėtumėte)'));
    const ideas = el('div', 'p-chips');
    IDEAS.filter(([, t]) => !list().some(x => x.text === t)).forEach(([i, t, c]) => ideas.appendChild(pbutton('p-tab p-idea', `${i} ${t} · ${c} ⭐`, () => add(i, t, c))));
    body.appendChild(ideas);
  }
  body.appendChild(el('p', 'p-note', 'Prizai, nuotraukos ir balso įrašai saugomi tik šioje planšetėje. Be užrašo prizas vaikui nerodomas.'));
}
export const PRIZE_PHRASES = ['pz:hi', 'pz:empty', 'pz:poor', 'pz:pay', 'pz:won', 'pz:wait'];
