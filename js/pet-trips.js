// Augintinio kelionės: už žvaigždutes jis išvyksta su lagaminu, o po kelių raundų ar valandų grįžta su atviruku ir suvenyru.
// Kur keliaus – staigmena; vietos nesikartoja, kol neaplankytos visos. Kol augintinis kelionėje, jo poreikiai nesikeičia ir išdaigų nebūna.
// Frazės: trip:<vieta> – ką papasakoja grįžęs, tripn:<vieta> – vietos pavadinimas (tools/phrases-town.json).
import * as store from './store.js';
import { shuffle } from './data.js';
import { TRIP_IDS, postcard } from './town-art.js';

export const TRIP_PRICE = 15, TRIP_ROUNDS = 4, TRIP_HOURS = 3;
export const TRIPS = {      // [pavadinimas, suvenyras]
  paryzius: ['Paryžius', '🥐'], egiptas: ['Egiptas', '🐫'], italija: ['Italija', '🍕'], afrika: ['Afrika', '🦒'], antarktida: ['Antarktida', '🐧'], japonija: ['Japonija', '🍣'],
  londonas: ['Londonas', '☂️'], australija: ['Australija', '🦘'], sala: ['Tolima sala', '🥥'], menulis: ['Mėnulis', '🌙'], jura: ['Jūros dugnas', '🐙'], nida: ['Nida', '🐚'],
};
export { TRIP_IDS, postcard };
export const cards = () => store.getState().cards;
export const cardCount = () => TRIP_IDS.filter(id => cards()[id]).length;
export const tripRounds = p => Math.min(TRIP_ROUNDS, Math.max(p.trip.r, Math.floor((Date.now() - p.trip.t) / (TRIP_HOURS * 3600e3 / TRIP_ROUNDS))));
export const tripBack = p => !!p?.trip && tripRounds(p) >= TRIP_ROUNDS;
export function startTrip(p) {
  const st = store.getState(); st.tripBag = (st.tripBag || []).filter(id => TRIPS[id]);
  if (!st.tripBag.length) st.tripBag = shuffle(TRIP_IDS);
  p.trip = { to: st.tripBag.shift(), t: Date.now(), r: 0 }; store.save();
}
// Grįžo: poreikių laikrodžiai pratęsiami tiek, kiek keliauta. Grąžina vietą.
export function endTrip(p) {
  const { to, t } = p.trip, gone = Math.max(0, Date.now() - t);
  for (const k in p.needs) p.needs[k].t += gone;
  if (p.mess) p.mess.at += gone;
  p.trip = null; cards()[to] = (cards()[to] || 0) + 1; store.save();
  return to;
}
export const TRIP_PHRASES = TRIP_IDS.flatMap(id => ['trip:' + id, 'tripn:' + id]);
