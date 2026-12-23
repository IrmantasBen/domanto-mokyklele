// Žaidimo vedliai: Giliukas ir penki draugai. Vaikas išsirenka, kas jam padeda.
// Visų piešinių dydis vienodas (120 × 150); .mouth-open rodoma kalbant, .pupil užsimerkia miegant.
import { getState, save } from './store.js';
import { hatOn } from './home-art.js';

const shadow = '<ellipse cx="60" cy="146" rx="34" ry="4" fill="#000" opacity=".12"/>';
const eye = (x, y, dx = 2) => `<ellipse cx="${x}" cy="${y}" rx="9" ry="11" fill="#fff"/><circle class="pupil" cx="${x + dx}" cy="${y + 2}" r="5.5" fill="#2B2B33"/><circle cx="${x + dx + 2}" cy="${y - 1}" r="1.8" fill="#fff"/>`;
const cheeks = (a, b, y) => `<circle cx="${a}" cy="${y}" r="6" fill="#FF7B7B" opacity=".45"/><circle cx="${b}" cy="${y}" r="6" fill="#FF7B7B" opacity=".45"/>`;

const BODY = {
  giliukas: `
  <path d="M20 62 Q18 132 60 142 Q102 132 100 62Z" fill="#D69A58"/>
  <path d="M28 70 Q28 120 56 132" stroke="#EDBE84" stroke-width="7" fill="none" stroke-linecap="round" opacity=".8"/>
  <path d="M10 66 Q10 24 60 20 Q110 24 110 66 Q60 80 10 66Z" fill="#7B4F2C"/>
  <path d="M20 52 L40 36 M32 62 L60 30 M52 68 L82 32 M74 66 L100 40 M26 40 L50 64 M44 30 L76 66 M70 28 L100 58" stroke="#5E3A1E" stroke-width="3" opacity=".55"/>
  <path d="M60 22 Q58 8 70 2" stroke="#5E3A1E" stroke-width="7" fill="none" stroke-linecap="round"/>
  ${eye(45, 94)}${eye(75, 94)}${cheeks(34, 86, 110)}
  <path class="mouth-closed" d="M50 112 Q60 122 70 112" stroke="#6B2E1E" stroke-width="4" fill="none" stroke-linecap="round"/>
  <path class="mouth-open" d="M49 110 Q60 110 71 110 Q68 126 60 126 Q52 126 49 110Z" fill="#6B2E1E"/>`,

  robotas: `
  <path d="M60 24 V10" stroke="#5E718F" stroke-width="5" stroke-linecap="round"/><circle cx="60" cy="8" r="6.5" fill="#FF5C5C"/>
  <path d="M34 104 Q14 106 14 124" stroke="#5E718F" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M86 104 Q106 106 106 124" stroke="#5E718F" stroke-width="8" fill="none" stroke-linecap="round"/>
  <circle cx="14" cy="126" r="7" fill="#FFC531"/><circle cx="106" cy="126" r="7" fill="#FFC531"/>
  <rect x="36" y="132" width="18" height="13" rx="5" fill="#5E718F"/><rect x="66" y="132" width="18" height="13" rx="5" fill="#5E718F"/>
  <rect x="30" y="92" width="60" height="44" rx="13" fill="#5AA2EC"/>
  <rect x="42" y="102" width="36" height="22" rx="7" fill="#fff" opacity=".9"/><circle cx="51" cy="113" r="4.5" fill="#FF5C5C"/><circle cx="60" cy="113" r="4.5" fill="#FFC531"/><circle cx="69" cy="113" r="4.5" fill="#22B573"/>
  <rect x="6" y="44" width="12" height="26" rx="6" fill="#5E718F"/><rect x="102" y="44" width="12" height="26" rx="6" fill="#5E718F"/>
  <rect x="14" y="22" width="92" height="70" rx="22" fill="#84BEF7"/>
  <rect x="24" y="31" width="72" height="52" rx="16" fill="#24395C"/>
  <circle cx="44" cy="51" r="10" fill="#8FF5FF"/><circle cx="76" cy="51" r="10" fill="#8FF5FF"/>
  <circle class="pupil" cx="46" cy="52" r="5" fill="#24395C"/><circle class="pupil" cx="78" cy="52" r="5" fill="#24395C"/>
  <path class="mouth-closed" d="M49 69 Q60 77 71 69" stroke="#8FF5FF" stroke-width="4" fill="none" stroke-linecap="round"/>
  <rect class="mouth-open" x="48" y="66" width="24" height="12" rx="6" fill="#8FF5FF"/>`,

  dinozauras: `
  <path d="M82 134 Q118 136 116 98 Q104 116 80 110Z" fill="#46B25C"/>
  <path d="M82 30 L98 26 L94 42 L110 44 L100 58 L112 66 L98 74Z" fill="#FF9F2E"/>
  <ellipse cx="58" cy="112" rx="31" ry="31" fill="#57C46A"/><ellipse cx="54" cy="117" rx="19" ry="22" fill="#DDF6BC"/>
  <ellipse cx="40" cy="140" rx="13" ry="6.5" fill="#46B25C"/><ellipse cx="76" cy="140" rx="13" ry="6.5" fill="#46B25C"/>
  <path d="M30 100 Q18 104 20 114" stroke="#46B25C" stroke-width="8" fill="none" stroke-linecap="round"/><path d="M82 100 Q92 106 88 114" stroke="#46B25C" stroke-width="8" fill="none" stroke-linecap="round"/>
  <ellipse cx="57" cy="52" rx="44" ry="37" fill="#57C46A"/>
  <ellipse cx="50" cy="70" rx="35" ry="20" fill="#8BDD8F"/>
  <circle cx="42" cy="61" r="2.6" fill="#2F7A40"/><circle cx="58" cy="61" r="2.6" fill="#2F7A40"/>
  <circle cx="76" cy="26" r="4" fill="#46B25C"/><circle cx="86" cy="36" r="3" fill="#46B25C"/><circle cx="64" cy="22" r="2.6" fill="#46B25C"/>
  ${eye(38, 41)}${eye(66, 41)}
  <path class="mouth-closed" d="M32 74 Q50 88 70 74" stroke="#2F6B3B" stroke-width="4" fill="none" stroke-linecap="round"/>
  <g class="mouth-open"><path d="M30 72 Q50 74 71 72 Q68 90 50 90 Q34 90 30 72Z" fill="#8C2F2A"/><path d="M36 73 l4 6 4-6z M56 73 l4 6 4-6z" fill="#fff"/></g>`,

  masinyte: `
  <rect x="14" y="112" width="22" height="32" rx="9" fill="#2E3850"/><rect x="84" y="112" width="22" height="32" rx="9" fill="#2E3850"/>
  <path d="M26 66 Q32 20 60 20 Q88 20 94 66Z" fill="#F2343B"/><path d="M35 62 Q40 32 60 32 Q80 32 85 62Z" fill="#BFE8FF"/><path d="M44 58 L56 36" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>
  <path d="M52 20 h16 v-6 q-8-6-16 0z" fill="#FFC531"/>
  <ellipse cx="11" cy="60" rx="8" ry="6" fill="#C9242B"/><ellipse cx="109" cy="60" rx="8" ry="6" fill="#C9242B"/>
  <rect x="6" y="58" width="108" height="66" rx="28" fill="#F2343B"/><path d="M52 58 h16 v14 h-16z" fill="#fff" opacity=".9"/>
  <circle cx="32" cy="86" r="16" fill="#FFF6D6" stroke="#C9CEDA" stroke-width="4"/><circle cx="88" cy="86" r="16" fill="#FFF6D6" stroke="#C9CEDA" stroke-width="4"/>
  <circle class="pupil" cx="35" cy="88" r="7" fill="#2B2B33"/><circle class="pupil" cx="85" cy="88" r="7" fill="#2B2B33"/><circle cx="37" cy="85" r="2.2" fill="#fff"/><circle cx="87" cy="85" r="2.2" fill="#fff"/>
  <path class="mouth-closed" d="M50 98 Q60 108 70 98" stroke="#7A1217" stroke-width="4" fill="none" stroke-linecap="round"/>
  <path class="mouth-open" d="M49 95 H71 Q69 111 60 111 Q51 111 49 95Z" fill="#7A1217"/>
  <rect x="14" y="115" width="92" height="11" rx="5.5" fill="#C9CEDA"/>`,

  suniukas: `
  <path d="M88 124 Q112 118 106 96" stroke="#E2A95F" stroke-width="9" fill="none" stroke-linecap="round"/>
  <ellipse cx="60" cy="118" rx="31" ry="27" fill="#E2A95F"/><ellipse cx="60" cy="122" rx="18" ry="20" fill="#FFF4E2"/>
  <ellipse cx="42" cy="140" rx="12" ry="7" fill="#FFF4E2"/><ellipse cx="78" cy="140" rx="12" ry="7" fill="#FFF4E2"/>
  <ellipse cx="60" cy="56" rx="41" ry="37" fill="#E2A95F"/><path d="M60 19 Q92 18 100 50 Q92 70 74 62 Q60 48 60 19Z" fill="#A9692F"/>
  <path d="M28 32 Q4 36 8 72 Q12 92 26 80 Q34 62 36 40Z" fill="#8A5526"/><path d="M92 32 Q116 36 112 72 Q108 92 94 80 Q86 62 84 40Z" fill="#8A5526"/>
  <ellipse cx="60" cy="74" rx="24" ry="17" fill="#FFF4E2"/>
  ${eye(44, 50)}${eye(76, 50)}
  <ellipse cx="60" cy="65" rx="8" ry="6" fill="#2B2B33"/><circle cx="57" cy="63" r="1.8" fill="#fff" opacity=".8"/>
  <path class="mouth-closed" d="M48 76 Q54 84 60 76 Q66 84 72 76" stroke="#6B3A1E" stroke-width="3.6" fill="none" stroke-linecap="round"/>
  <g class="mouth-open"><path d="M48 75 Q60 79 72 75 Q70 90 60 90 Q50 90 48 75Z" fill="#7A2B22"/><path d="M53 84 Q60 78 67 84 Q67 97 60 97 Q53 97 53 84Z" fill="#FF7E93"/></g>
  <path d="M32 90 Q60 106 88 90 L87 99 Q60 113 33 99Z" fill="#3D8BFF"/><circle cx="60" cy="107" r="6" fill="#FFC531"/>`,

  kaciukas: `
  <path d="M86 130 Q116 128 108 98 Q104 86 98 94" stroke="#8D9BB8" stroke-width="9" fill="none" stroke-linecap="round"/>
  <ellipse cx="60" cy="118" rx="30" ry="27" fill="#A6B3CD"/><ellipse cx="60" cy="123" rx="17" ry="19" fill="#fff"/>
  <ellipse cx="43" cy="141" rx="12" ry="6.5" fill="#fff"/><ellipse cx="77" cy="141" rx="12" ry="6.5" fill="#fff"/>
  <path d="M22 48 L20 10 L50 28Z" fill="#A6B3CD"/><path d="M98 48 L100 10 L70 28Z" fill="#A6B3CD"/><path d="M28 38 L27 20 L42 30Z" fill="#FFB3C4"/><path d="M92 38 L93 20 L78 30Z" fill="#FFB3C4"/>
  <ellipse cx="60" cy="60" rx="43" ry="36" fill="#A6B3CD"/>
  <path d="M60 25 V38 M48 27 L50 38 M72 27 L70 38" stroke="#74839F" stroke-width="5" stroke-linecap="round"/><path d="M18 60 L30 62 M20 72 L31 70 M102 60 L90 62 M100 72 L89 70" stroke="#74839F" stroke-width="4" stroke-linecap="round"/>
  <ellipse cx="60" cy="77" rx="20" ry="14" fill="#fff"/>
  <ellipse cx="43" cy="56" rx="10" ry="12" fill="#D8F27A"/><ellipse cx="77" cy="56" rx="10" ry="12" fill="#D8F27A"/>
  <ellipse class="pupil" cx="44" cy="57" rx="4.6" ry="8" fill="#2B2B33"/><ellipse class="pupil" cx="76" cy="57" rx="4.6" ry="8" fill="#2B2B33"/><circle cx="46" cy="53" r="2" fill="#fff"/><circle cx="78" cy="53" r="2" fill="#fff"/>
  <path d="M54 69 H66 L60 76Z" fill="#FF7E93"/>
  <path d="M34 76 L8 72 M34 82 L10 86 M86 76 L112 72 M86 82 L110 86" stroke="#74839F" stroke-width="2.4" stroke-linecap="round"/>
  <path class="mouth-closed" d="M50 80 Q55 86 60 79 Q65 86 70 80" stroke="#5B3A4A" stroke-width="3.4" fill="none" stroke-linecap="round"/>
  <path class="mouth-open" d="M51 80 Q60 82 69 80 Q67 93 60 93 Q53 93 51 80Z" fill="#A83248"/>`,
};

// Sąrašas pasirinkimo langui; prisistatymo frazė – mas:<id>, garsas – audio.sfx[id]()
export const MASCOTS = [
  { id: 'giliukas', name: 'Giliukas', color: '#F2C48D' },
  { id: 'robotas', name: 'Robotas Bipas', color: '#A9D3FF' },
  { id: 'dinozauras', name: 'Dinozauras Riaumis', color: '#B5EBB9' },
  { id: 'masinyte', name: 'Mašinytė Žybtė', color: '#FFB9B9' },
  { id: 'suniukas', name: 'Šuniukas Amsis', color: '#FFE0A8' },
  { id: 'kaciukas', name: 'Kačiukas Murklys', color: '#D3DAEA' },
];

export const mascotId = () => (BODY[getState().mascot] ? getState().mascot : 'giliukas');
export function chooseMascot(id) { getState().mascot = id; save(); }
export const mascotSVG = (id, hat) => `<svg class="mascot-svg" viewBox="0 0 120 150" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${shadow}${BODY[id]}${hatOn(id, hat)}</svg>`;

export function mascot(cls = '', id = mascotId()) {
  const d = document.createElement('div');
  d.className = 'mascot ' + cls;
  d.dataset.id = id;
  d.innerHTML = mascotSVG(id, id === mascotId() ? getState().home?.hat : null);        // kepurė, pasirinkta namelyje
  return d;
}
