// Pagyrimai: ką pasakyti po teisingo atsakymo, po klaidos ir raundo pabaigoje.
// Kiekvienos rūšies frazės eina per „maišelį“: kol nenuskamba visos, nė viena nepasikartoja (įsimenama ir išjungus planšetę).
// Rūšys (frazės: data/phrases.json ir tools/phrases-praise.json, kiekis nustatomas pats):
//   ok – trumpi, okd – su vardu, prf – linksmi palyginimai, prw:<skyrius> – pagal žaidimo temą, prm:<vedlys> – vedlio balsu,
//   prh – šeima, prt – pavyko po klaidos, prs:3|5|10|more – teisingi iš eilės, en:pr – angliški;
//   no – bandyk dar, endp / end / endk – raundo pabaiga su 3 / 2 / 1 žvaigždute.
import * as audio from './audio.js';
import { getState, save } from './store.js';
import { MASCOTS, mascotId } from './mascots.js';
import { WORLDS, rnd, shuffle } from './data.js';

const RECORDED = 0.3;                                          // kaip dažnai skamba tėvų įrašai (jei jų yra)
let streak = 0, long = false, recBag = [], recAll = null;
const last = {};

// Rūšies frazės, kurių balsas jau įkeltas
const idsOf = kind => { const out = []; for (let i = 1; audio.hasVoice(`${kind}:${i}`); i++) out.push(i); return out; };
export function draw(kind) {
  const all = idsOf(kind); if (!all.length) return null;
  const said = (getState().said ??= {});
  let bag = (said[kind] || []).filter(i => all.includes(i));
  if (!bag.length) { bag = shuffle(all); if (bag.length > 1 && bag[bag.length - 1] === last[kind]) bag.unshift(bag.pop()); }
  const i = last[kind] = bag.pop();
  said[kind] = bag; save();
  return `${kind}:${i}`;
}
function drawRecording() {
  const all = audio.getRecordings();
  if (all !== recAll) { recAll = all; recBag = []; }
  if (!recBag.length) recBag = shuffle(all);
  return recBag.pop();
}
const pickKind = kinds => { let n = rnd(kinds.reduce((a, k) => a + k[1], 0)); return kinds.find(k => (n -= k[1]) < 0)[0]; };
const short = () => draw(rnd(4) ? 'ok' : 'okd') || 'ok:1';

// Teisingas atsakymas. world – žaidimo skyrius, retried – prieš tai šioje užduotyje buvo klysta.
// Grąžina { id, streak }: streak – skaičius, jei ką tik pasiekta 3, 5, 10, 15… teisingų iš eilės.
export function forAnswer({ world = '', retried = false } = {}) {
  streak = retried ? 0 : streak + 1;
  const mark = streak === 3 || (streak && streak % 5 === 0) ? streak : 0;
  if (mark) { const id = draw('prs:' + (mark > 10 ? 'more' : mark)); long = true; if (id) return { id, streak: mark }; }
  if (audio.getRecordings().length && Math.random() < RECORDED) { long = true; return { id: drawRecording(), streak: 0 }; }
  if (retried) { long = true; return { id: draw('prt') || short(), streak: 0 }; }
  if (long) { long = false; return { id: short(), streak: 0 }; }                    // ilgi pagyrimai neina vienas po kito
  const kind = pickKind([['prm:' + mascotId(), 4], ['prw:' + world, 3], ['prf', 3], ['prh', 1], ['short', 3], ...(world === 'english' ? [['en:pr', 6]] : [])]);
  const id = kind === 'short' ? null : draw(kind);
  long = !!id;
  return { id: id || short(), streak: 0 };
}
export const tryAgainId = () => draw('no') || 'no:1';
export const forMove = () => draw(['prw:move', 'prw:move', 'ok', 'prm:' + mascotId()][rnd(4)]) || short();      // po pratimo
// Raundo pabaiga pagal žvaigždutes; trumpi raundai lipduko neduoda, todėl jiems – bendras pagyrimas
export const endId = (stars, isShort) => (isShort ? draw(rnd(2) ? 'prf' : 'okd') : draw(stars >= 3 ? 'endp' : stars === 2 ? 'end' : 'endk')) || 'ok:1';
// Vedlio pagyrimas (pasirinkimo lange ir tėvų zonoje)
export const guidePraise = (id = mascotId()) => draw('prm:' + id) || short();
export const resetStreak = () => { streak = 0; long = false; };
// Tėvų zonai: visos pagyrimų rūšys, jų kiekis ir atsitiktinis pavyzdys (maišelių neliečia)
export const KINDS = ['ok', 'okd', 'prf', 'prt', 'prh', 'en:pr', 'prs:3', 'prs:5', 'prs:10', 'prs:more', 'endp', 'end', 'endk', ...WORLDS.map(w => 'prw:' + w.id), ...MASCOTS.map(m => 'prm:' + m.id)];
export const allIds = () => KINDS.flatMap(k => idsOf(k).map(i => `${k}:${i}`));
export const sample = () => { const all = allIds(); return all[rnd(all.length)] || 'ok:1'; };
