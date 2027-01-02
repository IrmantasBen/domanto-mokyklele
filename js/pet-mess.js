// Augintinio išdaigos: juokingos bėdos, kurias vaikas sutvarko už kelias žvaigždutes (pakakojo, susivyniojo į popierių, užstrigo puode…).
// Čia – išdaigų sąrašas, piešiniai ir taisyklė, kada nutinka nauja. Pats langas ir valymas – js/pet.js.
// Pirma dienos išdaiga laukia iš karto, kitos dvi – kas kelis raundus ar valandas, vėlesnės – rečiau. Neišvalyta tiesiog palaukia: jos nesikaupia.
// Frazės: mess:<id> – kas nutiko, messt:<id> – įrankis, messf:<id> – ką daryti, messd:<id> – padėka.
import * as store from './store.js';
import { shuffle } from './data.js';
import { addPics } from './pics.js';
import { ART2, MESS2 } from './pet-mess2.js';

const DAILY = 3, GAP = 4, LATER = 10, HOURS = 4;               // kiek išdaigų laukia kasdien; po kiek raundų (vėliau – rečiau) arba valandų nutinka kita

// ---------- piešiniai (100 × 100) ----------
const face = (y, s = 1) => `<circle cx="${50 - 13 * s}" cy="${y}" r="${7 * s}" fill="#fff"/><circle cx="${50 + 13 * s}" cy="${y}" r="${7 * s}" fill="#fff"/><circle cx="${50 - 12 * s}" cy="${y + 1}" r="${3.4 * s}" fill="#2B2B33"/><circle cx="${50 + 12 * s}" cy="${y + 1}" r="${3.4 * s}" fill="#2B2B33"/>`;
const splat = (c, d) => `<path d="M50 12 Q60 10 62 24 Q76 12 82 24 Q86 34 76 40 Q96 42 92 56 Q88 66 76 62 Q86 80 72 86 Q62 88 58 74 Q52 96 40 90 Q32 84 38 72 Q18 84 12 70 Q10 58 26 56 Q6 46 14 32 Q24 22 36 34 Q34 14 50 12Z" fill="${c}"/><ellipse cx="42" cy="40" rx="11" ry="7" fill="${d}" opacity=".6"/>`;
const COLORS = [['#FF5C7A', '#FFB3C1'], ['#FFC531', '#FFE9A8'], ['#3FA9F5', '#B5E0FF'], ['#4CC764', '#BFF0C8'], ['#A05CF0', '#DCC2FF']];
const SOCKS = [['#3D6BFF', '#FFC531'], ['#F2343B', '#fff'], ['#2FA866', '#D6F5A8'], ['#7A5AC4', '#FF9FD0'], ['#6B7280', '#FF8A3D']];
const sock = ([m, a]) => `<path d="M34 8 H62 V50 Q62 56 68 60 L84 70 Q94 78 86 88 Q80 95 70 92 L40 78 Q32 73 33 62Z" fill="${m}"/><path d="M34 8 H62 V20 H34Z M34 30 H62 V38 H34Z" fill="${a}"/><path d="M84 70 Q94 78 86 88 Q80 95 70 92 Q74 78 84 70Z M33 62 Q46 58 50 82 L40 78 Q32 73 33 62Z" fill="${a}"/><path d="M78 40 q6 -6 0 -12 q-6 -6 0 -12 M92 48 q6 -6 0 -12 q-6 -6 0 -12" stroke="#8DB33A" stroke-width="4" fill="none" stroke-linecap="round"/>`;
const shard = `<path d="M10 62 L30 24 L58 40 L88 30 L92 66 Q50 84 10 62Z" fill="#D9743C"/><path d="M10 62 Q50 84 92 66 L90 76 Q50 94 14 72Z" fill="#B5562A"/>`;
const ART = {
  poop: `<path d="M50 6 Q64 12 59 25 Q75 25 74 40 Q89 42 87 57 Q98 61 94 76 Q91 89 74 89 H26 Q9 89 6 76 Q2 61 13 57 Q11 42 26 40 Q25 27 40 25 Q53 21 50 6Z" fill="#94602E"/><path d="M27 41 Q50 49 73 40 M14 58 Q30 64 40 64 M87 57 Q74 63 62 64" stroke="#6F451B" stroke-width="4" fill="none" stroke-linecap="round"/>${face(59)}<path d="M38 72 Q50 84 62 72Z" fill="#5A3512"/>
    <g class="m-fly"><circle cx="16" cy="22" r="3.6" fill="#2B2B33"/><ellipse cx="12" cy="18" rx="4" ry="2.400" fill="#BFD9EE"/><ellipse cx="20" cy="18" rx="4" ry="2.400" fill="#BFD9EE"/><circle cx="86" cy="16" r="3.600" fill="#2B2B33"/><ellipse cx="82" cy="12" rx="4" ry="2.400" fill="#BFD9EE"/><ellipse cx="90" cy="12" rx="4" ry="2.400" fill="#BFD9EE"/></g>`,
  puddle: `<path d="M8 58 Q4 40 28 40 Q38 28 56 36 Q80 30 88 46 Q102 58 84 68 Q76 82 54 76 Q34 84 22 72 Q8 70 8 58Z" fill="#F5DC5A"/><path d="M24 52 Q34 44 48 47" stroke="#FFF7C4" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M76 26 q-7 -9 0 -18 q7 9 0 18Z M92 34 q-5 -7 0 -13 q5 6 0 13Z" fill="#F5DC5A"/>`,
  fart: `<path d="M22 78 Q4 76 8 58 Q4 40 24 38 Q28 16 50 20 Q72 12 80 34 Q98 40 92 58 Q96 78 74 78 Q62 90 48 80 Q34 90 22 78Z" fill="#B9D867"/><path d="M22 78 Q4 76 8 58 Q14 70 30 68 Q44 78 58 68 Q76 74 92 58 Q96 78 74 78 Q62 90 48 80 Q34 90 22 78Z" fill="#93B544"/><path d="M30 44 l14 6 M70 44 l-14 6" stroke="#5B7421" stroke-width="5" stroke-linecap="round"/><circle cx="38" cy="54" r="4" fill="#5B7421"/><circle cx="62" cy="54" r="4" fill="#5B7421"/><path d="M36 68 q5 -7 10 0 t10 0 t9 0" stroke="#5B7421" stroke-width="4.400" fill="none" stroke-linecap="round"/>`,
  mud: `<path d="M14 54 Q6 32 28 28 Q40 10 58 22 Q82 14 86 38 Q100 52 84 66 Q82 88 60 80 Q42 94 30 78 Q10 76 14 54Z" fill="#7B4F25"/><path d="M28 44 Q34 32 48 34" stroke="#A9743F" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="92" cy="22" r="5" fill="#7B4F25"/><circle cx="10" cy="86" r="6" fill="#7B4F25"/>`,
  paper: `<path d="M64 40 V92 q-7 -6 -14 0 q-7 6 -14 0 V44Z" fill="#fff" stroke="#C9D2E3" stroke-width="2.500"/><path d="M36 60 H64 M36 76 H64" stroke="#C9D2E3" stroke-width="2.500" stroke-dasharray="4 4"/><path d="M14 32 V52 Q14 70 50 70 Q86 70 86 52 V32Z" fill="#fff" stroke="#C9D2E3" stroke-width="2.500"/><ellipse cx="50" cy="32" rx="36" ry="18" fill="#F4F7FC" stroke="#C9D2E3" stroke-width="2.500"/><ellipse cx="50" cy="32" rx="12" ry="6" fill="#C08A55"/>`,
  paint: splat(...COLORS[0]) + `<g transform="translate(52 50) scale(.5)">${splat(...COLORS[2])}</g><g transform="translate(-4 46) scale(.46)">${splat(...COLORS[1])}</g>`,
  pot: `<path d="M16 88 V46 Q16 18 50 18 Q84 18 84 46 V88Z" fill="#8C97AB"/><path d="M16 88 V46 Q16 18 44 18 Q30 26 30 48 V88Z" fill="#B4BECF"/><rect x="8" y="80" width="84" height="13" rx="6.500" fill="#5F6A7E"/><rect x="38" y="6" width="24" height="13" rx="6" fill="#5F6A7E"/><path d="M17 60 H4 M83 60 H96" stroke="#5F6A7E" stroke-width="8" stroke-linecap="round"/>`,
  hiccup: `<path d="M50 8 C78 8 95 24 95 44 C95 64 78 78 52 78 L34 95 L36 76 C16 72 5 60 5 44 C5 24 22 8 50 8Z" fill="#fff" stroke="#3FA9F5" stroke-width="5"/><text x="50" y="55" text-anchor="middle" font-size="33" font-weight="900" fill="#E8456B" font-family="inherit">Hik!</text>`,
  gum: `<path d="M50 10 Q66 8 66 26 Q84 18 90 34 Q92 48 76 50 Q80 60 78 80 Q76 94 70 82 Q68 66 60 64 Q58 74 57 88 Q54 98 48 88 Q48 72 42 64 Q34 66 33 78 Q29 88 24 78 Q26 60 24 52 Q6 50 10 34 Q18 18 34 28 Q34 10 50 10Z" fill="#FF8CC6"/><path d="M34 40 Q42 28 56 32" stroke="#FFD3EA" stroke-width="7" fill="none" stroke-linecap="round"/>`,
  sock: sock(SOCKS[0]),
  flower: `<path d="M50 52 Q46 30 34 22" stroke="#3C9A4B" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M46 40 Q62 28 68 38 Q58 48 46 40Z" fill="#4CB45C"/><g fill="#FF6FA5">${[0, 72, 144, 216, 288].map(r => `<ellipse cx="30" cy="8" rx="7.500" ry="10" transform="rotate(${r} 30 20)"/>`).join('')}</g><circle cx="30" cy="20" r="6" fill="#FFC531"/><path d="M26 56 Q50 44 74 56 L70 70 H30Z" fill="#6B4423"/><path d="M18 58 L36 66 L48 54 L62 68 L84 58 L76 92 H28Z" fill="#D9743C"/><path d="M2 92 L12 72 L24 92Z M78 94 L90 74 L98 94Z" fill="#B5562A"/>`,
  balloon: `<path d="M50 68 Q40 78 52 84 Q62 90 50 98" stroke="#8B93A7" stroke-width="3.500" fill="none" stroke-linecap="round"/><ellipse cx="50" cy="36" rx="29" ry="32" fill="#F2343B"/><path d="M42 72 L50 64 L58 72Z" fill="#C7222A"/><ellipse cx="38" cy="24" rx="7" ry="11" fill="#fff" opacity=".6" transform="rotate(24 38 24)"/>`,
  jam: `<path d="M18 30 H82 V84 Q82 94 72 94 H28 Q18 94 18 84Z" fill="#E9F3FF" stroke="#B9CBE4" stroke-width="2.500"/><path d="M22 60 Q36 50 50 60 T78 58 V84 Q78 90 72 90 H28 Q22 90 22 84Z" fill="#C21E46"/><path d="M14 14 H86 V30 H14Z" fill="#F2343B"/><path d="M14 14 h12 v8 h-12z M38 14 h12 v8 h-12z M62 14 h12 v8 h-12z M26 22 h12 v8 h-12z M50 22 h12 v8 h-12z M74 22 h12 v8 h-12z" fill="#fff"/><path d="M40 70 q10 -9 20 0 q-2 13 -10 16 q-8 -3 -10 -16Z" fill="#FF6B7F"/>`,
  feathers: `<path d="M12 92 Q40 60 60 40" stroke="#AEB9CC" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M24 78 Q16 44 48 18 Q70 2 90 10 Q92 34 76 52 Q56 80 24 78Z" fill="#fff" stroke="#C5D0E2" stroke-width="2.500"/><path d="M26 76 Q50 50 82 18 M40 62 L36 44 M52 50 L50 30 M46 58 L66 58 M58 44 L76 42" stroke="#C5D0E2" stroke-width="3" fill="none" stroke-linecap="round"/>`,
  holes: `<path d="M12 48 Q22 20 40 34 Q52 14 66 32 Q84 24 90 48Z" fill="#9A6A38"/><ellipse cx="50" cy="60" rx="46" ry="22" fill="#7B4F25"/><ellipse cx="50" cy="62" rx="37" ry="16" fill="#3A2310"/><circle cx="26" cy="38" r="4" fill="#C09058"/><circle cx="66" cy="42" r="3.500" fill="#C09058"/>`,
  yarn: `<circle cx="48" cy="50" r="38" fill="#F2729A"/><path d="M14 38 Q48 20 84 40 M10 54 Q46 38 86 54 M16 70 Q50 56 80 70 M34 15 Q18 50 38 86 M56 13 Q46 50 62 85 M74 24 Q68 50 78 72" stroke="#C94672" stroke-width="4" fill="none" stroke-linecap="round"/><path d="M72 80 Q84 96 98 84" stroke="#F2729A" stroke-width="5" fill="none" stroke-linecap="round"/>`,
  // įrankiai
  't-pan': `<path d="M66 34 L90 8" stroke="#E8456B" stroke-width="11" stroke-linecap="round"/><path d="M30 28 L72 68 L46 92 Q38 98 30 90 L8 66 Q2 58 10 50Z" fill="#3FA9F5"/><path d="M36 36 L64 63 L44 82 Q38 86 33 81 L17 64 Q13 58 18 53Z" fill="#1F7FC4"/>`,
  't-spray': `<path d="M30 42 H66 V88 Q66 95 59 95 H37 Q30 95 30 88Z" fill="#7ED957"/><rect x="38" y="28" width="20" height="14" fill="#4FA833"/><path d="M34 12 H60 Q66 12 66 18 V28 H34Z" fill="#fff" stroke="#C9D2E3" stroke-width="2.500"/><circle cx="48" cy="66" r="11" fill="#FF8FC4"/><circle cx="48" cy="66" r="4.500" fill="#FFC531"/><g fill="#8AD6FF"><circle cx="78" cy="14" r="4.500"/><circle cx="90" cy="8" r="4"/><circle cx="90" cy="22" r="4"/><circle cx="80" cy="28" r="3.500"/></g>`,
  't-glass': `<path d="M22 8 H78 L70 86 Q69 94 61 94 H39 Q31 94 30 86Z" fill="#EAF6FF" stroke="#A9CBE6" stroke-width="3"/><path d="M26 34 Q38 28 50 34 T74 34 L69 84 Q68 90 61 90 H39 Q32 90 31 84Z" fill="#57B8F2"/><path d="M36 44 L39 76" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".7"/>`,
  't-vacuum': `<path d="M58 60 Q72 14 40 14 Q20 14 20 40 V76" stroke="#5F6A7E" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M6 78 H36 V90 H6Z" fill="#3D6BFF"/><path d="M44 62 Q46 46 66 46 Q94 46 94 72 V82 H44Z" fill="#F2343B"/><circle cx="56" cy="84" r="9" fill="#2B2B33"/><circle cx="84" cy="84" r="9" fill="#2B2B33"/><circle cx="72" cy="62" r="7" fill="#FFC531"/>`,
  't-spade': `<path d="M84 16 L48 52" stroke="#B9813F" stroke-width="9" stroke-linecap="round"/><path d="M74 8 L92 26" stroke="#8F5F28" stroke-width="10" stroke-linecap="round"/><path d="M36 38 L62 64 Q54 90 12 90 Q8 50 36 38Z" fill="#8C97AB"/><path d="M36 38 L48 50 Q22 62 12 90 Q8 50 36 38Z" fill="#B4BECF"/>`,
  't-needles': `<path d="M14 90 L82 14 M86 90 L18 14" stroke="#B9813F" stroke-width="7" stroke-linecap="round"/><circle cx="84" cy="12" r="8" fill="#F2343B"/><circle cx="16" cy="12" r="8" fill="#F2343B"/><path d="M28 66 Q50 48 72 66 Q74 88 50 90 Q26 88 28 66Z" fill="#8E44D9"/><path d="M32 70 q6 -7 12 0 t12 0 t12 0 M34 80 q6 -7 11 0 t11 0 t10 0" stroke="#D3B0FF" stroke-width="3.500" fill="none"/>`,
  't-rope': `<g fill="none" stroke-linecap="round"><path d="M70 10 Q88 26 66 38" stroke="#B9813F" stroke-width="9"/><ellipse cx="46" cy="56" rx="34" ry="26" stroke="#D9A45E" stroke-width="10"/><ellipse cx="46" cy="60" rx="22" ry="14" stroke="#B9813F" stroke-width="8"/><path d="M76 70 Q92 78 84 94" stroke="#D9A45E" stroke-width="9"/></g>`,
};
Object.assign(ART, ART2);
addPics('mess', ART);
// Dalys, kurios nėra kvadratinės: [plotis, aukštis, piešinys]
const BAND = [200, 44, '<path d="M4 10 Q100 34 196 8 L198 32 Q100 58 2 34Z" fill="#fff" stroke="#C9D2E3" stroke-width="2.500"/><path d="M52 19 L51 43 M104 22 L104 46 M154 16 L155 40" stroke="#C9D2E3" stroke-width="3" stroke-dasharray="5 5"/>'];
const THREAD = [200, 60, '<g fill="none" stroke-linecap="round"><path d="M4 22 Q60 60 110 24 T196 28" stroke="#F2729A" stroke-width="8"/><path d="M8 42 Q70 4 118 38 T194 12" stroke="#C94672" stroke-width="8"/><path d="M12 30 Q90 52 190 40" stroke="#FF9DBD" stroke-width="7"/></g>'];
const SMEAR = [100, 60, '<path d="M6 30 Q10 6 34 14 Q52 2 68 14 Q94 8 95 32 Q92 54 70 46 Q62 62 50 48 Q34 60 26 46 Q6 50 6 30Z" fill="#C21E46"/><path d="M28 24 Q40 16 52 21" stroke="#FF8298" stroke-width="6" fill="none" stroke-linecap="round"/><circle cx="72" cy="30" r="5" fill="#E8486B"/>'];
const ROPE = [40, 110, '<path d="M20 0 Q6 28 20 52 Q32 76 20 96" stroke="#D9A45E" stroke-width="9" fill="none" stroke-linecap="round"/><circle cx="20" cy="97" r="11" fill="#B9813F"/>'];
const svg = a => (typeof a === 'string' ? [100, 100, a] : a), draw = a => { const [w, h, s] = svg(a); return `<svg viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${s}</svg>`; };

// ---------- išdaigos ----------
// Dalis: [kur ('y' – kiemas, 'm' – augintinis), x, y, plotis, piešinys, pasukimas, kiek kartų atsparesnė]; kieme – % ir cqmin, ant augintinio – jo piešinio taškai (0–200)
const Y = (id, spots) => () => spots.map(([x, y, w, r]) => ['y', x, y, w, ART[id], r]);
// d – augintinio matmenys: hy, hr – galva, by, bw, bh – kūnas
const MESS1 = {
  poop: { title: 'Pakakojo', icon: '💩', price: 3, tool: 'mess:t-pan', sound: 'fart', parts: Y('poop', [[19, 82, 17], [31, 91, 12], [81, 86, 19]]) },
  puddle: { title: 'Balutė', icon: '💦', price: 2, tool: '🧽', sound: 'splash', parts: Y('puddle', [[22, 88, 27], [80, 86, 30], [54, 95, 22]]) },
  fart: { title: 'Vėjelis', icon: '💨', price: 2, tool: 'mess:t-spray', sound: 'fart', cls: 'm-drift', parts: Y('fart', [[17, 40, 25], [31, 70, 21], [72, 64, 24], [85, 78, 20]]) },
  mud: { title: 'Purvyno šokiai', icon: '🐷', price: 4, tool: '🚿', sound: 'splash', parts: d => [[-0.5, -0.78, 'h', 21, 0], [0.82, 0.1, 'h', 18, 80], [-0.8, 0.42, 'h', 16, 160], [-0.4, -0.2, 'b', 21, 40], [0.5, 0.25, 'b', 23, 200], [-0.25, 0.65, 'b', 17, 300]].map(([x, y, on, w, r]) => ['m', 100 + x * (on === 'h' ? d.hr : d.bw), on === 'h' ? d.hy + y * d.hr : d.by + y * d.bh, w, ART.mud, r]) },
  paper: { title: 'Mumija', icon: '🧻', price: 3, tool: '✂️', sound: 'flip', parts: d => [[d.hy - d.hr * 0.5, d.hr * 2.05, -5], [d.hy + d.hr * 0.62, d.hr * 2.1, 6], [d.by, d.bw * 2.3, -6], [d.by + d.bh * 0.55, d.bw * 2.1, 5]].map(([y, w, r]) => ['m', 100, y, w / 2, BAND, r]) },
  paint: { title: 'Dailininkas', icon: '🎨', price: 4, tool: '🧼', sound: 'splash', parts: d => [['m', 100 - d.hr * 0.6, d.hy - d.hr * 0.45, 22, 0], ['m', 100 + d.hr * 0.62, d.hy + d.hr * 0.4, 20, 2], ['m', 100 - d.bw * 0.4, d.by + d.bh * 0.3, 24, 1], ['m', 100 + d.bw * 0.45, d.by - d.bh * 0.1, 21, 3], ['y', 18, 84, 20, 4], ['y', 82, 86, 22, 0]].map(([on, x, y, w, c]) => [on, x, y, w, splat(...COLORS[c]), c * 50]) },
  pot: { title: 'Puodas ant galvos', icon: '🍲', price: 4, tool: '🧈', sound: 'bell', cls: 'm-dizzy', parts: d => [['m', 100, d.hy - d.hr * 0.3, d.hr * 1.42, ART.pot, 0, 5]] },
  hiccup: { title: 'Žagsulys', icon: '🥛', price: 2, tool: 'mess:t-glass', sound: 'hic', cls: 'm-hic', parts: Y('hiccup', [[17, 46, 23], [30, 76, 18], [71, 80, 19], [74, 40, 23]]) },
  gum: { title: 'Lipni guma', icon: '🍬', price: 3, tool: '🧊', sound: 'pop', parts: d => [['m', 100, d.hy + d.hr * 0.3, d.hr * 0.85, ART.gum, 0], ['m', 100 - d.bw * 0.8, d.by, 20, ART.gum, -24], ['m', 100 + d.bw * 0.8, d.by + d.bh * 0.2, 22, ART.gum, 30], ['y', 80, 90, 20, ART.gum, 90]] },
  sock: { title: 'Tėčio kojinės', icon: '🧦', price: 3, tool: '🧺', sound: 'boing', parts: d => [['y', 13, 80, 18, sock(SOCKS[0]), -14], ['y', 30, 90, 16, sock(SOCKS[1]), 70], ['y', 74, 90, 17, sock(SOCKS[2]), 20], ['y', 86, 86, 18, sock(SOCKS[3]), -30], ['m', 100 + d.hr * 0.7, d.hy - d.hr * 0.75, 24, sock(SOCKS[4]), 24]] },
  flower: { title: 'Mamos gėlytė', icon: '🌷', price: 5, tool: '🧹', sound: 'crack', parts: () => [['y', 79, 82, 26, ART.flower, 8], ['y', 66, 94, 11, shard, -20], ['y', 92, 92, 12, shard, 140], ['y', 22, 92, 12, ART.mud, 0]] },
  balloon: { title: 'Nurijo balioną', icon: '🎈', price: 3, tool: 'mess:t-rope', sound: 'sparkle', cls: 'm-float', parts: () => [['m', 100, 212, 13, ROPE, 0, 5]] },
  jam: { title: 'Senelio uogienė', icon: '🍓', price: 2, tool: '🧻', sound: 'munch', parts: d => [['m', 100, d.hy + d.hr * 0.62, d.hr * 0.62, SMEAR, 0], ['m', 100 - d.hr * 0.72, d.hy + d.hr * 0.3, d.hr * 0.34, SMEAR, 30], ['m', 100 + d.hr * 0.72, d.hy + d.hr * 0.36, d.hr * 0.36, SMEAR, -40], ['m', 100, d.by + d.bh * 0.3, d.bw * 0.4, SMEAR, 10], ['y', 80, 84, 20, ART.jam, 78]] },
  feathers: { title: 'Pagalvių karas', icon: '🛏️', price: 4, tool: 'mess:t-vacuum', sound: 'laugh', cls: 'm-drift', parts: Y('feathers', [[11, 58, 15, 0], [23, 86, 17, 60], [34, 62, 13, 200], [50, 93, 15, 100], [68, 84, 16, 30], [74, 52, 14, 250], [87, 88, 17, 150]]) },
  holes: { title: 'Lobio ieškotojas', icon: '⛏️', price: 4, tool: 'mess:t-spade', sound: 'scrub', parts: Y('holes', [[13, 84, 24], [31, 93, 20], [71, 93, 22], [88, 84, 25]]) },
  yarn: { title: 'Močiutės siūlai', icon: '🧶', price: 3, tool: 'mess:t-needles', sound: 'boing', parts: d => [['m', 100, d.hy + d.hr * 0.72, d.hr * 1.1, THREAD, -4], ['m', 100, d.by + d.bh * 0.05, d.bw * 1.2, THREAD, 8], ['m', 100, d.by + d.bh * 0.62, d.bw * 1.1, THREAD, 184], ['y', 82, 86, 20, ART.yarn, 0]] },
};
export const MESS = { ...MESS1, ...MESS2 };
export const MESS_IDS = Object.keys(MESS);
// Dviejų lygių išdaigos: antrasis atsirakina, kai pamatytos visos pirmojo
export const MESS_LEVELS = [Object.keys(MESS1), Object.keys(MESS2)];
const BOOK = { toilet: 'duck', toothpaste: 'paste' };
export const messPic = id => (ART[BOOK[id] || id] ? 'mess:' + (BOOK[id] || id) : MESS[id].icon);      // paveikslėlis išdaigų knygai
const unseen = lvl => { const { seen } = store.getState().pranks; return MESS_LEVELS[lvl].filter(id => !seen[id]); };
export const level2 = () => !unseen(0).length;

// Išdaigos dalys kaip mazgai; me – augintinis, yard – kiemas, d – augintinio matmenys
export function messNodes(id, d, me, yard) {
  return MESS[id].parts(d).map(([on, x, y, w, a, r = 0, hard = 1], i) => {
    const n = document.createElement('div'), m = on === 'm', [vw, vh] = svg(a);
    n.className = `mess mess-${id} on-${on}`; n.innerHTML = `<div class="mess-in">${draw(a)}</div>`;
    n.style.left = (m ? x / 2 : x) + '%'; n.style.top = (m ? y / 2 : y) + '%';
    n.style.width = w + (m ? '%' : 'cqmin'); n.style.aspectRatio = `${vw} / ${vh}`;
    n.style.setProperty('--r', r + 'deg'); n.style.setProperty('--i', i);
    n._left = 1; n._hard = hard;
    (m ? me : yard).appendChild(n);
    return n;
  });
}

// ---------- kada nutinka ----------
// p.mess: d – diena, n – kiek sutvarkyta šiandien, r – raundai nuo paskutinės, at – kada sutvarkyta, now – { id, paid }
function stateOf(p) {
  const m = p.mess ||= { d: null, n: 0, r: 0, at: Date.now(), now: null };
  if (m.d !== store.today()) Object.assign(m, { d: store.today(), n: 0, r: 0 });
  return m;
}
// Išdaigos eina be pasikartojimų, kol pamatytos visos; pačios pirmosios – juokingiausios
function next() {
  const st = store.getState(), k = st.pranks;
  k.bag = (k.bag || []).filter(id => MESS[id]);
  const fresh = level2() ? unseen(1) : [];
  if (fresh.length) { if (!k.bag.some(id => MESS2[id])) k.bag = shuffle(fresh); }               // ką tik atrakintas antras lygis: pirma tik naujos
  else if (!k.bag.length) { const all = shuffle(level2() ? MESS_IDS : MESS_LEVELS[0]); k.bag = Object.keys(k.seen).length ? all[0] === k.last ? all.reverse() : all : ['poop', ...all.filter(id => id !== 'poop')]; }
  return k.last = k.bag.shift();
}
// Dabartinė augintinio bėda (arba null); jei laikas – sukuria naują
export function trouble(p) {
  if (!p?.stage || p.name == null) return null;
  const m = stateOf(p);
  if (m.now && MESS[m.now.id]) return m.now;
  const due = !m.n && p.born !== store.today() ? true : m.r >= (m.n < DAILY ? GAP : LATER) || m.n < DAILY && Date.now() - m.at > HOURS * 3600e3;
  if (!due) return m.now = null;
  m.now = { id: next(), paid: false }; store.save();
  return m.now;
}
// Sužaistas raundas; grąžina tiesą, jei augintinis ką tik iškrėtė išdaigą
export function countRound(p) {
  if (!p?.stage || p.name == null) return false;
  const m = stateOf(p), had = !!m.now;
  if (!had) m.r++;
  return !had && !!trouble(p);
}
// Sutvarkyta: grąžina 1, jei ką tik pamatytos visos pirmojo lygio išdaigos, 2 – jei visos antrojo, kitaip 0
export function solved(p) {
  const m = stateOf(p), seen = store.getState().pranks.seen, id = m.now.id, was = [unseen(0).length, unseen(1).length];
  Object.assign(m, { n: m.n + 1, r: 0, at: Date.now(), now: null });
  seen[id] = (seen[id] || 0) + 1; store.save();
  return was[0] && !unseen(0).length ? 1 : was[1] && !unseen(1).length ? 2 : 0;
}

export const MESS_PHRASES = MESS_IDS.flatMap(id => ['mess:', 'messt:', 'messf:', 'messd:'].map(x => x + id));
